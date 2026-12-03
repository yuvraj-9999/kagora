import { HiOutlineKey } from 'react-icons/hi2'
import { EditorialRouteFrame } from '@/components/cinematic/EditorialRouteFrame'

export function RegisterPage() {
  return (
    <EditorialRouteFrame
      index="VI."
      eyebrow="Membership"
      title="Request a Seat"
      description="Create a Kagora account to curate your personal cinema archive, record notes on films, and converse with the companion."
      note="Account creation and email verification flows (/api/v1/auth/register and /verify-email) will be connected in the authentication milestone."
      actionLabel="Already a member? Sign in"
      actionTo="/login"
      icon={<HiOutlineKey className="h-5 w-5" aria-hidden="true" />}
    />
  )
}
