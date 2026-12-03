import { useState } from 'react'
import { HiOutlineUser } from 'react-icons/hi2'
import { cn } from '@/lib/cn'

const TMDB_ORIGINAL_PREFIX = 'https://image.tmdb.org/t/p/original/'

interface PersonPortraitImageProps {
  url: string | null | undefined
  name: string
  size?: 'card' | 'hero'
  sizes?: string
  loading?: 'eager' | 'lazy'
  fetchPriority?: 'high' | 'low' | 'auto'
  className?: string
  imageClassName?: string
}

function resolveProfileArtwork(
  url: string | null | undefined,
  size: 'card' | 'hero',
): { src: string; srcSet?: string; fallbackSrc: string } | null {
  if (!url) return null
  if (!url.startsWith(TMDB_ORIGINAL_PREFIX)) {
    return { src: url, fallbackSrc: url }
  }

  const assetPath = url.slice(TMDB_ORIGINAL_PREFIX.length)
  if (size === 'hero') {
    return {
      src: `https://image.tmdb.org/t/p/h632/${assetPath}`,
      srcSet: `https://image.tmdb.org/t/p/w342/${assetPath} 342w, https://image.tmdb.org/t/p/h632/${assetPath} 632w, ${url} 1000w`,
      fallbackSrc: url,
    }
  }

  return {
    src: `https://image.tmdb.org/t/p/w342/${assetPath}`,
    srcSet: `https://image.tmdb.org/t/p/w185/${assetPath} 185w, https://image.tmdb.org/t/p/w342/${assetPath} 342w, https://image.tmdb.org/t/p/h632/${assetPath} 632w`,
    fallbackSrc: url,
  }
}

export function PersonPortraitImage({
  url,
  name,
  size = 'card',
  sizes,
  loading = 'lazy',
  fetchPriority = 'auto',
  className,
  imageClassName,
}: PersonPortraitImageProps) {
  const resolved = resolveProfileArtwork(url, size)

  const [useFallbackFor, setUseFallbackFor] = useState<string | null>(null)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const [exhaustedFor, setExhaustedFor] = useState<string | null>(null)

  const activeSrc = resolved
    ? useFallbackFor === resolved.src
      ? resolved.fallbackSrc
      : resolved.src
    : null

  const activeSrcSet =
    resolved && useFallbackFor !== resolved.src ? resolved.srcSet : undefined

  const isExhausted = !resolved || exhaustedFor === resolved.fallbackSrc
  const isLoaded = Boolean(activeSrc) && loadedSrc === activeSrc

  const handleError = () => {
    if (!resolved) return
    if (useFallbackFor !== resolved.src && resolved.fallbackSrc !== resolved.src) {
      setUseFallbackFor(resolved.src)
      return
    }
    setExhaustedFor(resolved.fallbackSrc)
  }

  if (isExhausted || !activeSrc) {
    const initials = name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('')

    return (
      <div
        className={cn(
          'nocturne-atmosphere flex h-full w-full flex-col items-center justify-center gap-2 bg-nocturne-surface p-4 text-center',
          className,
        )}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-hairline-strong bg-nocturne-elevated/70 text-moonstone-muted">
          {initials ? (
            <span className="font-display text-lg text-moonstone-secondary">
              {initials}
            </span>
          ) : (
            <HiOutlineUser className="h-5 w-5" aria-hidden="true" />
          )}
        </div>
        <span className="text-[10px] font-medium tracking-[0.12em] text-moonstone-subtle uppercase">
          Portrait Unavailable
        </span>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'relative h-full w-full overflow-hidden bg-nocturne-surface',
        className,
      )}
    >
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
        alt={name}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        onLoad={() => setLoadedSrc(activeSrc)}
        onError={handleError}
        className={cn(
          'h-full w-full object-cover object-top transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          isLoaded ? 'opacity-100' : 'opacity-0',
          imageClassName,
        )}
      />
    </div>
  )
}
