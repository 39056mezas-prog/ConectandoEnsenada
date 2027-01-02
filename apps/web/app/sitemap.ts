import type { MetadataRoute } from 'next'
import { createPublicClient } from '@/lib/supabase/server'
import { getSiteUrl } from '@/lib/site-url'
import { getClassifieds } from '@/modules/classifieds/queries'

// The directory list loads in the browser, so without this file Google has no path to the business pages.
export const revalidate = 3600

const PAGES = ['', '/noticias', '/negocios', '/restaurantes', '/playas', '/turismo', '/clasificados', '/contacto', '/privacidad', '/terminos']
const PAGE_SIZE = 100 // the most search_places() returns per call
const MAX_PLACES = 10_000

async function placeSlugs(): Promise<string[]> {
  const slugs = new Set<string>()
  try {
    const supabase = createPublicClient()
    for (let offset = 0; offset < MAX_PLACES; offset += PAGE_SIZE) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.rpc as any)('search_places', {
        p_query: null, p_place_type: null, p_category_id: null, p_limit: PAGE_SIZE, p_offset: offset,
      })
      if (error) throw new Error(error.message)
      const rows = Array.isArray(data) ? (data as { slug: string }[]) : []
      rows.forEach(r => slugs.add(r.slug))
      if (rows.length < PAGE_SIZE) break
    }
  } catch (e) {
    console.error('[sitemap] places failed:', e instanceof Error ? e.message : e)
  }
  return [...slugs]
}

// News is left out on purpose: those stories link to the outlet that wrote them, they are not our pages.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl()
  const [places, ads] = await Promise.all([placeSlugs(), getClassifieds({ limit: 50 })])
  return [
    ...PAGES.map(p => ({ url: `${base}${p || '/'}` })),
    ...places.map(slug => ({ url: `${base}/negocios/${encodeURIComponent(slug)}` })),
    ...(ads.demo ? [] : ads.items.map(a => ({ url: `${base}/clasificados/${encodeURIComponent(a.slug)}`, lastModified: a.created_at }))),
  ]
}
