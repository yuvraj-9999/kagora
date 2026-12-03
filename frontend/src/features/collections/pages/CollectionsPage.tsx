import { HiOutlineBookmark } from 'react-icons/hi2'
import { EditorialRouteFrame } from '@/components/cinematic/EditorialRouteFrame'

export function CollectionsPage() {
  return (
    <EditorialRouteFrame
      index="III."
      eyebrow="Personal Archive"
      title="Favorites & Watchlist"
      description="A private ledger for films that stayed with you and those reserved for a quiet evening."
      note="Authenticated collections (/api/v1/favorites and /api/v1/watchlists) will be enabled once session authentication is wired."
      actionLabel="Sign in to access archive"
      actionTo="/login"
      icon={<HiOutlineBookmark className="h-5 w-5" aria-hidden="true" />}
    />
  )
}
