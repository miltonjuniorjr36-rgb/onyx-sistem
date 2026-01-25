import { supabase } from '@/lib/supabase/client'
import { Profile } from '@/types'
import { User } from '@supabase/supabase-js'

export const authService = {
  async getProfile(userId: string) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (error) throw error
      return data as Profile | null
    } catch (error) {
      console.error('[Auth Service] getProfile error:', error)
      throw error
    }
  },

  async ensureProfile(user: User) {
    try {
      // 1. Try to get existing profile
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()

      if (error) {
        console.error('[Auth Service] Error fetching profile:', error)
        // Network error or permission issue shouldn't crash immediate logic
        throw error
      }

      if (data) return data as Profile

      // 2. If not found, create a basic profile safely
      const newProfile = {
        id: user.id,
        email: user.email,
        full_name:
          user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
        role: user.user_metadata?.role || 'Viewer',
        status: 'active',
      }

      // Use upsert to handle race conditions
      const { data: created, error: createError } = await supabase
        .from('profiles')
        .upsert(newProfile, { onConflict: 'id' })
        .select()
        .single()

      if (createError) {
        console.error(
          '[Auth Service] Failed to auto-create profile:',
          createError,
        )
        throw createError
      }

      return created as Profile
    } catch (error) {
      console.error('[Auth Service] ensureProfile critical failure:', error)
      throw error
    }
  },

  async getPermissions(roleName: string) {
    try {
      // 1. Get Role ID
      const { data: role, error: roleError } = await supabase
        .from('roles')
        .select('id')
        .eq('name', roleName)
        .maybeSingle()

      if (roleError) {
        console.error(
          '[Auth Service] Error fetching role for permissions:',
          roleError,
        )
        return []
      }
      if (!role) return []

      // 2. Get Permissions
      // We use a safe join assuming the schema is correct.
      // If role_permissions or permissions table is missing/malformed, this might fail, so we catch errors.
      const { data: rolePermissions, error: permError } = await supabase
        .from('role_permissions')
        .select('permission_id, permissions!inner(code)')
        .eq('role_id', role.id)

      if (permError) {
        console.error('[Auth Service] Error fetching permissions:', permError)
        return []
      }

      return rolePermissions
        .map((rp: any) => rp.permissions?.code)
        .filter(Boolean)
    } catch (error) {
      console.error('[Auth Service] getPermissions unexpected error:', error)
      return []
    }
  },

  async manageUser(
    action: 'create' | 'update' | 'delete' | 'toggle_status',
    userData: any,
    userId?: string,
  ) {
    try {
      const { data, error } = await supabase.functions.invoke('manage-users', {
        body: { action, userData, userId },
      })

      if (error) throw error
      if (data?.error) throw new Error(data.error)

      return data
    } catch (error) {
      console.error('[Auth Service] manageUser error:', error)
      throw error
    }
  },
}
