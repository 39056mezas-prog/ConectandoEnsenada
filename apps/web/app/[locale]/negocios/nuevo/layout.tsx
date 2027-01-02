import type { Metadata } from 'next'

// page.tsx is a client component and cannot export metadata.
export const metadata: Metadata = { title: 'Agregar un negocio', robots: { index: false }, alternates: {} }

export default function NuevoNegocioLayout({ children }: { children: React.ReactNode }) {
  return children
}
