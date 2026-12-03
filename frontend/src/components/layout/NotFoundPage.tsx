import { EditorialRouteFrame } from '@/components/cinematic/EditorialRouteFrame'

export function NotFoundPage() {
  return (
    <EditorialRouteFrame
      index="404"
      eyebrow="Reel Missing"
      title="This corridor leads nowhere."
      description="The route you requested does not exist in the Kagora archive. Step back through the threshold to continue exploring."
      note="Verify the address or return to the main discovery view."
      actionLabel="Return to Discover"
      actionTo="/"
    />
  )
}
