import { Link } from 'react-router'
import { KagoraLogo } from '@/components/cinematic/KagoraLogo'

export function Footer() {
  return (
    <footer className="border-t border-hairline bg-nocturne">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
          <div className="max-w-sm">
            <KagoraLogo size="sm" showWordmark />
            <p className="mt-4 text-sm leading-relaxed text-moonstone-muted">
              Nocturne — cinema after dark. A quiet screening archive built around
              atmosphere, authentic film imagery, and thoughtful discovery.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 sm:gap-12">
            <div>
              <h2 className="font-sans text-[11px] font-medium tracking-[0.14em] text-moonstone-subtle uppercase">
                Explore
              </h2>
              <ul className="mt-3.5 space-y-2 text-sm text-moonstone-secondary">
                <li>
                  <Link to="/" className="transition-colors hover:text-verdant-soft">
                    Discover
                  </Link>
                </li>
                <li>
                  <Link to="/movies" className="transition-colors hover:text-verdant-soft">
                    Movies
                  </Link>
                </li>
                <li>
                  <Link to="/people" className="transition-colors hover:text-verdant-soft">
                    People
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-[11px] font-medium tracking-[0.14em] text-moonstone-subtle uppercase">
                Archive
              </h2>
              <ul className="mt-3.5 space-y-2 text-sm text-moonstone-secondary">
                <li>
                  <Link to="/collections" className="transition-colors hover:text-verdant-soft">
                    Collections
                  </Link>
                </li>
                <li>
                  <Link to="/companion" className="transition-colors hover:text-verdant-soft">
                    AI Companion
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-[11px] font-medium tracking-[0.14em] text-moonstone-subtle uppercase">
                Account
              </h2>
              <ul className="mt-3.5 space-y-2 text-sm text-moonstone-secondary">
                <li>
                  <Link to="/login" className="transition-colors hover:text-verdant-soft">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="transition-colors hover:text-verdant-soft">
                    Create account
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-hairline pt-6 text-xs text-moonstone-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>Kagora — Film Discovery &amp; Conversational Companion</p>
          <p>Nocturne Edition</p>
        </div>
      </div>
    </footer>
  )
}
