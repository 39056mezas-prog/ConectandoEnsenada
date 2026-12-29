import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./i18n/request.ts')

const nextConfig: NextConfig = {
  // Enforce static exports where possible — better performance and SEO
  // Remove this if you need dynamic server features at root level
  // experimental: {
  //   typedRoutes: true, // Enable for type-safe navigation after routes are stable
  // },

  images: {
    remotePatterns: [
      // Supabase Storage
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      // User avatars from Google OAuth
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
    ],
  },

  // The English version is off: old /en links open the same page in Spanish.
  async redirects() {
    return [
      { source: '/en', destination: '/', permanent: false },
      { source: '/en/:path+', destination: '/:path+', permanent: false },
    ]
  },

  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },
}

export default withNextIntl(nextConfig)
