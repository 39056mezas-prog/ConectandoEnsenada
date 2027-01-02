import type { Metadata } from 'next'

// page.tsx is a client component and cannot export metadata.
export const metadata: Metadata = { title: 'Iniciar sesión', robots: { index: false } }

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children
}
