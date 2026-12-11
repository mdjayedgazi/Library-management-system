import { Link } from 'react-router'
import { useAuth } from '../context/useAuth.ts'

export default function Footer() {
  const { authUser, isLoading } = useAuth()
  const showCatalog = !isLoading && authUser !== null

  return (
    <footer className="library-chrome border-t border-paper/10 bg-ink font-reading text-paper/75">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        {/* Main footer */}
        <div className="grid grid-cols-1 gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-16 lg:py-20">
          {/* Brand section */}
          <div className="max-w-sm">
            <Link to="/" className="group inline-flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl border border-paper/10 bg-paper/6 text-brass group-hover:bg-paper/10">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="size-5"
                  aria-hidden="true"
                >
                  <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
                  <path d="M4 5.5v16M8 7h8M8 11h7" />
                </svg>
              </span>

              <span className="text-lg font-display font-semibold tracking-tight text-paper">
                Library<span className="text-brass">.</span>
              </span>
            </Link>

            <p className="mt-5 text-sm leading-7 text-paper/65">
              A quiet place for curious minds. Discover books, explore new ideas, and find your next
              favorite read.
            </p>

            {showCatalog && (
              <Link
                to="/books"
                className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-paper/85 hover:text-paper focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brass"
              >
                Explore our collection
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
                  aria-hidden="true"
                >
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </Link>
            )}
          </div>

          {/* Explore */}
          <nav aria-label="Explore">
            <h2 className="mb-5 text-xs font-semibold tracking-[0.16em] text-paper uppercase">
              Explore
            </h2>

            <ul className="space-y-4 text-sm">
              {showCatalog && (
                <>
                  <li>
                    <Link to="/books" className="transition-colors hover:text-paper">
                      All Books
                    </Link>
                  </li>
                  <li>
                    <Link to="/categories" className="transition-colors hover:text-paper">
                      Categories
                    </Link>
                  </li>
                </>
              )}
              <li>
                <Link to="/about" className="transition-colors hover:text-paper">
                  About Us
                </Link>
              </li>
            </ul>
          </nav>

          {/* Resources */}
          <nav aria-label="Resources">
            <h2 className="mb-5 text-xs font-semibold tracking-[0.16em] text-paper uppercase">
              Resources
            </h2>

            <ul className="space-y-4 text-sm">
              <li>
                <Link to="/contact" className="transition-colors hover:text-paper">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/help" className="transition-colors hover:text-paper">
                  Help Center
                </Link>
              </li>
              <li>
                <Link to="/faq" className="transition-colors hover:text-paper">
                  FAQs
                </Link>
              </li>
            </ul>
          </nav>

          {/* Account */}
          {!isLoading && !authUser && (
            <nav aria-label="Account">
              <h2 className="mb-5 text-xs font-semibold tracking-[0.16em] text-paper uppercase">
                Account
              </h2>

              <ul className="space-y-4 text-sm">
                <li>
                  <Link to="/login" className="transition-colors hover:text-paper">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/signup" className="transition-colors hover:text-paper">
                    Create Account
                  </Link>
                </li>
              </ul>
            </nav>
          )}
        </div>

        {/* Bottom footer */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-paper/[0.08] py-7 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-paper/65">
            © {new Date().getFullYear()} Library. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
