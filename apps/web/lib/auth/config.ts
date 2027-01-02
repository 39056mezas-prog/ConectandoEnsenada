/**
 * Shows the Google sign-in button. Off until the Google provider is enabled in Supabase
 * (Authentication → Providers); then set NEXT_PUBLIC_GOOGLE_LOGIN=1 in Vercel and redeploy.
 */
export const GOOGLE_LOGIN = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === '1'
