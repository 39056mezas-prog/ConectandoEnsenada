import type { Metadata } from 'next'

// page.tsx is a client component and cannot export metadata.
export const metadata: Metadata = { title: 'Crear cuenta', robots: { index: false } }

export default function RegistroLayout({ children }: { children: React.ReactNode }) {
  return children
}
