import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi2'
import { cn } from '@/lib/cn'

interface CataloguePaginationProps {
  page: number
  totalPages: number
  isFetching: boolean
  onPageChange: (nextPage: number) => void
}

function buildPageWindow(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1)
  }

  const pages: (number | 'ellipsis')[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)

  if (start > 2) {
    pages.push('ellipsis')
  }

  for (let p = start; p <= end; p += 1) {
    pages.push(p)
  }

  if (end < total - 1) {
    pages.push('ellipsis')
  }

  pages.push(total)
  return pages
}

export function CataloguePagination({
  page,
  totalPages,
  isFetching,
  onPageChange,
}: CataloguePaginationProps) {
  if (totalPages <= 1) {
    return null
  }

  const pageWindow = buildPageWindow(page, totalPages)

  return (
    <nav
      aria-label="Catalogue pagination"
      className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-hairline pt-7 sm:flex-row"
    >
      <p className="text-xs text-moonstone-muted tabular-nums">
        Page <strong className="font-medium text-moonstone-secondary">{page}</strong> of{' '}
        <strong className="font-medium text-moonstone-secondary">
          {totalPages.toLocaleString()}
        </strong>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1 || isFetching}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-[4px] border border-hairline-strong bg-nocturne-surface px-3 text-xs font-medium text-moonstone-secondary transition-colors hover:border-verdant-soft/50 hover:text-moonstone disabled:cursor-not-allowed disabled:opacity-45"
        >
          <HiOutlineChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>

        {pageWindow.map((item, idx) =>
          item === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="px-2 text-xs text-moonstone-subtle"
            >
              &hellip;
            </span>
          ) : (
            <button
              key={item}
              type="button"
              disabled={isFetching && item !== page}
              aria-current={item === page ? 'page' : undefined}
              onClick={() => onPageChange(item)}
              className={cn(
                'inline-flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center rounded-[4px] border px-2.5 text-xs font-medium tabular-nums transition-colors',
                item === page
                  ? 'border-verdant-muted bg-verdant text-moonstone'
                  : 'border-hairline bg-nocturne-surface/75 text-moonstone-muted hover:border-hairline-strong hover:text-moonstone',
              )}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={page >= totalPages || isFetching}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-[4px] border border-hairline-strong bg-nocturne-surface px-3 text-xs font-medium text-moonstone-secondary transition-colors hover:border-verdant-soft/50 hover:text-moonstone disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span>Next</span>
          <HiOutlineChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}
