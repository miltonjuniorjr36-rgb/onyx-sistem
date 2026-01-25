import { supabase } from '@/lib/supabase/client'
import { Profile } from '@/types'
import { User } from '@supabase/supabase-js'

export const authService = {
  async getProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) throw error
    return data as Profile | null
  },

  async ensureProfile(user: User) {
    // 1. Try to get existing profile
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()

    if (error) {
      console.error('Error fetching profile:', error)
      // If network error or other, return null but don't throw to allow app to try again or show error state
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

    // Use upsert to handle race conditions where profile might have been created in parallel
    const { data: created, error: createError } = await supabase
      .from('profiles')
      .upsert(newProfile, { onConflict: 'id' })
      .select()
      .single()

    if (createError) {
      console.error('Failed to auto-create profile:', createError)
      throw createError
    }

    return created as Profile
  },

  async getPermissions(roleName: string) {
    // 1. Get Role ID
    const { data: role, error: roleError } = await supabase
      .from('roles')
      .select('id')
      .eq('name', roleName)
      .maybeSingle()

    if (roleError || !role) return []

    // 2. Get Permissions
    const { data: rolePermissions, error: permError } = await supabase
      .from('role_permissions')
      .select('permission_id, permissions(code)')
      .eq('role_id', role.id)

    if (permError) return []

    return rolePermissions
      .map((rp: any) => rp.permissions?.code)
      .filter(Boolean)
  },

  async manageUser(
    action: 'create' | 'update' | 'delete' | 'toggle_status',
    userData: any,
    userId?: string,
  ) {
    const { data, error } = await supabase.functions.invoke('manage-users', {
      body: { action, userData, userId },
    })

    if (error) throw error
    if (data?.error) throw new Error(data.error)

    return data
  },
}
