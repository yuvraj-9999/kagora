import type { KeyboardEvent } from 'react'
import { HiOutlineMagnifyingGlass, HiOutlineXMark } from 'react-icons/hi2'
import type {
  CollectionSort,
  CollectionTab,
} from '@/features/collections/types/collection.types'
import { cn } from '@/lib/cn'

interface CollectionsTabOption {
  value: CollectionTab
  label: string
  count: number | null
}

interface CollectionsToolbarProps {
  activeTab: CollectionTab
  tabs: CollectionsTabOption[]
  searchValue: string
  sortValue: CollectionSort
  showFilterControls: boolean
  isRefreshing: boolean
  onTabChange: (tab: CollectionTab) => void
  onSearchChange: (value: string) => void
  onClearSearch: () => void
  onSortChange: (sort: CollectionSort) => void
}

export function CollectionsToolbar({
  activeTab,
  tabs,
  searchValue,
  sortValue,
  showFilterControls,
  isRefreshing,
  onTabChange,
  onSearchChange,
  onClearSearch,
  onSortChange,
}: CollectionsToolbarProps) {
  const supportsRecentOrder =
    activeTab === 'favorites' || activeTab === 'watchlist'

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = tabs.length - 1

    if (nextIndex === null) return
    event.preventDefault()
    const targetTab = tabs[nextIndex]
    if (!targetTab) return
    onTabChange(targetTab.value)
    document.getElementById(`collections-tab-${targetTab.value}`)?.focus()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 border-b border-hairline pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Personal collections"
          className="inline-flex w-full flex-wrap items-center gap-1.5 rounded-[4px] border border-hairline-strong bg-nocturne-surface/85 p-1 sm:w-auto"
        >
          {tabs.map((tab, index) => {
            const selected = activeTab === tab.value
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                id={`collections-tab-${tab.value}`}
                aria-selected={selected}
                aria-controls="collections-archive-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => onTabChange(tab.value)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={cn(
                  'inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[3px] px-3.5 text-xs font-medium transition-colors duration-200 sm:flex-initial',
                  selected
                    ? 'bg-verdant text-moonstone'
                    : 'text-moonstone-muted hover:text-moonstone',
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'text-[11px] tabular-nums',
                    selected ? 'text-moonstone/85' : 'text-moonstone-subtle',
                  )}
                >
                  {tab.count === null ? '—' : tab.count.toLocaleString()}
                </span>
              </button>
            )
          })}
        </div>

        <span
          aria-live="polite"
          className={cn(
            'text-[11px] tracking-[0.08em] uppercase transition-opacity duration-200',
            isRefreshing ? 'text-verdant-soft opacity-100' : 'opacity-0',
          )}
        >
          Syncing archive...
        </span>
      </div>

      {showFilterControls ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <label htmlFor="collections-search-input" className="sr-only">
              Filter saved films by title
            </label>
            <HiOutlineMagnifyingGlass
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-moonstone-subtle"
              aria-hidden="true"
            />
            <input
              id="collections-search-input"
              type="search"
              value={searchValue}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Filter saved films by title..."
              className="min-h-[42px] w-full rounded-[4px] border border-hairline-strong bg-nocturne-surface/90 py-2 pr-10 pl-10 text-sm text-moonstone placeholder:text-moonstone-subtle transition-colors duration-200 focus:border-verdant-soft focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {searchValue ? (
              <button
                type="button"
                onClick={onClearSearch}
                aria-label="Clear archive filter"
                className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] text-moonstone-muted transition-colors hover:bg-nocturne-elevated hover:text-moonstone"
              >
                <HiOutlineXMark className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <label
              htmlFor="collections-sort-select"
              className="text-xs font-medium text-moonstone-muted"
            >
              Order
            </label>
            <select
              id="collections-sort-select"
              value={sortValue}
              onChange={(event) => onSortChange(event.target.value as CollectionSort)}
              className="min-h-[42px] cursor-pointer rounded-[4px] border border-hairline-strong bg-nocturne-surface px-3 text-xs font-medium text-moonstone-secondary transition-colors focus:border-verdant-soft focus:outline-none"
            >
              {supportsRecentOrder ? (
                <option value="recent">Recently saved</option>
              ) : null}
              <option value="title">Title A–Z</option>
              <option value="rating">Highest rated</option>
              <option value="release-desc">Release date (newest)</option>
              <option value="release-asc">Release date (oldest)</option>
            </select>
          </div>
        </div>
      ) : null}
    </div>
  )
}
