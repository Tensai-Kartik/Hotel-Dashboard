import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { logError } from '@/lib/utils'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const next = requestUrl.searchParams.get('next') || '/dashboard'
  
  // Get the origin from the request or use environment variable
  const origin = requestUrl.origin || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

  try {
    if (code) {
      const supabase = await createClient()
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      
      if (error) {
        logError('AUTH_CALLBACK_ERROR', error, {
          function: 'GET /auth/callback',
          code: code.substring(0, 10) + '...',
        })
        return NextResponse.redirect(new URL('/login?error=auth_failed', origin))
      }

      // Check if user is allowed
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: allowedUser } = await supabase
          .from('allowed_users')
          .select('*')
          .eq('email', user.email)
          .maybeSingle()

        if (!allowedUser) {
          await supabase.auth.signOut()
          return NextResponse.redirect(new URL('/login?error=not_authorized', origin))
        }

        // Create/update profile
        await supabase.from('profiles').upsert({
          id: user.id,
          email: user.email || '',
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
          avatar_url: user.user_metadata?.avatar_url,
          role: allowedUser.role || 'staff',
        })
      }
    }

    return NextResponse.redirect(new URL(next, origin))
  } catch (error) {
    logError('AUTH_CALLBACK_ERROR', error, {
      function: 'GET /auth/callback',
    })
    return NextResponse.redirect(new URL('/login?error=unknown', origin))
  }
}



