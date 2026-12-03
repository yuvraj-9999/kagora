const TMDB_ORIGINAL_PREFIX = 'https://image.tmdb.org/t/p/original/'

export type ArtworkKind = 'poster' | 'backdrop'
export type ArtworkSize = 'thumb' | 'card' | 'still' | 'hero'

const SIZE_MAP: Record<ArtworkKind, Record<ArtworkSize, { primary: string; srcSet: [string, number][] }>> = {
  poster: {
    thumb: {
      primary: 'w342',
      srcSet: [['w342', 342]],
    },
    card: {
      primary: 'w500',
      srcSet: [
        ['w342', 342],
        ['w500', 500],
        ['w780', 780],
      ],
    },
    still: {
      primary: 'w500',
      srcSet: [
        ['w342', 342],
        ['w500', 500],
        ['w780', 780],
      ],
    },
    hero: {
      primary: 'w780',
      srcSet: [
        ['w500', 500],
        ['w780', 780],
      ],
    },
  },
  backdrop: {
    thumb: {
      primary: 'w300',
      srcSet: [
        ['w300', 300],
        ['w780', 780],
      ],
    },
    card: {
      primary: 'w780',
      srcSet: [
        ['w780', 780],
        ['w1280', 1280],
      ],
    },
    still: {
      primary: 'w780',
      srcSet: [
        ['w780', 780],
        ['w1280', 1280],
      ],
    },
    hero: {
      primary: 'w1280',
      srcSet: [
        ['w780', 780],
        ['w1280', 1280],
        ['original', 1920],
      ],
    },
  },
}

export interface ResolvedArtwork {
  src: string
  srcSet?: string
  fallbackSrc: string
}

/**
 * Derives display-appropriate TMDb image sizes from the backend's `/t/p/original/`
 * URL while preserving the untouched backend URL as a fallback.
 */
export function resolveTmdbArtwork(
  url: string | null | undefined,
  kind: ArtworkKind,
  size: ArtworkSize,
): ResolvedArtwork | null {
  if (!url) {
    return null
  }

  if (!url.startsWith(TMDB_ORIGINAL_PREFIX)) {
    return {
      src: url,
      fallbackSrc: url,
    }
  }

  const assetPath = url.slice(TMDB_ORIGINAL_PREFIX.length)
  const config = SIZE_MAP[kind][size]

  return {
    src: `https://image.tmdb.org/t/p/${config.primary}/${assetPath}`,
    srcSet: config.srcSet
      .map(([segment, width]) => `https://image.tmdb.org/t/p/${segment}/${assetPath} ${width}w`)
      .join(', '),
    fallbackSrc: url,
  }
}
