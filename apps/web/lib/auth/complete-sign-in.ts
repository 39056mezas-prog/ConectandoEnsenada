import { NextRequest, NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

const OTP_TYPES: readonly string[] = ['email', 'signup', 'magiclink', 'recovery', 'invite', 'email_change']

/**
 * Finishes a sign-in from a link (email or Google) and sends the visitor on.
 *
 * Supabase can return in two shapes, and both must work on either route:
 * - `?code=`                 default email template and Google (PKCE). Only works in the browser
 *                            that asked for the link, because that browser holds the verifier cookie.
 * - `?token_hash=` + `type=` custom email template. Works in any browser.
 */
export async function completeSignIn(request: NextRequest, failure: 'auth_callback_failed' | 'link_expired') {
  const { searchParams, origin } = request.nextUrl
  const next = searchParams.get('next') ?? '/'
  const safeNext = next.startsWith('/') ? next : '/'
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type')
  let reason: string = failure

  if (code) {
    const hasVerifier = request.cookies.getAll().some(({ name }) => name.includes('-code-verifier'))
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`)
    console.error('[auth] code exchange failed:', error.message)
    if (!hasVerifier) reason = 'other_browser'
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType })
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`)
    console.error('[auth] token check failed:', error.message)
  } else {
    console.error('[auth] link without code or token_hash:', searchParams.get('error_code') ?? 'no error code')
  }

  const login = new URL('/login', origin)
  login.searchParams.set('error', reason)
  if (safeNext !== '/') login.searchParams.set('next', safeNext)
  return NextResponse.redirect(login)
}
