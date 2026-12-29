import { NextResponse } from 'next/server'
import { getFeedNews } from '@/modules/news/feeds'

/**
 * GET /api/content/news — current stories from the local outlets' feeds, as JSON.
 * The database saves them every hour (migration 19, job "sync-news").
 */
export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(await getFeedNews())
}
