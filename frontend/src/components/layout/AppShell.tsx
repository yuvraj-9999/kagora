import { Outlet, ScrollRestoration } from 'react-router'
import { Navbar } from './Navbar'
import { Footer } from './Footer'

export function AppShell() {
  return (
    <div className="flex min-h-dvh flex-col bg-nocturne text-moonstone">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-[4px] focus:bg-verdant focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-moonstone"
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <Footer />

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
