import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function middleware(request) {
  let supabaseResponse = NextResponse.next({ request })
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname

  // Allow public paths
  if (path === '/login' || path.startsWith('/_next') || path.startsWith('/favicon')) {
    if (user && path === '/login') {
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      const dest = profile?.role === 'admin' ? '/admin' : '/portal'
      return NextResponse.redirect(new URL(dest, request.url))
    }
    return supabaseResponse
  }

  // Not logged in → login
  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Get role
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  const role = profile?.role || 'client'

  // Block clients from admin
  if (path.startsWith('/admin') && role !== 'admin') {
    return NextResponse.redirect(new URL('/portal', request.url))
  }

  // Root redirect
  if (path === '/') {
    return NextResponse.redirect(new URL(role === 'admin' ? '/admin' : '/portal', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/', '/admin/:path*', '/portal/:path*', '/login'],
}
