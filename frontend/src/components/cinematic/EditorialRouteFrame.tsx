import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { SectionRule } from '@/components/ui/SectionRule'
import { LinkButton } from '@/components/ui/Button'

interface EditorialRouteFrameProps {
  index: string
  eyebrow: string
  title: string
  description: string
  note: string
  actionLabel?: string
  actionTo?: string
  icon?: ReactNode
}

export function EditorialRouteFrame({
  index,
  eyebrow,
  title,
  description,
  note,
  actionLabel = 'Return to Discover',
  actionTo = '/',
  icon,
}: EditorialRouteFrameProps) {
  return (
    <section className="nocturne-atmosphere relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl"
        >
          <SectionRule index={index} label={eyebrow} />

          <div className="mt-10 flex items-center gap-4">
            {icon ? (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-hairline-verdant bg-nocturne-surface text-verdant-soft">
                {icon}
              </div>
            ) : null}
            <h1 className="font-display text-4xl leading-[1.06] text-moonstone sm:text-5xl lg:text-6xl">
              {title}
            </h1>
          </div>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-moonstone-secondary sm:text-lg">
            {description}
          </p>

          <div className="mt-10 border-l-2 border-verdant-muted bg-nocturne-surface/80 px-6 py-5">
            <p className="text-[11px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
              Milestone Foundation
            </p>
            <p className="mt-2 text-sm leading-relaxed text-moonstone-muted">{note}</p>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <LinkButton to={actionTo} variant="secondary" size="md">
              {actionLabel}
            </LinkButton>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
