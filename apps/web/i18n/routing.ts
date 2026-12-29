import { defineRouting } from 'next-intl/routing'

/**
 * The site is Spanish only (decided 2026-12-29: no mixing of languages).
 * Visitors with an English browser used to be sent to a half-translated /en;
 * old /en links now redirect to the Spanish page (see next.config.ts).
 */
export const routing = defineRouting({
  locales: ['es'],
  defaultLocale: 'es',
  localePrefix: 'as-needed',
  localeDetection: false,
})

export type Routing = typeof routing
