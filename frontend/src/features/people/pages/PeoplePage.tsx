import { HiOutlineUsers } from 'react-icons/hi2'
import { EditorialRouteFrame } from '@/components/cinematic/EditorialRouteFrame'

export function PeoplePage() {
  return (
    <EditorialRouteFrame
      index="II."
      eyebrow="Cast & Crew"
      title="Voices Behind the Frame"
      description="Trace directors, screenwriters, cinematographers, and performers across their filmographies and collaborations."
      note="People search, biography views, and movie credit timelines (/api/v1/people) will be integrated in the discovery milestone."
      icon={<HiOutlineUsers className="h-5 w-5" aria-hidden="true" />}
    />
  )
}
