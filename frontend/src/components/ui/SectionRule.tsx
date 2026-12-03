import { cn } from '@/lib/cn'

interface SectionRuleProps {
  index?: string
  label: string
  className?: string
}

export function SectionRule({ index, label, className }: SectionRuleProps) {
  return (
    <div className={cn('flex items-center gap-4', className)}>
      <div className="flex items-center gap-2.5 shrink-0">
        {index ? (
          <span className="font-display text-base text-verdant-soft">{index}</span>
        ) : null}
        <span className="text-[11px] font-medium tracking-[0.14em] text-moonstone-muted uppercase">
          {label}
        </span>
      </div>
      <div className="h-px flex-1 bg-hairline" aria-hidden="true" />
    </div>
  )
}
