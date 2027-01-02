import { getTranslations } from 'next-intl/server'
import type { FxSnapshot } from '@/lib/live/fx'
import { formatShortDate, num } from '@/lib/format'
import { Sparkline } from './Sparkline'
import { FxConverter } from './FxConverter'

export async function FxPanel({ locale, fx }: { locale: string; fx: FxSnapshot | null }) {
  const t = await getTranslations({ locale, namespace: 'front' })
  return (
    <section className="fp-panel" aria-labelledby="fx-h">
      <h2 id="fx-h">{t('fx_title')}</h2>
      {!fx ? (
        <p className="fp-small" style={{ marginTop: '0.75rem' }}>{t('fx_unavailable')}</p>
      ) : (
        <>
          <p className="fp-small" style={{ marginTop: '0.75rem' }}>{t('fx_per')}</p>
          <p className="fp-big" aria-label={`${num(fx.rate, locale, 2)} ${t('fx_mxn')}`}>
            ${num(fx.rate, locale, 2)} <span style={{ fontSize: '1.125rem', fontWeight: 700, fontFamily: 'var(--font-display)', letterSpacing: 0 }}>MXN</span>
          </p>
          <div style={{ margin: '0.75rem 0 0.25rem' }}><Sparkline points={fx.series} /></div>
          <p className="fp-small">{t('fx_14d')} · {t('fx_date')} {formatShortDate(fx.date, locale)}</p>
          <hr />
          <FxConverter rate={fx.rate} locale={locale} labels={{ usd: t('conv_usd'), mxn: t('conv_mxn') }} />
          <p className="fp-small" style={{ marginTop: '0.75rem' }}>{t('fx_ref')}</p>
        </>
      )}
    </section>
  )
}
