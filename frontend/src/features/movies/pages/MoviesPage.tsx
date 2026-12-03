import { HiOutlineFilm } from 'react-icons/hi2'
import { EditorialRouteFrame } from '@/components/cinematic/EditorialRouteFrame'

export function MoviesPage() {
  return (
    <EditorialRouteFrame
      index="I."
      eyebrow="Movie Discovery"
      title="The Screening Room"
      description="Browse trending releases, popular cinema, and curated recommendations shaped around atmosphere, craft, and critical context."
      note="The movie discovery API endpoints (/api/v1/movies/trending, /popular, /search, and /:id) will be connected in the upcoming discovery milestone."
      icon={<HiOutlineFilm className="h-5 w-5" aria-hidden="true" />}
    />
  )
}
