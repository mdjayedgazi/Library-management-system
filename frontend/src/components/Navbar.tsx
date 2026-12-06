import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { getInitials } from '../servies/profileImage.ts'
import type { NavbarProps, NavbarUser } from '../types/type.ts'

// A single avatar circle: the uploaded photo, or initials when there is none.
// A fixed square size plus object-cover keeps wide or tall images from being
// cropped awkwardly.
const Avatar = ({ user }: { user: NavbarUser | null }) => {
  const name = user?.name || user?.email || ''
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  // A missing or deleted file falls back to initials instead of a broken image.
  const showImage = Boolean(user?.image) && failedSrc !== user?.image

  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white/10 text-xs font-semibold text-white"
    >
      {showImage ? (
        <img
          src={user?.image ?? undefined}
          alt=""
          onError={() => setFailedSrc(user?.image ?? null)}
          className="size-full object-cover"
        />
      ) : (
        getInitials(name, user?.email)
      )}
    </span>
  )
}

const menuItemClass =
  'block w-full rounded-lg px-3 py-2 text-left text-[13px] font-medium text-zinc-300 transition-colors hover:bg-white/5 hover:text-white focus-visible:bg-white/5 focus-visible:text-white focus-visible:outline-none'

type UserMenuProps = {
  user: NavbarUser | null
  align: 'right' | 'stretch'
  onLogout: () => void
  /** Called when the surrounding mobile panel should close too. */
  onNavigate?: () => void
}

