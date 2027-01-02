import type { NextRequest } from 'next/server'
import { completeSignIn } from '@/lib/auth/complete-sign-in'

export async function GET(request: NextRequest) {
  return completeSignIn(request, 'auth_callback_failed')
}
