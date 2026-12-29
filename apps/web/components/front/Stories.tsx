import { Link } from '@/i18n/navigation'
import { timeAgo } from '@/lib/format'
import { pickLang, type NewsItem } from '@/modules/news/types'
import { storyPhoto } from '@/lib/photo-pick'
import type { Photo } from '@/lib/photos'
import { PhotoTag } from './PhotoTag'
import { Thumb } from './Thumb'

const isDemo = (n: NewsItem) => n.source_type === 'demo'

function Meta({ item, locale, demoLabel }: { item: NewsItem; locale: string; demoLabel: string }) {
  const cat = pickLang(item.category_name_es, item.category_name_en, locale)
  return (
    <div className="fp-meta">
      {isDemo(item) && <b>{demoLabel}</b>}
      {!isDemo(item) && cat && <b>{cat}</b>}
      <time dateTime={item.published_at}>{timeAgo(item.published_at, locale)}</time>
      {item.source_name && !isDemo(item) && item.source_type !== 'original' && <span>{item.source_name}</span>}
    </div>
  )
}

function StoryLink({ item, children }: { item: NewsItem; children: React.ReactNode }) {
  // Demo stories have no real page behind them, so they are not links.
  if (isDemo(item)) return <span>{children}</span>
  // Stories from other outlets open at the outlet: we only show the headline and a summary.
  if (item.source_type === 'aggregated' && item.source_url && /^https:\/\//i.test(item.source_url)) {
    return <a href={item.source_url} target="_blank" rel="noopener" className="fp-title-link">{children}</a>
  }
  return <Link href={`/noticias/${item.slug}`} className="fp-title-link">{children}</Link>
}

/** The story's own photo, or an archive photo of Ensenada labelled as such. */
function StoryThumb({ item, photo, locale, size, ratio, priority }: { item: NewsItem; photo?: Photo; locale: string; size: 'large' | 'small' | 'mini'; ratio: string; priority?: boolean }) {
  if (item.featured_image || isDemo(item)) return <Thumb src={item.featured_image} ratio={ratio} priority={priority} />
  const p = photo ?? storyPhoto(item.category_slug, item.id)
  return (
    <Thumb src={size === 'large' ? p.src : p.small} ratio={ratio} priority={priority}>
      {size !== 'mini' && <PhotoTag kind="archive" author={p.author} locale={locale} />}
    </Thumb>
  )
}

/** Big story: image on top, large serif headline, excerpt. */
export function LeadStory({ item, photo, locale, demoLabel }: { item: NewsItem; photo?: Photo; locale: string; demoLabel: string }) {
  const title = pickLang(item.title_es, item.title_en, locale)
  const excerpt = pickLang(item.excerpt_es, item.excerpt_en, locale)
  return (
    <article className="fp-story" style={{ display: 'grid', gap: '0.875rem' }}>
      <StoryLink item={item}><StoryThumb item={item} photo={photo} locale={locale} size="large" ratio="16 / 9" priority /></StoryLink>
      <h3 className="fp-title" style={{ fontSize: 'clamp(1.75rem, 3.6vw, 2.75rem)', fontWeight: 800 }}><StoryLink item={item}>{title}</StoryLink></h3>
      {excerpt && <p className="fp-excerpt">{excerpt}</p>}
      <Meta item={item} locale={locale} demoLabel={demoLabel} />
    </article>
  )
}

/** Compact row: headline + meta on the left, small thumbnail on the right. */
export function StoryRow({ item, photo, locale, demoLabel, showThumb = true }: { item: NewsItem; photo?: Photo; locale: string; demoLabel: string; showThumb?: boolean }) {
  const title = pickLang(item.title_es, item.title_en, locale)
  return (
    <article className="fp-story fp-row" style={showThumb ? undefined : { gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <div style={{ display: 'grid', gap: '0.375rem' }}>
        <h3 className="fp-title" style={{ fontSize: '1.1875rem' }}><StoryLink item={item}>{title}</StoryLink></h3>
        <Meta item={item} locale={locale} demoLabel={demoLabel} />
      </div>
      {showThumb && <StoryLink item={item}><StoryThumb item={item} photo={photo} locale={locale} size="mini" ratio="1 / 1" /></StoryLink>}
    </article>
  )
}

/** Text-led card for the "more news" grid: thumbnail, headline, meta. */
export function StoryCard({ item, photo, locale, demoLabel }: { item: NewsItem; photo?: Photo; locale: string; demoLabel: string }) {
  const title = pickLang(item.title_es, item.title_en, locale)
  return (
    <article className="fp-story" style={{ display: 'grid', gap: '0.625rem', alignContent: 'start' }}>
      <StoryLink item={item}><StoryThumb item={item} photo={photo} locale={locale} size="small" ratio="3 / 2" /></StoryLink>
      <h3 className="fp-title" style={{ fontSize: '1.25rem' }}><StoryLink item={item}>{title}</StoryLink></h3>
      <Meta item={item} locale={locale} demoLabel={demoLabel} />
    </article>
  )
}