// One clickable avatar + name button that opens "My Account" and "Sign out".
const UserMenu = ({ user, align, onLogout, onNavigate }: UserMenuProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuId = useId()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const itemRefs = useRef<(HTMLElement | null)[]>([])
  const { pathname } = useLocation()

  const displayName = user?.name || user?.email || 'Account'

  const closeMenu = (returnFocus = false) => {
    setIsMenuOpen(false)

    if (returnFocus) {
      triggerRef.current?.focus()
    }
  }

  // Close on any route change, for example after following "My Account".
  useEffect(() => {
    setIsMenuOpen(false)
  }, [pathname])

  // Outside click and Escape. Listeners only exist while the menu is open.
  useEffect(() => {
    if (!isMenuOpen) {
      return
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target

      if (target instanceof Node && !containerRef.current?.contains(target)) {
        setIsMenuOpen(false)
      }
    }

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMenu(true)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMenuOpen])

  // Move focus into the menu when it opens, so keyboard users land on the
  // first item instead of being stranded on the trigger.
  useEffect(() => {
    if (isMenuOpen) {
      itemRefs.current[0]?.focus()
    }
  }, [isMenuOpen])

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setIsMenuOpen(true)
    }
  }

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { key } = event

    // Tabbing out of a menu closes it, per the ARIA authoring practices.
    if (key === 'Tab') {
      setIsMenuOpen(false)
      return
    }

    if (key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'Home' && key !== 'End') {
      return
    }

    const items = itemRefs.current.filter((item): item is HTMLElement => item !== null)

    if (items.length === 0) {
      return
    }

    event.preventDefault()

    const currentIndex = items.indexOf(document.activeElement as HTMLElement)

    let nextIndex: number

    if (key === 'Home') {
      nextIndex = 0
    } else if (key === 'End') {
      nextIndex = items.length - 1
    } else if (key === 'ArrowDown') {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length
    } else {
      nextIndex = currentIndex <= 0 ? items.length - 1 : currentIndex - 1
    }

    items[nextIndex]?.focus()
  }

  const handleLogout = () => {
    closeMenu()
    onNavigate?.()
    onLogout()
  }

  return (
    <div ref={containerRef} className={align === 'stretch' ? 'relative w-full' : 'relative'}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
        aria-controls={menuId}
        onClick={() => setIsMenuOpen((previous) => !previous)}
        onKeyDown={handleTriggerKeyDown}
        className={`flex min-w-0 items-center gap-2.5 rounded-full border border-white/10 py-1.5 pr-3.5 pl-1.5 text-[13px] font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40 ${
          align === 'stretch' ? 'w-full' : ''
        }`}
      >
        <Avatar user={user} />
        <span className="truncate">{displayName}</span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className={`size-3.5 shrink-0 text-zinc-500 transition-transform duration-200 ${
            isMenuOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {isMenuOpen && (
        <div
          id={menuId}
          role="menu"
          aria-label="Account menu"
          onKeyDown={handleMenuKeyDown}
          className={`absolute z-50 mt-2 min-w-48 rounded-xl border border-white/10 bg-[#0d0d10] p-1.5 shadow-2xl shadow-black/60 ${
            align === 'right' ? 'right-0' : 'left-0 w-full'
          }`}
        >
          <Link
            to="/account"
            role="menuitem"
            ref={(element) => {
              itemRefs.current[0] = element
            }}
            onClick={() => {
              closeMenu()
              onNavigate?.()
            }}
            className={menuItemClass}
          >
            My Account
          </Link>

          <button
            type="button"
            role="menuitem"
            ref={(element) => {
              itemRefs.current[1] = element
            }}
            onClick={handleLogout}
            className={menuItemClass}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export default function Navbar({ isAuthenticated, user, onLogout }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false)
  const { pathname } = useLocation()

  // CHANGED: the signup route is /signup, so the public auth pages are
  // /login and /signup (previously this checked a non-existent /register).
  const isAuthPage = pathname === '/login' || pathname === '/signup'

  const activeLink = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-4 py-2 text-[13px] font-medium transition-colors ${
      isActive ? 'bg-white/8 text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
    }`

  const handleMobileLogout = () => {
    setIsOpen(false)
    void onLogout()
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-[#09090b]/90 backdrop-blur-xl">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8 lg:h-19 lg:px-10"
      >
        {/* Brand */}
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl border border-white/10 bg-white/6 text-white">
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

          <span className="text-[17px] font-semibold tracking-tight text-white">
            Library<span className="text-zinc-500">.</span>
          </span>
        </div>

        {/* Desktop Navigation */}
        <ul className="hidden items-center gap-1 md:flex">
          <li>
            <NavLink to="/" end className={activeLink}>
              Home
            </NavLink>
          </li>

          <li>
            <NavLink to="/books" className={activeLink}>
              Books
            </NavLink>
          </li>

          <li>
            <NavLink to="/categories" className={activeLink}>
              Categories
            </NavLink>
          </li>

          <li>
            <NavLink to="/about" className={activeLink}>
              About
            </NavLink>
          </li>
        </ul>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {!isAuthPage &&
            (isAuthenticated ? (
              // CHANGED: one control replaces the old "My Account" link,
              // avatar and separate "Sign out" button.
              <UserMenu user={user} align="right" onLogout={onLogout} />
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-4 py-2 text-[13px] font-medium text-zinc-300 transition-colors hover:text-white"
                >
                  Sign in
                </Link>

                <Link
                  to="/signup"
                  className="rounded-lg bg-white px-4 py-2.5 text-[13px] font-semibold text-zinc-950 transition-colors hover:bg-zinc-200"
                >
                  Get started
                </Link>
              </>
            ))}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          aria-label={isOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          onClick={() => setIsOpen((previous) => !previous)}
          className="flex size-10 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:bg-white/6 hover:text-white md:hidden"
        >
          {isOpen ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="size-5"
              aria-hidden="true"
            >
              <path d="m18 6-12 12M6 6l12 12" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="size-5"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </nav>

      {/* Mobile Navigation */}
      <div
        id="mobile-navigation"
        hidden={!isOpen}
        className="border-t border-white/8 bg-[#09090b] md:hidden"
      >
        <div className="mx-auto max-w-7xl space-y-2 px-5 py-5 sm:px-8">
          <ul className="space-y-1">
            <li>
              <NavLink
                to="/"
                end
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-4 py-3 text-sm font-medium ${
                    isActive
                      ? 'bg-white/8 text-white'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                Home
              </NavLink>
            </li>

            <li>
              <NavLink
                to="/books"
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-4 py-3 text-sm font-medium ${
                    isActive
                      ? 'bg-white/8 text-white'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                Books
              </NavLink>
            </li>

            <li>
              <NavLink
                to="/categories"
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-4 py-3 text-sm font-medium ${
                    isActive
                      ? 'bg-white/8 text-white'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                Categories
              </NavLink>
            </li>

            <li>
              <NavLink
                to="/about"
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-4 py-3 text-sm font-medium ${
                    isActive
                      ? 'bg-white/8 text-white'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                About
              </NavLink>
            </li>
          </ul>

          {/* Mobile Actions */}
          {!isAuthPage && (
            <div className="space-y-4 border-t border-white/8 pt-4">
              {isAuthenticated ? (
                // CHANGED: same single button pattern as the desktop navbar.
                // The key resets the dropdown whenever the panel is toggled, so
                // a reopened panel never starts with a stale open menu.
                <UserMenu
                  key={isOpen ? 'mobile-open' : 'mobile-closed'}
                  user={user}
                  align="stretch"
                  onLogout={handleMobileLogout}
                  onNavigate={() => setIsOpen(false)}
                />
              ) : (
                <div className="flex gap-3">
                  <Link
                    to="/login"
                    onClick={() => setIsOpen(false)}
                    className="flex-1 rounded-lg border border-white/10 py-3 text-center text-sm font-medium text-zinc-300 hover:bg-white/5"
                  >
                    Sign in
                  </Link>

                  <Link
                    to="/signup"
                    onClick={() => setIsOpen(false)}
                    className="flex-1 rounded-lg bg-white py-3 text-center text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
                  >
                    Get started
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
