import { Link } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { HiOutlineArrowRight } from 'react-icons/hi2'
import { KagoraLogo } from '@/components/cinematic/KagoraLogo'
import { LinkButton } from '@/components/ui/Button'
import type { MovieSummary } from '@/features/movies/types/movie.types'

interface CompanionInvitationProps {
  featuredMovie?: MovieSummary
}

const cinemaEase = [0.22, 1, 0.36, 1] as const

export function CompanionInvitation({ featuredMovie }: CompanionInvitationProps) {
  const prefersReducedMotion = Boolean(useReducedMotion())

  const promptSuggestions = [
    featuredMovie
      ? `Films that echo the mood and nocturnal cadence of ${featuredMovie.title}`
      : 'Quiet nocturnal neo-noir films with measured pacing and strong atmosphere',
    'Explore directors and cinematographers who share a restrained visual style',
    'Find something thoughtful between emotional drama and slow-burn mystery',
  ]

  return (
    <section className="nocturne-companion-chamber relative overflow-hidden">
      {/* Subtle tonal bridge from Nocturne section above */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-nocturne to-transparent"
      />

      {/* Restrained architectural threshold watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -left-16 opacity-[0.04]"
      >
        <KagoraLogo size="lg" showWordmark={false} className="scale-[6]" />
      </div>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.6, ease: cinemaEase }}
        className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28"
      >
        <div className="grid gap-14 lg:grid-cols-12 lg:items-center lg:gap-16">
          <div className="lg:col-span-6">
            <div className="flex items-center gap-3.5">
              <KagoraLogo size="sm" showWordmark={false} />
              <span className="h-px w-5 bg-verdant-muted" aria-hidden="true" />
              <span className="text-[11px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
                Kagora Film Companion
              </span>
            </div>

            <h2 className="mt-6 font-display text-4xl leading-[1.06] text-moonstone sm:text-5xl">
              Ask by emotion, atmosphere, or half-remembered frame.
            </h2>

            <p className="mt-5 max-w-xl text-sm leading-[1.8] text-moonstone-secondary sm:text-base">
              The Kagora Companion is designed as an intimate conversational space for
              discovering films through mood, themes, filmmaking craft, and visual
              echoes. Interactive chat will open in the upcoming Companion milestone.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <LinkButton to="/companion" variant="primary" size="md">
                <span>View Companion Preview</span>
                <HiOutlineArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton to="/people" variant="ghost" size="md">
                Explore Cast &amp; Crew
              </LinkButton>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium tracking-[0.14em] text-moonstone-subtle uppercase">
                Example Conversational Prompts
              </p>
              <span className="text-[11px] text-copper/80">Preview</span>
            </div>

            <div className="mt-5 divide-y divide-hairline border-y border-hairline">
              {promptSuggestions.map((prompt, idx) => (
                <Link
                  key={prompt}
                  to={`/companion?prompt=${encodeURIComponent(prompt)}`}
                  className="group relative flex items-center justify-between gap-5 border-l-2 border-transparent py-5 pl-4 transition-all duration-200 hover:border-verdant-soft hover:bg-nocturne-surface/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verdant-soft sm:py-6 sm:pl-5"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="text-xs font-medium tabular-nums text-copper/80 transition-colors group-hover:text-verdant-soft">
                      0{idx + 1}
                    </span>
                    <span className="font-display text-xl leading-snug text-moonstone-secondary transition-colors group-hover:text-moonstone sm:text-2xl">
                      {prompt}
                    </span>
                  </div>

                  <HiOutlineArrowRight
                    className="h-4 w-4 shrink-0 text-moonstone-subtle transition-transform duration-200 group-hover:translate-x-1 group-hover:text-verdant-soft"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  )
}
