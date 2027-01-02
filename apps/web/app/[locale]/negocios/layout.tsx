import type { Metadata } from 'next'

// page.tsx is a client component and cannot export metadata.
export const metadata: Metadata = {
  // A plain string here would drop the site name from the titles of the pages below.
  title: { default: 'Negocios en Ensenada', template: '%s | ConectandoEnsenada.org' },
  description: 'Directorio de negocios en Ensenada, Baja California: restaurantes, tiendas, servicios, bodegas y más, con mapa y datos de contacto.',
  alternates: { canonical: '/negocios' },
}

export default function NegociosLayout({ children }: { children: React.ReactNode }) {
  return children
}
