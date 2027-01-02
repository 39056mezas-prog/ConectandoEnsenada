import type { Metadata } from 'next'
import { PHOTOS } from '@/lib/photos'

export const metadata: Metadata = { title: 'Créditos de las fotos', description: 'Autores y licencias de las fotos de ConectandoEnsenada.org.', alternates: { canonical: '/creditos' } }

const link = { color: 'var(--color-cyan-700)', fontWeight: 700 }

export default async function CreditosPage({ params }: { params: Promise<{ locale: string }> }) {
  const en = (await params).locale === 'en'
  return (
    <div className="container-app" style={{ maxWidth: '860px', paddingTop: '2rem', paddingBottom: '3.5rem' }}>
      <h1 style={{ fontFamily: 'var(--font-serif)', fontWeight: 800, fontSize: 'clamp(2rem, 4.5vw, 2.75rem)', letterSpacing: '-0.02em', color: 'var(--color-navy-600)' }}>{en ? 'Photo credits' : 'Créditos de las fotos'}</h1>
      <p style={{ color: 'var(--color-text-secondary)', margin: '0.5rem 0 1.75rem', lineHeight: 1.65 }}>
        {en ? 'These photos come from Wikimedia Commons. They are shown smaller and the page may crop them. Thank you to the people who took them.'
            : 'Estas fotos vienen de Wikimedia Commons. Se muestran más pequeñas y la página puede recortarlas. Gracias a quienes las tomaron.'}
      </p>
      <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: '1rem' }}>
        {Object.values(PHOTOS).map(p => (
          <li key={p.src} style={{ display: 'grid', gridTemplateColumns: '96px minmax(0, 1fr)', gap: '1rem', alignItems: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.small} alt="" loading="lazy" style={{ width: 96, height: 68, objectFit: 'cover', borderRadius: 'var(--radius-md)' }} />
            <div style={{ fontSize: '0.9375rem', lineHeight: 1.5 }}>
              <b style={{ color: 'var(--color-navy-600)' }}>{p.alt}</b><br />
              {p.author} · {p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noopener noreferrer license" style={link}>{p.license}</a> : p.license} · <a href={p.source} target="_blank" rel="noopener noreferrer" style={link}>Original</a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
