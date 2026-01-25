import { supabase } from '@/lib/supabase/client'
import { Profile } from '@/types'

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
