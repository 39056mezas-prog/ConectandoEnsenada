// ============================================================================
// lib/photo-pick.ts — which photo goes with which story or place.
//
// Honesty rule: a photo is shown AS a place only when it really is that place
// (REAL_PLACES). Any other photo is labelled "Foto de archivo" / "Foto ilustrativa".
// Credits and licences: lib/photos.ts, shown at /creditos.
// ============================================================================
import { PHOTOS, type Photo, type PhotoId } from './photos'

const TOPIC: Record<string, PhotoId[]> = {
  'local':         ['bahia', 'malecon', 'bandera', 'maneadero', 'malecon-2', 'ventana-al-mar'],
  'gobierno-news': ['ventana-al-mar', 'bandera', 'bahia'],
  'turismo-news':  ['crucero', 'bufadora', 'vino-2', 'malecon', 'playa-el-faro'],
  'negocios-news': ['mercado', 'vino-1', 'vino-5', 'bahia'],
  'deportes-news': ['baja-1000', 'baja-1000-meta', 'playa-san-miguel'],
  'cultura-news':  ['riviera', 'ventana-al-mar', 'estero'],
}

const REAL_PLACES: Record<string, PhotoId> = {
  'la bufadora': 'bufadora',
  'playa hermosa': 'playa-hermosa',
  'playa el faro': 'playa-el-faro',
  'playa san miguel': 'playa-san-miguel',
  'playa saldamando': 'playa-saldamando',
  'malecon de ensenada': 'malecon',
  'centro cultural riviera de ensenada': 'riviera',
  'centro social civico y cultural riviera de ensenada': 'riviera',
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

function indexFor(seed: string, length: number) {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return h % length
}
const choose = (ids: PhotoId[], seed: string): Photo => PHOTOS[ids[indexFor(seed, ids.length)]!]

/** Archive photo for a story without its own picture. Same story → same photo. */
export function storyPhoto(categorySlug: string | null, seed: string): Photo {
  return choose(TOPIC[categorySlug ?? ''] ?? TOPIC['local']!, seed)
}

/** One photo per story, avoiding the same picture twice while the topic still has others. */
export function storyPhotos(stories: { id: string; category_slug: string | null }[]): Map<string, Photo> {
  const used = new Set<PhotoId>()
  const out = new Map<string, Photo>()
  for (const s of stories) {
    const ids = TOPIC[s.category_slug ?? ''] ?? TOPIC['local']!
    const free = ids.filter(id => !used.has(id))
    const start = indexFor(s.id, ids.length)
    const id = free.length ? (ids.slice(start).concat(ids).find(i => !used.has(i)) ?? free[0]!) : ids[start]!
    used.add(id)
    out.set(s.id, PHOTOS[id])
  }
  return out
}

interface PlaceLike { slug: string; name_es: string; place_type: string; short_desc_es?: string | null }

/** Real photo of the place, or a labelled example of its kind (tacos, vineyards), or nothing. */
export function placePhoto(place: PlaceLike): { photo: Photo; real: boolean } | null {
  const real = REAL_PLACES[norm(place.name_es)]
  if (real && ['beach', 'attraction', 'nature_spot'].includes(place.place_type)) return { photo: PHOTOS[real], real: true }
  if (place.place_type === 'restaurant') {
    // Only where the food in the picture fits: not a burger chain or a bar.
    if (/mariscos|pescado|tacos|mexicana/i.test(place.short_desc_es ?? '') || /\b(tacos?|taqueria|mariscos?|marisqueria|pescado)\b/.test(norm(place.name_es))) {
      return { photo: choose(['taco-1', 'taco-2', 'taco-3', 'mercado'], place.slug), real: false }
    }
    return null
  }
  if (/^vin[ií]cola/i.test(place.short_desc_es ?? '')) return { photo: choose(['vino-1', 'vino-2', 'vino-3', 'vino-4', 'vino-5'], place.slug), real: false }
  return null
}
