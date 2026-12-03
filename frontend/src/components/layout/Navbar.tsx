import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import {
  HiOutlineArrowRightOnRectangle,
  HiOutlineBars3,
  HiOutlineXMark,
} from 'react-icons/hi2'
import { KagoraLogo } from '@/components/cinematic/KagoraLogo'
import { logoutSession } from '@/features/auth/services/session'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { cn } from '@/lib/cn'

const primaryNavLinks = [
  { to: '/', label: 'Discover', end: true },
  { to: '/movies', label: 'Movies', end: false },
  { to: '/people', label: 'People', end: false },
  { to: '/collections', label: 'Collections', end: false },
  { to: '/companion', label: 'Companion', end: false },
] as const

export function Navbar() {
  const location = useLocation()
  const [openForPath, setOpenForPath] = useState<string | null>(null)
  const [isScrolled, setIsScrolled] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)

  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)

  const handleSignOut = async () => {
    if (isSigningOut) return
    setIsSigningOut(true)
    try {
      await logoutSession()
    } finally {
      setIsSigningOut(false)
      setOpenForPath(null)
    }
  }

  const mobileOpen = openForPath === location.pathname
  const isDiscoverRoute = location.pathname === '/'
  const isOverlayTop = isDiscoverRoute && !isScrolled && !mobileOpen

  useEffect(() => {
    const updateScroll = () => {
      setIsScrolled(window.scrollY > 28)
    }

    updateScroll()
    window.addEventListener('scroll', updateScroll, { passive: true })
    return () => window.removeEventListener('scroll', updateScroll)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenForPath(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileOpen])

  return (
    <header
      className={cn(
        'z-40 transition-[background-color,border-color,backdrop-filter] duration-300',
        isDiscoverRoute ? 'fixed inset-x-0 top-0' : 'sticky top-0',
        isOverlayTop
          ? 'border-b border-transparent bg-gradient-to-b from-nocturne/80 via-nocturne/40 to-transparent'
          : 'border-b border-hairline bg-nocturne/90 backdrop-blur-md',
      )}
    >
      <div className="mx-auto flex h-[var(--kagora-header-height)] max-w-7xl items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
        <Link
          to="/"
          aria-label="Kagora home"
          className="inline-flex items-center py-1.5 transition-opacity duration-200 hover:opacity-85"
        >
          <KagoraLogo size="sm" showWordmark />
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-7 lg:flex">
          {primaryNavLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative py-2 text-[13px] font-medium tracking-[0.01em] transition-colors duration-200',
                  isActive
                    ? 'text-moonstone'
                    : isOverlayTop
                      ? 'text-moonstone-secondary/90 hover:text-moonstone'
                      : 'text-moonstone-muted hover:text-moonstone-secondary',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  {isActive ? (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-verdant-soft"
                    />
                  ) : null}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          {status === 'checking' ? (
            <div
              role="status"
              aria-label="Checking session"
              className="h-8 w-[124px] rounded-[4px] border border-hairline/70 bg-nocturne-surface/55"
            />
          ) : status === 'authenticated' && user ? (
            <>
              <span className="max-w-[160px] truncate text-[13px] font-medium text-moonstone-secondary">
                {user.name}
              </span>
              <span className="h-3.5 w-px bg-hairline-strong" aria-hidden="true" />
              <button
                type="button"
                disabled={isSigningOut}
                onClick={() => {
                  void handleSignOut()
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-hairline-strong bg-nocturne-surface/85 px-3.5 py-1.5 text-[13px] font-medium text-moonstone transition-colors duration-200 hover:border-verdant-soft/50 hover:bg-nocturne-elevated disabled:cursor-not-allowed disabled:opacity-50"
              >
                <HiOutlineArrowRightOnRectangle className="h-4 w-4" aria-hidden="true" />
                <span>{isSigningOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={cn(
                  'py-1.5 text-[13px] font-medium transition-colors duration-200 hover:text-moonstone',
                  isOverlayTop ? 'text-moonstone-secondary' : 'text-moonstone-muted',
                )}
              >
                Sign in
              </Link>
              <span className="h-3.5 w-px bg-hairline-strong" aria-hidden="true" />
              <Link
                to="/register"
                className="rounded-[4px] border border-hairline-strong bg-nocturne-surface/85 px-4 py-1.5 text-[13px] font-medium text-moonstone transition-colors duration-200 hover:border-verdant-soft/50 hover:bg-nocturne-elevated"
              >
                Join
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation-drawer"
          onClick={() =>
            setOpenForPath((prev) =>
              prev === location.pathname ? null : location.pathname,
            )
          }
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border border-hairline bg-nocturne/55 text-moonstone transition-colors hover:border-hairline-strong lg:hidden"
        >
          {mobileOpen ? (
            <HiOutlineXMark className="h-5 w-5" aria-hidden="true" />
          ) : (
            <HiOutlineBars3 className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            id="mobile-navigation-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-hairline bg-nocturne-surface lg:hidden"
          >
            <nav
              aria-label="Mobile navigation"
              className="mx-auto flex max-w-7xl flex-col px-5 py-5 sm:px-8"
            >
              <ul className="flex flex-col divide-y divide-hairline">
                {primaryNavLinks.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          'flex min-h-[48px] items-center justify-between py-3 text-sm font-medium transition-colors',
                          isActive
                            ? 'text-verdant-soft'
                            : 'text-moonstone-secondary hover:text-moonstone',
                        )
                      }
                    >
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>

              <div className="mt-5 border-t border-hairline pt-4">
                {status === 'checking' ? (
                  <div
                    role="status"
                    aria-label="Checking session"
                    className="h-[44px] w-full rounded-[4px] border border-hairline/70 bg-nocturne/45"
                  />
                ) : status === 'authenticated' && user ? (
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate text-sm font-medium text-moonstone-secondary">
                      {user.name}
                    </span>
                    <button
                      type="button"
                      disabled={isSigningOut}
                      onClick={() => {
                        void handleSignOut()
                      }}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-hairline-strong px-4 text-sm font-medium text-moonstone transition-colors hover:bg-nocturne-elevated disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <HiOutlineArrowRightOnRectangle className="h-4 w-4" aria-hidden="true" />
                      <span>{isSigningOut ? 'Signing out...' : 'Sign out'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Link
                      to="/login"
                      className="flex min-h-[44px] items-center justify-center rounded-[4px] border border-hairline-strong text-sm font-medium text-moonstone transition-colors hover:bg-nocturne-elevated"
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      className="flex min-h-[44px] items-center justify-center rounded-[4px] border border-verdant-muted bg-verdant text-sm font-medium text-moonstone transition-colors hover:bg-verdant-muted/85"
                    >
                      Join
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  )
}
