import type { Metadata } from 'next'

// page.tsx is a client component and cannot export metadata.
export const metadata: Metadata = { title: 'Contacto', description: 'Escríbenos: reportes, correcciones de información, publicidad y colaboraciones en ConectandoEnsenada.org.', alternates: { canonical: '/contacto' } }

export default function ContactoLayout({ children }: { children: React.ReactNode }) {
  return children
}
