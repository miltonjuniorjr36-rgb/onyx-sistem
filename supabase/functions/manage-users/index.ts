import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    )

    const { action, userData, userId } = await req.json()

    // 1. Verify caller is Admin (Checking Auth Context passed in header)
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('Missing Authorization header')
    }
    const token = authHeader.replace('Bearer ', '')
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser(token)

    if (authError || !user) throw new Error('Invalid User')

    // Check Profile Role
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'Admin') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    let result

    if (action === 'create') {
      // Create Auth User
      const { data, error } = await supabaseClient.auth.admin.createUser({
        email: userData.email,
        password: userData.password,
        email_confirm: true,
        user_metadata: {
          full_name: userData.name,
          role: userData.role,
        },
      })
      if (error) throw error

      // Update Profile immediately to ensure consistency (Trigger handles basic insert, but we might want to ensure fields)
      if (data.user) {
        await supabaseClient
          .from('profiles')
          .update({
            full_name: userData.name,
            role: userData.role,
            status: userData.status || 'active',
          })
          .eq('id', data.user.id)
      }

      result = data.user
    } else if (action === 'update') {
      // Update Auth User (Email/Password)
      const updates: any = {}
      if (userData.email) updates.email = userData.email
      if (userData.password) updates.password = userData.password

      if (Object.keys(updates).length > 0) {
        const { error } = await supabaseClient.auth.admin.updateUserById(
          userId,
          updates,
        )
        if (error) throw error
      }

      // Update Profile
      const { error: profileError } = await supabaseClient
        .from('profiles')
        .update({
          full_name: userData.name,
          role: userData.role,
          status: userData.status,
        })
        .eq('id', userId)

      if (profileError) throw profileError
      result = { success: true }
    } else if (action === 'delete') {
      const { error } = await supabaseClient.auth.admin.deleteUser(userId)
      if (error) throw error
      result = { success: true }
    } else if (action === 'toggle_status') {
      // We can ban user to disable login
      const { status } = userData // 'active' or 'disabled'
      const banDuration = status === 'disabled' ? '876000h' : 'none' // 100 years or none

      const { error } = await supabaseClient.auth.admin.updateUserById(userId, {
        ban_duration: banDuration,
      })
      if (error) throw error

      await supabaseClient.from('profiles').update({ status }).eq('id', userId)
      result = { success: true }
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
