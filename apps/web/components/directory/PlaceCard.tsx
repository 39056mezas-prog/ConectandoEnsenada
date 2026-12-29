'use client'

import Image from 'next/image'
import { MapPin, Star, BadgeCheck, Building2, UtensilsCrossed, Umbrella, Mountain, Trees, Camera, type LucideIcon } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { BrandMark } from '@/components/brand/BrandLogo'
import { placePhoto } from '@/lib/photo-pick'
import { PhotoTag } from '@/components/front/PhotoTag'
import type { PlaceSearchResult } from '@/modules/directory/types'

const TYPE_ICON: Partial<Record<PlaceSearchResult['place_type'], LucideIcon>> = {
  business: Building2, restaurant: UtensilsCrossed, beach: Umbrella, trail: Mountain, park: Trees, nature_spot: Trees, attraction: Camera,
}

interface PlaceCardProps {
  place: PlaceSearchResult
  categoryName?: string
  coverImage?: string | null
}

function StarRating({ rating, count }: { rating: number; count: number }) {
  const stars = Math.round(rating)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
      <div style={{ display: 'flex', gap: '1px' }}>
        {[1, 2, 3, 4, 5].map((s) => (
          <svg
            key={s}
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill={s <= stars ? '#F59E0B' : '#D1D5DB'}
          >
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        ))}
      </div>
      <span style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>
        {rating > 0 ? `${rating.toFixed(1)} (${count})` : 'Sin reseñas'}
      </span>
    </div>
  )
}

export function PlaceCard({ place, categoryName, coverImage }: PlaceCardProps) {
  const TypeIcon = TYPE_ICON[place.place_type]
  const free = coverImage ? null : placePhoto(place)
  const isPremium = ['starter', 'pro', 'enterprise'].includes(place.plan_type)

  return (
    <Link
      href={`/negocios/${place.slug}`}
      style={{ textDecoration: 'none', display: 'block' }}
    >
      <article
        className="card"
        style={{
          overflow: 'hidden',
          cursor: 'pointer',
          position: 'relative',
        }}
      >
        {/* ── Cover image / placeholder ──────────────────────────────────── */}
        <div
          style={{
            height: '160px',
            background: coverImage
              ? 'transparent'
              : `radial-gradient(90% 80% at 80% 0%, rgb(42 171 226 / 0.45), transparent 60%), linear-gradient(160deg, var(--color-navy-700), var(--color-navy-600))`,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {coverImage ? (
            <Image
              src={coverImage}
              alt={place.name_es}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              style={{ objectFit: 'cover' }}
            />
          ) : free ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={free.photo.small} alt={free.real ? free.photo.alt : ''} loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
              <PhotoTag kind={free.real ? 'real' : 'example'} author={free.photo.author} />
            </>
          ) : (
            <div
              style={{
                position: 'absolute', inset: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <span aria-hidden="true" style={{ opacity: TypeIcon ? 0.55 : 0.16 }}>
                {TypeIcon ? <TypeIcon size={60} strokeWidth={1.4} color="#fff" /> : <BrandMark size={84} color="#fff" />}
              </span>
            </div>
          )}

          {/* Plan badge — only for featured/premium */}
          {place.featured && (
            <div
              style={{
                position: 'absolute', top: '0.5rem', left: '0.5rem',
                background: 'linear-gradient(180deg, #fbbf24, #f59e0b)', color: '#3b2400',
                fontSize: '0.6875rem', fontWeight: 800,
                fontFamily: 'var(--font-display)',
                padding: '0.1875rem 0.5rem 0.1875rem 0.375rem',
                borderRadius: 'var(--radius-full)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                boxShadow: 'var(--shadow-inset-top), 0 4px 10px -2px rgb(120 70 0 / 0.5)',
              }}
            >
              <Star size={11} fill="currentColor" strokeWidth={0} aria-hidden="true" /> Destacado
            </div>
          )}

          {/* Verified badge */}
          {place.verified && (
            <div
              style={{
                position: 'absolute', top: '0.5rem', right: '0.5rem',
                background: 'rgba(255,255,255,0.96)',
                borderRadius: 'var(--radius-full)',
                padding: '0.25rem',
                display: 'flex', alignItems: 'center',
                boxShadow: '0 4px 10px -2px rgb(2 11 24 / 0.35)',
              }}
              title="Verificado"
            >
              <BadgeCheck size={16} strokeWidth={2.25} color="var(--color-accent-hover)" aria-label="Verificado" />
            </div>
          )}
        </div>

        {/* ── Content ──────────────────────────────────────────────────────── */}
        <div style={{ padding: '1rem' }}>
          {/* Category */}
          {categoryName && (
            <p
              style={{
                fontSize: '0.6875rem',
                fontWeight: 600,
                color: 'var(--color-accent)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '0.25rem',
                fontFamily: 'var(--font-display)',
              }}
            >
              {categoryName}
            </p>
          )}

          {/* Name */}
          <h3
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1rem',
              fontWeight: 700,
              color: 'var(--color-navy-600)',
              marginBottom: '0.375rem',
              lineHeight: 1.3,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {place.name_es}
          </h3>

          {/* Short description */}
          {isPremium && place.short_desc_es && (
            <p
              style={{
                fontSize: '0.8125rem',
                color: 'var(--color-text-secondary)',
                marginBottom: '0.5rem',
                lineHeight: 1.5,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {place.short_desc_es}
            </p>
          )}

          {/* Rating */}
          <div style={{ marginBottom: '0.5rem' }}>
            <StarRating rating={place.avg_rating} count={place.review_count} />
          </div>

          {/* Address */}
          {place.address || place.neighborhood ? (
            <p
              style={{
                fontSize: '0.75rem',
                color: 'var(--color-text-tertiary)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.25rem',
              }}
            >
              <MapPin size={13} strokeWidth={2} aria-hidden="true" style={{ flexShrink: 0, marginTop: '1px' }} />
              <span style={{ lineHeight: 1.4 }}>
                {place.neighborhood ?? place.address}
              </span>
            </p>
          ) : null}
        </div>
      </article>
    </Link>
  )
}
