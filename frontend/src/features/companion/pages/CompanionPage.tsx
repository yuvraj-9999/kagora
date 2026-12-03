import { HiOutlineChatBubbleBottomCenterText } from 'react-icons/hi2'
import { EditorialRouteFrame } from '@/components/cinematic/EditorialRouteFrame'

export function CompanionPage() {
  return (
    <EditorialRouteFrame
      index="IV."
      eyebrow="AI Companion"
      title="Dialogue on Cinema"
      description="Ask for films by mood, visual texture, era, or thematic echo—guided by a companion grounded in your personal lists and community notes."
      note="Streaming POST Server-Sent Events (/api/v1/ai) and persistent conversation history (/api/v1/conversations) will be connected in the AI companion milestone."
      icon={
        <HiOutlineChatBubbleBottomCenterText
          className="h-5 w-5"
          aria-hidden="true"
        />
      }
    />
  )
}
