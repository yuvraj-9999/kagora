import { useState, type FormEvent } from 'react'
import {
  HiOutlineAdjustmentsHorizontal,
  HiOutlineFire,
  HiOutlineMagnifyingGlass,
  HiOutlineSparkles,
  HiOutlineXMark,
} from 'react-icons/hi2'
import type { CatalogueFeed } from '@/features/movies/types/movie.types'
import { cn } from '@/lib/cn'

interface CatalogueToolbarProps {
  searchInput: string
  activeQuery: string
  feed: CatalogueFeed
  totalResults?: number
  isFetching: boolean
  onSearchInputChange: (value: string) => void
  onSearchSubmit: (value: string) => void
  onClearSearch: () => void
  onFeedChange: (feed: CatalogueFeed) => void
  onResetAll: () => void
}

const FEED_OPTIONS: { value: CatalogueFeed; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'trending', label: 'Trending Today' },
]

export function CatalogueToolbar({
  searchInput,
  activeQuery,
  feed,
  totalResults,
  isFetching,
  onSearchInputChange,
  onSearchSubmit,
  onClearSearch,
  onFeedChange,
  onResetAll,
}: CatalogueToolbarProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const trimmedActiveQuery = activeQuery.trim()
  const isSearchMode = trimmedActiveQuery.length > 0
  const hasNonDefaultState = isSearchMode || feed !== 'popular'

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSearchSubmit(searchInput)
  }

  const formattedResults =
    typeof totalResults === 'number' && totalResults >= 0
      ? totalResults.toLocaleString()
      : null

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form
          role="search"
          aria-label="Search movies"
          onSubmit={handleSubmit}
          className="relative flex-1 sm:max-w-md"
        >
          <label htmlFor="catalogue-search-input" className="sr-only">
            Search movies by title
          </label>
          <HiOutlineMagnifyingGlass
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-moonstone-subtle"
            aria-hidden="true"
          />
          <input
            id="catalogue-search-input"
            type="search"
            value={searchInput}
            onChange={(event) => onSearchInputChange(event.target.value)}
            placeholder="Search films by title..."
            className="min-h-[44px] w-full rounded-[4px] border border-hairline-strong bg-nocturne-surface/90 py-2.5 pr-10 pl-10 text-sm text-moonstone placeholder:text-moonstone-subtle transition-colors duration-200 focus:border-verdant-soft focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search"
              className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] text-moonstone-muted transition-colors hover:bg-nocturne-elevated hover:text-moonstone"
            >
              <HiOutlineXMark className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </form>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <button
            type="button"
            aria-expanded={mobileFiltersOpen}
            aria-controls="catalogue-mobile-feed-panel"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[4px] border border-hairline-strong bg-nocturne-surface px-3.5 text-xs font-medium text-moonstone-secondary transition-colors hover:border-verdant-soft/45 hover:text-moonstone sm:hidden"
          >
            <HiOutlineAdjustmentsHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Catalogue Feed</span>
          </button>

          <div
            role="group"
            aria-label="Catalogue feed"
            className="hidden items-center rounded-[4px] border border-hairline-strong bg-nocturne-surface/85 p-1 sm:inline-flex"
          >
            {FEED_OPTIONS.map((option) => {
              const selected = !isSearchMode && feed === option.value
              const Icon = option.value === 'trending' ? HiOutlineFire : HiOutlineSparkles
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onFeedChange(option.value)}
                  className={cn(
                    'inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[3px] px-3.5 text-xs font-medium transition-colors duration-200',
                    selected
                      ? 'bg-verdant text-moonstone'
                      : 'text-moonstone-muted hover:text-moonstone',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{option.label}</span>
                </button>
              )
            })}
          </div>

          {hasNonDefaultState ? (
            <button
              type="button"
              onClick={onResetAll}
              className="cursor-pointer text-xs font-medium text-moonstone-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-verdant-soft"
            >
              Reset
            </button>
          ) : null}
        </div>
      </div>

      {mobileFiltersOpen ? (
        <div
          id="catalogue-mobile-feed-panel"
          className="rounded-[4px] border border-hairline bg-nocturne-surface/85 p-3 sm:hidden"
        >
          <p className="text-[11px] font-medium tracking-[0.12em] text-moonstone-subtle uppercase">
            Browse Feed
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {FEED_OPTIONS.map((option) => {
              const selected = !isSearchMode && feed === option.value
              const Icon = option.value === 'trending' ? HiOutlineFire : HiOutlineSparkles
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    onFeedChange(option.value)
                    setMobileFiltersOpen(false)
                  }}
                  className={cn(
                    'inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border px-3 text-xs font-medium transition-colors',
                    selected
                      ? 'border-verdant-muted bg-verdant text-moonstone'
                      : 'border-hairline-strong bg-nocturne text-moonstone-secondary hover:text-moonstone',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{option.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3 text-xs text-moonstone-muted">
        <div className="flex flex-wrap items-center gap-2">
          {isSearchMode ? (
            <span className="inline-flex items-center gap-2 rounded-[4px] border border-hairline-verdant bg-verdant-deep/45 px-2.5 py-1 text-moonstone-secondary">
              <span>
                Search: <strong className="font-medium text-moonstone">{trimmedActiveQuery}</strong>
              </span>
              <button
                type="button"
                onClick={onClearSearch}
                aria-label="Clear active search filter"
                className="cursor-pointer text-moonstone-muted hover:text-moonstone"
              >
                <HiOutlineXMark className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          ) : (
            <span>
              Curated feed:{' '}
              <strong className="font-medium text-moonstone-secondary">
                {feed === 'trending' ? 'Trending Today' : 'Popular'}
              </strong>
            </span>
          )}

          {formattedResults !== null ? (
            <span className="text-moonstone-subtle tabular-nums">
              &middot; {formattedResults} titles
            </span>
          ) : null}
        </div>

        <span
          aria-live="polite"
          className={cn(
            'text-[11px] tracking-[0.06em] uppercase transition-opacity duration-200',
            isFetching ? 'text-verdant-soft opacity-100' : 'opacity-0',
          )}
        >
          Updating...
        </span>
      </div>
    </div>
  )
}
