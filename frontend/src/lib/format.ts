export function formatRuntime(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) {
    return 'Runtime unavailable'
  }

  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours === 0) {
    return `${remainingMinutes}m`
  }

  if (remainingMinutes === 0) {
    return `${hours}h`
  }

  return `${hours}h ${remainingMinutes}m`
}

export function formatRating(rating: number | null | undefined): string {
  if (typeof rating !== 'number' || Number.isNaN(rating)) {
    return '--'
  }

  return rating.toFixed(1)
}

export function formatReleaseYear(releaseDate: string | null | undefined): string {
  if (!releaseDate) {
    return 'TBA'
  }

  const year = new Date(releaseDate).getFullYear()
  return Number.isNaN(year) ? 'TBA' : String(year)
}
