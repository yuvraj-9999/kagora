import { HiOutlineKey } from 'react-icons/hi2'
import { EditorialRouteFrame } from '@/components/cinematic/EditorialRouteFrame'

export function LoginPage() {
  return (
    <EditorialRouteFrame
      index="V."
      eyebrow="Member Access"
      title="Enter Kagora"
      description="Sign in to restore your personal watchlist, favorites, community reviews, and ongoing companion conversations."
      note="Cookie-backed refresh sessions and in-memory access token authentication (/api/v1/auth/login) will be connected in the authentication milestone."
      actionLabel="Need an account? Register"
      actionTo="/register"
      icon={<HiOutlineKey className="h-5 w-5" aria-hidden="true" />}
    />
  )
}
