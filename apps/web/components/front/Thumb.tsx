import { Briefcase, Landmark, Map, MapPin, Palette, Trophy, type LucideIcon } from 'lucide-react'
import { BrandMark } from '@/components/brand/BrandLogo'

/** Stories without a photo get a picture of their topic instead of a blank box. */
const TOPIC: Record<string, { Icon: LucideIcon; bg: string }> = {
  'local':         { Icon: MapPin,    bg: 'linear-gradient(150deg, #0e7490, #0B3C6F)' },
  'gobierno-news': { Icon: Landmark,  bg: 'linear-gradient(150deg, #475569, #1e293b)' },
  'turismo-news':  { Icon: Map,       bg: 'linear-gradient(150deg, #0891b2, #065F46)' },
  'negocios-news': { Icon: Briefcase, bg: 'linear-gradient(150deg, #b45309, #7c2d12)' },
  'deportes-news': { Icon: Trophy,    bg: 'linear-gradient(150deg, #15803d, #14532d)' },
  'cultura-news':  { Icon: Palette,   bg: 'linear-gradient(150deg, #7C3AED, #4C1D95)' },
}

/** Story / ad image. Plain <img> on purpose: source images can come from any host. */
export function Thumb({ src, alt = '', ratio = '16 / 10', style, priority = false, category }: { category?: string | null; src: string | null; alt?: string; ratio?: string; style?: React.CSSProperties; priority?: boolean }) {
  const topic = category ? TOPIC[category] : undefined
  return (
    <div className="fp-thumb" style={{ aspectRatio: ratio, ...style }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" />
      ) : topic ? (
        <div className="fp-thumb-empty" aria-hidden="true" style={{ background: topic.bg }}><topic.Icon color="rgb(255 255 255 / 0.85)" strokeWidth={1.5} style={{ width: '32%', height: '32%', maxWidth: 96 }} /></div>
      ) : (
        <div className="fp-thumb-empty" aria-hidden="true"><BrandMark size={44} color="rgb(255 255 255 / 0.28)" /></div>
      )}
    </div>
  )
}
