// ============================================================================
// modules/news/feeds.ts — automatic news from the public RSS feeds of local outlets.
//
// We publish only the headline, a short summary, the outlet's name and a link to the
// original story. Never the full text or the photo: those belong to the outlet.
// A feed that fails is skipped; the others keep working.
// ============================================================================
import { slugify } from '@/lib/utils'
import type { NewsItem } from './types'

interface Feed {
  url: string
  name: string
  host: string          // stories must link to this domain
  onlyEnsenada: boolean // true = regional feed: keep only stories that mention Ensenada
}

const FEEDS: Feed[] = [
  { url: 'https://www.elimparcial.com/arc/outboundfeeds/rss/category/tij/ensenada/?outputType=xml', name: 'El Imparcial', host: 'elimparcial.com', onlyEnsenada: false },
  { url: 'https://zetatijuana.com/tag/ensenada/feed/', name: 'Semanario ZETA', host: 'zetatijuana.com', onlyEnsenada: false },
  { url: 'https://gaceta.uabc.mx/rss.xml', name: 'Gaceta UABC', host: 'uabc.mx', onlyEnsenada: true },
  { url: 'https://todos.cicese.mx/feed', name: 'CICESE', host: 'cicese.mx', onlyEnsenada: false },
]

const MAX_AGE_DAYS = 45
const EXCERPT_CHARS = 220

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', iexcl: '¡', iquest: '¿',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', uuml: 'ü', ntilde: 'ñ',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ',
}
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, code: string) => {
    if (code[0] !== '#') return ENTITIES[code] ?? whole
    const n = /^#x/i.test(code) ? Number.parseInt(code.slice(2), 16) : Number(code.slice(1))
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
  })

function tag(xml: string, name: string): string {
  const raw = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))?.[1]?.trim() ?? ''
  const cdata = raw.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/)
  return cdata ? cdata[1]! : decode(raw)
}

/** HTML → plain text (React escapes it again when rendering). */
const plain = (html: string) =>
  decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()

function shorten(text: string): string | null {
  const t = text.replace(/\s*(The post|La entrada) .*$/, '').trim() // WordPress footer
  if (!t) return null
  if (t.length <= EXCERPT_CHARS) return t
  return `${t.slice(0, EXCERPT_CHARS).replace(/\s+\S*$/, '')}…`
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const RULES: [slug: string, es: string, en: string, words: RegExp][] = [
  ['deportes-news', 'Deportes', 'Sports', /\b(deport\w*|futbol|beisbol|basquet\w*|box|boxe\w*|maraton|torneo|campeon\w*|atleta\w*|liga|ciclis\w*|surf\w*|carrera|baja 1000|baja 500)\b/],
  ['turismo-news', 'Turismo', 'Tourism', /\b(turis\w*|crucero\w*|hotel\w*|valle de guadalupe|vino|vinos|vinicola\w*|vendimia\w*|playa\w*|bufadora|visitantes)\b/],
  ['cultura-news', 'Cultura', 'Culture', /\b(cultur\w*|museo\w*|concierto\w*|arte|artista\w*|teatro|musica\w*|libro\w*|exposicion\w*|cine|carnaval|ciencia|cientific\w*|oceano\w*|uabc|cicese)\b/],
  ['gobierno-news', 'Gobierno', 'Government', /\b(alcalde\w*|ayuntamiento|cabildo|regidor\w*|gobierno|gobernadora?|municipal\w*|congreso|diputad\w*|predial|presupuesto)\b/],
  ['negocios-news', 'Negocios', 'Business', /\b(empres\w*|econom\w*|comerci\w*|negocio\w*|inversion\w*|empleo\w*|industria\w*|pesca|pesquer\w*|agricol\w*|puerto)\b/],
]
export function categorize(text: string): { slug: string; es: string; en: string } {
  const hit = RULES.find(([, , , words]) => words.test(norm(text)))
  return hit ? { slug: hit[0], es: hit[1], en: hit[2] } : { slug: 'local', es: 'Local', en: 'Local' }
}

function hash(s: string): string {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0
  return h.toString(36)
}

/** Story URL without tracking parameters; null unless it is https on the outlet's own domain. */
function cleanUrl(raw: string, host: string): string | null {
  try {
    const u = new URL(raw.trim())
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    if (u.hostname !== host && !u.hostname.endsWith(`.${host}`)) return null
    u.protocol = 'https:'
    u.hash = ''
    for (const k of [...u.searchParams.keys()]) if (k.startsWith('utm_')) u.searchParams.delete(k)
    return u.toString()
  } catch {
    return null
  }
}

export function parseFeed(xml: string, feed: Pick<Feed, 'name' | 'host' | 'onlyEnsenada'>, now = Date.now()): NewsItem[] {
  const out: NewsItem[] = []
  for (const [, item] of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)) {
    const title = plain(tag(item!, 'title'))
    const url = cleanUrl(tag(item!, 'link'), feed.host)
    const time = Date.parse(tag(item!, 'pubDate'))
    if (!title || !url || Number.isNaN(time)) continue
    if (time > now + 3_600_000 || now - time > MAX_AGE_DAYS * 86_400_000) continue
    const summary = plain(tag(item!, 'description'))
    if (feed.onlyEnsenada && !/\bensenada\b/.test(norm(`${title} ${summary}`))) continue
    const cat = categorize(title)
    const id = hash(url)
    out.push({
      id: `rss-${id}`, slug: `${slugify(title).slice(0, 80).replace(/-+$/, '') || 'nota'}-${id}`,
      title_es: title, title_en: null, excerpt_es: shorten(summary), excerpt_en: null, featured_image: null,
      category_slug: cat.slug, category_name_es: cat.es, category_name_en: cat.en,
      source_type: 'aggregated', source_name: feed.name, source_url: url,
      published_at: new Date(Math.min(time, now)).toISOString(), is_featured: false,
    })
  }
  return out
}

async function readFeed(feed: Feed): Promise<NewsItem[]> {
  try {
    const res = await fetch(feed.url, {
      headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
      next: { revalidate: 900 }, // Next keeps serving the last good copy if a refresh fails
      signal: AbortSignal.timeout(6000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return parseFeed(await res.text(), feed)
  } catch (e) {
    console.error(`[news/feeds] ${feed.name}:`, e instanceof Error ? e.message : e)
    return []
  }
}

/** All stories from every feed, newest first, no repeats. */
export async function getFeedNews(): Promise<NewsItem[]> {
  const all = (await Promise.all(FEEDS.map(readFeed))).flat()
  return mergeNews(all)
}

/** Newest first; the first copy of a story wins (same link or same headline). */
export function mergeNews(items: NewsItem[]): NewsItem[] {
  const seen = new Set<string>()
  return items
    .filter(n => {
      const keys = [norm(n.title_es), ...(n.source_url ? [n.source_url] : [])]
      if (keys.some(k => seen.has(k))) return false
      keys.forEach(k => seen.add(k))
      return true
    })
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
}
