import type { Metadata } from 'next'

// page.tsx is a client component and cannot export metadata.
export const metadata: Metadata = { title: 'Recuperar acceso', robots: { index: false } }

export default function RecuperarLayout({ children }: { children: React.ReactNode }) {
  return children
}
