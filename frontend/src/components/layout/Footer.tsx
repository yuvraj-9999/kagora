import { useState } from 'react'
import { Link } from 'react-router'
import { KagoraLogo } from '@/components/cinematic/KagoraLogo'
import { logoutSession } from '@/features/auth/services/session'
import { useAuthStore } from '@/features/auth/store/auth.store'

export function Footer() {
  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  const [isSigningOut, setIsSigningOut] = useState(false)

  const isAuthenticated = status === 'authenticated' && Boolean(user)

  const handleSignOut = async () => {
    if (isSigningOut) return
    setIsSigningOut(true)
    try {
      await logoutSession()
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <footer className="border-t border-hairline bg-nocturne">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
          <div className="max-w-sm">
            <KagoraLogo size="sm" showWordmark />
            <p className="mt-2 font-sans text-[11px] font-medium tracking-[0.16em] text-verdant-soft uppercase">
              WHERE SHADOWS MEET
            </p>
            <p className="mt-3.5 text-sm leading-relaxed text-moonstone-muted">
              A place to discover films, explore the people behind them, and build your own
              cinema archive.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-12">
            <div>
              <h2 className="font-sans text-[11px] font-medium tracking-[0.14em] text-moonstone-subtle uppercase">
                Discover
              </h2>
              <ul className="mt-3 space-y-1 text-sm text-moonstone-secondary">
                <li>
                  <Link
                    to="/"
                    className="inline-flex min-h-[36px] items-center transition-colors hover:text-verdant-soft"
                  >
                    Discover
                  </Link>
                </li>
                <li>
                  <Link
                    to="/movies"
                    className="inline-flex min-h-[36px] items-center transition-colors hover:text-verdant-soft"
                  >
                    Movies
                  </Link>
                </li>
                <li>
                  <Link
                    to="/people"
                    className="inline-flex min-h-[36px] items-center transition-colors hover:text-verdant-soft"
                  >
                    People
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-[11px] font-medium tracking-[0.14em] text-moonstone-subtle uppercase">
                Your Cinema
              </h2>
              <ul className="mt-3 space-y-1 text-sm text-moonstone-secondary">
                <li>
                  <Link
                    to="/collections"
                    className="inline-flex min-h-[36px] items-center transition-colors hover:text-verdant-soft"
                  >
                    Collections
                  </Link>
                </li>
                <li>
                  <Link
                    to="/companion"
                    className="inline-flex min-h-[36px] items-center transition-colors hover:text-verdant-soft"
                  >
                    AI Companion
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-[11px] font-medium tracking-[0.14em] text-moonstone-subtle uppercase">
                Account
              </h2>
              {isAuthenticated && user ? (
                <ul className="mt-3 space-y-1 text-sm text-moonstone-secondary">
                  <li>
                    <span className="inline-flex min-h-[36px] max-w-[180px] items-center truncate text-moonstone-muted">
                      {user.name}
                    </span>
                  </li>
                  <li>
                    <button
                      type="button"
                      disabled={isSigningOut}
                      onClick={() => {
                        void handleSignOut()
                      }}
                      className="inline-flex min-h-[36px] cursor-pointer items-center text-left transition-colors hover:text-verdant-soft disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSigningOut ? 'Signing out...' : 'Sign out'}
                    </button>
                  </li>
                </ul>
              ) : (
                <ul className="mt-3 space-y-1 text-sm text-moonstone-secondary">
                  <li>
                    <Link
                      to="/login"
                      className="inline-flex min-h-[36px] items-center transition-colors hover:text-verdant-soft"
                    >
                      Sign in
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/register"
                      className="inline-flex min-h-[36px] items-center transition-colors hover:text-verdant-soft"
                    >
                      Create account
                    </Link>
                  </li>
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-hairline pt-6">
          <div className="flex flex-col gap-2 text-xs text-moonstone-subtle sm:flex-row sm:items-center sm:justify-between">
            <p>&copy; 2026 Kagora. All rights reserved.</p>
            <p className="tracking-[0.12em] text-moonstone-muted uppercase">
              WHERE SHADOWS MEET
            </p>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-moonstone-muted">
            Crafted by{' '}
            <a
              href="https://goslings.online/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Yuvraj Sabale portfolio (opens in a new tab)"
              className="text-moonstone-secondary underline decoration-hairline-strong underline-offset-4 transition-colors hover:text-verdant-soft hover:decoration-verdant-soft"
            >
              Yuvraj Sabale
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
