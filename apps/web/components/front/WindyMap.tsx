import { getTranslations } from 'next-intl/server'
import { ArrowUpRight } from 'lucide-react'

// Same view as https://www.windy.com/?31.815,-116.606,5
// Windy's free widget is for media sites, not commercial ones, and its logo must stay visible and
// clickable: do not cover or crop the iframe. https://account.windy.com/agreements/windy-terms-of-use (8.4)
const VIEW = { lat: '31.815', lon: '-116.606', zoom: '5' } as const

const WINDY_PAGE = `https://www.windy.com/?${VIEW.lat},${VIEW.lon},${VIEW.zoom}`
const WINDY_EMBED = `https://embed.windy.com/embed.html?${new URLSearchParams({
  type: 'map', location: 'coordinates', ...VIEW,
  overlay: 'wind', product: 'ecmwf', level: 'surface',
  metricWind: 'km/h', metricTemp: '°C', metricRain: 'mm',
})}`

/** Live, animated weather map of Ensenada: the first thing on the front page. */
export async function WindyMap({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'front' })
  return (
    <section className="container-app fp-windy" aria-labelledby="windy-h">
      <div className="fp-sechead">
        <h2 id="windy-h">{t('windy_title')}</h2>
        <a href={WINDY_PAGE} target="_blank" rel="noopener noreferrer">{t('windy_open')} <ArrowUpRight size={14} strokeWidth={2.5} aria-hidden="true" /></a>
      </div>
      <iframe className="fp-windy-frame" src={WINDY_EMBED} title={t('windy_frame')} />
    </section>
  )
}
