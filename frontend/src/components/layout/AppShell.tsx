import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { cn } from '@/lib/cn'

export function AppShell() {
  const location = useLocation()
  const isCompanionRoute = location.pathname === '/companion'

  return (
    <div
      className={cn(
        'flex flex-col bg-nocturne text-moonstone',
        isCompanionRoute ? 'h-dvh overflow-hidden' : 'min-h-dvh',
      )}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-[4px] focus:bg-verdant focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-moonstone"
      >
        Skip to main content
      </a>

      <Navbar />

      <main
        id="main-content"
        className={cn(
          'flex-1',
          isCompanionRoute && 'flex min-h-0 flex-col overflow-hidden',
        )}
      >
        <Outlet />
      </main>

      {!isCompanionRoute ? <Footer /> : null}

      <ScrollRestoration
        getKey={(location) =>
          location.key === 'default'
            ? `initial:${location.pathname}${location.search}`
            : location.key
        }
      />
    </div>
  )
}
