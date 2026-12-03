import { useId, useState } from 'react'
import { SectionRule } from '@/components/ui/SectionRule'

interface PersonBiographySectionProps {
  name: string
  biography: string | null
}

const BIO_COLLAPSE_THRESHOLD = 650

export function PersonBiographySection({
  name,
  biography,
}: PersonBiographySectionProps) {
  const [expanded, setExpanded] = useState(false)
  const contentId = useId()

  const trimmed = biography?.trim() ?? ''
  const paragraphs = trimmed
    ? trimmed
        .split(/\r?\n\s*\r?\n|\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : []

  const isLong = trimmed.length > BIO_COLLAPSE_THRESHOLD || paragraphs.length > 3
  const visibleParagraphs =
    isLong && !expanded ? paragraphs.slice(0, 2) : paragraphs

  return (
    <section
      aria-labelledby="person-biography-heading"
      className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-12"
    >
      <SectionRule index="I." label="Biography" />

      <div className="mt-8 max-w-3xl">
        <h2
          id="person-biography-heading"
          className="font-display text-3xl text-moonstone sm:text-4xl"
        >
          Life &amp; Craft
        </h2>

        {paragraphs.length > 0 ? (
          <>
            <div id={contentId} className="mt-5 space-y-4">
              {visibleParagraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-base leading-[1.8] text-moonstone-secondary"
                >
                  {paragraph}
                </p>
              ))}
            </div>

            {isLong ? (
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={contentId}
                onClick={() => setExpanded((prev) => !prev)}
                className="mt-5 cursor-pointer text-xs font-medium tracking-[0.06em] text-verdant-soft uppercase underline decoration-hairline-verdant underline-offset-4 transition-colors hover:text-moonstone"
              >
                {expanded ? 'Show less' : 'Read full biography'}
              </button>
            ) : null}
          </>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-moonstone-muted">
            No biography is currently recorded in the archive for {name}.
          </p>
        )}
      </div>
    </section>
  )
}
