import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { fetchOsmPlaces } from '@/modules/directory/osm'
import { getFeedNews } from '@/modules/news/feeds'

/**
 * GET /api/cron/sync — fills the site by itself. Vercel calls it once a day (vercel.json).
 *
 * Safe to open by hand: it takes no input, and each source runs at most once an hour.
 * If CRON_SECRET is set in Vercel, only Vercel's own scheduler can call it.
 * Outside production, ?dry=1 shows what it would save without touching the database.
 */
export const dynamic = 'force-dynamic'
export const maxDuration = 180

type Rpc = (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  if (process.env.VERCEL_ENV !== 'production' && new URL(request.url).searchParams.has('dry')) {
    const [news, places] = await Promise.allSettled([getFeedNews(), fetchOsmPlaces()])
    const count = (keys: (string | null)[]) => keys.reduce<Record<string, number>>((acc, k) => ({ ...acc, [k ?? '-']: (acc[k ?? '-'] ?? 0) + 1 }), {})
    return NextResponse.json({
      news: news.status === 'fulfilled' ? { total: news.value.length, bySource: count(news.value.map(n => n.source_name)), byCategory: count(news.value.map(n => n.category_slug)), sample: news.value.slice(0, 8) } : String(news.reason),
      places: places.status === 'fulfilled' ? { total: places.value.length, byType: count(places.value.map(p => p.place_type)), byCategory: count(places.value.map(p => p.category_slug)), sample: places.value.filter((_, i) => i % Math.ceil(places.value.length / 25) === 0) } : String(places.reason),
    })
  }

  const admin = createAdminClient()
  const rpc = admin.rpc.bind(admin) as unknown as Rpc
  const call = async (name: string, args: Record<string, unknown>) => {
    const { data, error } = await rpc(name, args)
    if (error) throw new Error(`${name}: ${error.message}`)
    return data
  }

  const run = async (source: string, job: () => Promise<unknown>) => {
    try {
      if (!(await call('claim_sync', { p_source: source }))) return { ok: true, skipped: 'ran less than an hour ago' }
      return { ok: true, result: await job() }
    } catch (e) {
      console.error(`[cron/sync] ${source}:`, e instanceof Error ? e.message : e)
      return { ok: false }
    }
  }

  const [news, places] = await Promise.all([
    run('news', async () => call('sync_news', { p_rows: await getFeedNews() })),
    run('places', async () => call('sync_places', { p_rows: await fetchOsmPlaces() })),
  ])
  revalidatePath('/', 'layout')
  return NextResponse.json({ news, places }, { status: news.ok && places.ok ? 200 : 500 })
}
