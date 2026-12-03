import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'

interface AuthShellProps {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: AuthShellProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section className="nocturne-atmosphere relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-24">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
          }
          className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-16"
        >
          <div className="min-w-0 lg:col-span-5">
            <p className="text-[11px] font-medium tracking-[0.16em] text-verdant-soft uppercase">
              {eyebrow}
            </p>

            <h1 className="mt-4 font-display text-4xl leading-[1.08] text-moonstone sm:text-5xl">
              {title}
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-moonstone-secondary sm:text-base">
              {description}
            </p>
          </div>

          <div className="min-w-0 lg:col-span-7 lg:pl-4">
            <div className="mx-auto w-full max-w-lg rounded-[4px] border border-hairline-strong bg-nocturne-surface/85 p-6 backdrop-blur-sm sm:p-8 lg:mr-0 lg:ml-auto">
              {children}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
