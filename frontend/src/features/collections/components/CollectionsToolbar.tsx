import { HiOutlineMagnifyingGlass, HiOutlineXMark } from 'react-icons/hi2'
import type { CollectionSort } from '@/features/collections/types/collection.types'
import { cn } from '@/lib/cn'

interface CollectionsToolbarProps {
  searchValue: string
  sortValue: CollectionSort
  isRefreshing: boolean
  onSearchChange: (value: string) => void
  onClearSearch: () => void
  onSortChange: (sort: CollectionSort) => void
}

export function CollectionsToolbar({
  searchValue,
  sortValue,
  isRefreshing,
  onSearchChange,
  onClearSearch,
  onSortChange,
}: CollectionsToolbarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-hairline pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-xs">
        <label htmlFor="collections-search-input" className="sr-only">
          Search your archive by title
        </label>
        <HiOutlineMagnifyingGlass
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-moonstone-subtle"
          aria-hidden="true"
        />
        <input
          id="collections-search-input"
          type="search"
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search your archive..."
          className="min-h-[40px] w-full rounded-[4px] border border-hairline bg-nocturne-surface/65 py-2 pr-9 pl-9 text-sm text-moonstone placeholder:text-moonstone-subtle transition-colors duration-200 focus:border-verdant-soft focus:bg-nocturne-surface focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {searchValue ? (
          <button
            type="button"
            onClick={onClearSearch}
            aria-label="Clear archive search"
            className="absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] text-moonstone-muted transition-colors hover:bg-nocturne-elevated hover:text-moonstone"
          >
            <HiOutlineXMark className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
        <span
          aria-live="polite"
          className={cn(
            'text-[11px] tracking-[0.08em] uppercase transition-opacity duration-200',
            isRefreshing ? 'text-verdant-soft opacity-100' : 'hidden sm:inline opacity-0',
          )}
        >
          Syncing archive...
        </span>

        <div className="flex items-center gap-2.5">
          <label
            htmlFor="collections-sort-select"
            className="text-[11px] font-medium tracking-[0.12em] text-moonstone-subtle uppercase"
          >
            Order
          </label>
          <select
            id="collections-sort-select"
            value={sortValue}
            onChange={(event) => onSortChange(event.target.value as CollectionSort)}
            className="min-h-[40px] cursor-pointer rounded-[4px] border border-hairline bg-nocturne-surface/65 px-3 text-xs font-medium text-moonstone-secondary transition-colors focus:border-verdant-soft focus:bg-nocturne-surface focus:outline-none"
          >
            <option value="recent">Recently saved</option>
            <option value="title">Title A–Z</option>
            <option value="rating">Highest rated</option>
            <option value="release-desc">Release date (newest)</option>
            <option value="release-asc">Release date (oldest)</option>
          </select>
        </div>
      </div>
    </div>
  )
}
