import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

export async function POST(request) {
  try {
    const body = await request.json()
    const { action } = body

    if (action === 'create') {
      const { email, password, role, client_id, full_name } = body

      // Create auth user
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name }
      })

      if (authError) return NextResponse.json({ error: authError.message }, { status: 400 })

      // Update profile with role and client_id
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .update({ role, client_id, email, full_name })
        .eq('id', authData.user.id)

      if (profileError) {
        // If profile update fails, try upsert
        await supabaseAdmin.from('profiles').upsert({
          id: authData.user.id,
          role,
          client_id,
          email,
          full_name
        })
      }

      return NextResponse.json({ user: authData.user })
    }

    if (action === 'list') {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers()
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })

      // Get profiles for role/client info
      const { data: profiles } = await supabaseAdmin.from('profiles').select('*, clients(name)')

      const users = data.users.map(u => {
        const profile = profiles?.find(p => p.id === u.id)
        return {
          id: u.id,
          email: u.email,
          created_at: u.created_at,
          last_sign_in: u.last_sign_in_at,
          role: profile?.role || 'client',
          client_id: profile?.client_id,
          client_name: profile?.clients?.name,
          full_name: profile?.full_name || u.user_metadata?.full_name || '',
          banned: u.banned_until ? true : false
        }
      })

      return NextResponse.json({ users })
    }

    if (action === 'disable') {
      const { user_id } = body
      const { error } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
        ban_duration: '876000h' // ~100 years
      })
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ success: true })
    }

    if (action === 'enable') {
      const { user_id } = body
      const { error } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
        ban_duration: 'none'
      })
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ success: true })
    }

    if (action === 'reset_password') {
      const { user_id, new_password } = body
      const { error } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
        password: new_password
      })
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ success: true })
    }

    if (action === 'update_role') {
      const { user_id, role, client_id } = body
      const { error } = await supabaseAdmin.from('profiles').update({ role, client_id }).eq('id', user_id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ success: true })
    }

    if (action === 'delete') {
      const { user_id } = body
      const { error } = await supabaseAdmin.auth.admin.deleteUser(user_id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
