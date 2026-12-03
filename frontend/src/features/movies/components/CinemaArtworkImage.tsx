import { useState } from 'react'
import { KagoraLogo } from '@/components/cinematic/KagoraLogo'
import { cn } from '@/lib/cn'
import {
  resolveTmdbArtwork,
  type ArtworkKind,
  type ArtworkSize,
} from '@/lib/tmdbImage'

interface CinemaArtworkImageProps {
  url: string | null | undefined
  alt: string
  title: string
  year?: number | null
  kind: ArtworkKind
  size: ArtworkSize
  sizes?: string
  loading?: 'eager' | 'lazy'
  fetchPriority?: 'high' | 'low' | 'auto'
  className?: string
  imageClassName?: string
}

export function CinemaArtworkImage({
  url,
  alt,
  title,
  year,
  kind,
  size,
  sizes,
  loading = 'lazy',
  fetchPriority = 'auto',
  className,
  imageClassName,
}: CinemaArtworkImageProps) {
  const resolved = resolveTmdbArtwork(url, kind, size)

  const [useOriginalUrl, setUseOriginalUrl] = useState<string | null>(null)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const [exhaustedUrl, setExhaustedUrl] = useState<string | null>(null)

  const activeSrc = resolved
    ? useOriginalUrl === resolved.src
      ? resolved.fallbackSrc
      : resolved.src
    : null

  const activeSrcSet =
    resolved && useOriginalUrl !== resolved.src ? resolved.srcSet : undefined

  const isExhausted = !resolved || exhaustedUrl === resolved.fallbackSrc
  const isLoaded = Boolean(activeSrc) && loadedSrc === activeSrc

  const handleError = () => {
    if (!resolved) return

    if (useOriginalUrl !== resolved.src && resolved.fallbackSrc !== resolved.src) {
      setUseOriginalUrl(resolved.src)
      return
    }

    setExhaustedUrl(resolved.fallbackSrc)
  }

  if (isExhausted || !activeSrc) {
    return (
      <div
        className={cn(
          'nocturne-atmosphere relative flex h-full w-full flex-col justify-between bg-nocturne-surface p-4 sm:p-5',
          className,
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <KagoraLogo size="sm" showWordmark={false} className="opacity-75" />
          <span className="text-[11px] font-medium tabular-nums text-moonstone-subtle">
            {year ?? 'Archive'}
          </span>
        </div>

        <div className="mt-auto">
          <p className="text-[10px] font-medium tracking-[0.12em] text-moonstone-subtle uppercase">
            Artwork Unavailable
          </p>
          <p className="mt-1.5 line-clamp-3 font-display text-xl leading-snug text-moonstone sm:text-2xl">
            {title}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-nocturne-surface', className)}>
      {!isLoaded ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-nocturne-elevated"
        />
      ) : null}

      <img
        src={activeSrc}
        srcSet={activeSrcSet}
        sizes={activeSrcSet ? sizes : undefined}
        alt={alt}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        onLoad={() => setLoadedSrc(activeSrc)}
        onError={handleError}
        className={cn(
          'h-full w-full object-cover transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          isLoaded ? 'opacity-100' : 'opacity-0',
          imageClassName,
        )}
      />
    </div>
  )
}
