'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import NextLink from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'

/** Previous / next links for the directory lists. Keeps the search and category in the URL. */
export function DirectoryPager({ page, hasNext }: { page: number; hasNext: boolean }) {
  const pathname = usePathname()
  const params = useSearchParams()
  if (page <= 1 && !hasNext) return null
  const href = (p: number) => {
    const q = new URLSearchParams(params.toString())
    if (p > 1) q.set('pagina', String(p))
    else q.delete('pagina')
    const s = q.toString()
    return s ? `${pathname}?${s}` : pathname
  }
  const style = { display: 'inline-flex', alignItems: 'center', gap: 6 }
  return (
    <nav style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }} aria-label="Paginación">
      {page > 1 ? <NextLink href={href(page - 1)} className="fp-chip" style={style}><ArrowLeft size={14} aria-hidden="true" /> Anterior</NextLink> : <span />}
      {hasNext && <NextLink href={href(page + 1)} className="fp-chip" style={style}>Siguiente <ArrowRight size={14} aria-hidden="true" /></NextLink>}
    </nav>
  )
}
