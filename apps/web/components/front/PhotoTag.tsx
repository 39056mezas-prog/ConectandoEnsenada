/** Small label on a photo: what kind of photo it is and who took it. */
export function PhotoTag({ kind, author, locale = 'es' }: { kind: 'archive' | 'example' | 'real'; author: string; locale?: string }) {
  const label = kind === 'real' ? null
    : kind === 'archive' ? (locale === 'en' ? 'File photo' : 'Foto de archivo')
    : (locale === 'en' ? 'Example photo' : 'Foto ilustrativa')
  return (
    <span style={{ position: 'absolute', left: 0, bottom: 0, maxWidth: '100%', padding: '0.1875rem 0.5rem', background: 'rgb(2 11 24 / 0.72)', color: '#fff', font: '600 0.6875rem/1.35 var(--font-sans)', borderTopRightRadius: 'var(--radius-md)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
      {[label, author].filter(Boolean).join(' · ')}
    </span>
  )
}
