import { NextResponse } from 'next/server'
import { unstable_cache } from 'next/cache'
import { fetchOsmPlaces } from '@/modules/directory/osm'

/**
 * GET /api/content/places — today's list of places from OpenStreetMap, as JSON.
 * The database reads it four times a day (migration 19, job "sync-places").
 * Public data, no input. Cached for 12 h so visitors can never flood OpenStreetMap;
 * a failure is not cached.
 */
export const dynamic = 'force-dynamic'
export const maxDuration = 180

const getPlaces = unstable_cache(fetchOsmPlaces, ['osm-places-v1'], { revalidate: 43_200 })

export async function GET() {
  try {
    return NextResponse.json(await getPlaces())
  } catch (e) {
    console.error('[content/places]', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'source unavailable' }, { status: 502 })
  }
}
