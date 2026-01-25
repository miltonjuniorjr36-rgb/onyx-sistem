import { supabase } from '@/lib/supabase/client'
import { Profile } from '@/types'
import { User } from '@supabase/supabase-js'

export const authService = {
  async getProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) throw error
    return data as Profile
  },

  async ensureProfile(user: User) {
    // 1. Try to get existing profile
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (data) return data as Profile

    // 2. If not found, create a basic profile
    // This prevents runtime errors if auth exists but profile was deleted or not created
    const newProfile = {
      id: user.id,
      email: user.email,
      full_name:
        user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
      role: user.user_metadata?.role || 'Viewer', // Default safe role
      status: 'active',
    }

    const { data: created, error: createError } = await supabase
      .from('profiles')
      .insert(newProfile)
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
      .single()

    if (roleError || !role) return []

    // 2. Get Permissions
    const { data: rolePermissions, error: permError } = await supabase
      .from('role_permissions')
      .select('permission_id, permissions(code)')
      .eq('role_id', role.id)

    if (permError) return []

    return rolePermissions.map((rp: any) => rp.permissions.code)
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
