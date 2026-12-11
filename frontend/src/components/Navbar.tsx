import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useAuth } from '../context/useAuth.ts'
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
      className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-paper/15 bg-paper/10 text-xs font-semibold text-paper"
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
  'block w-full rounded-lg px-3 py-2 text-left text-[13px] font-medium text-paper/85 hover:bg-paper/5 hover:text-paper focus-visible:bg-paper/5 focus-visible:text-paper'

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
        className={`flex min-w-0 items-center gap-2.5 rounded-full border border-paper/10 py-1.5 pr-3.5 pl-1.5 text-[13px] font-medium text-paper hover:border-paper/20 hover:bg-paper/5 hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass/40 ${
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
          className={`size-3.5 shrink-0 text-paper/65 motion-safe:transition-transform duration-200 ${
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
          className={`absolute z-50 mt-2 min-w-48 rounded-xl border border-paper/10 bg-forest p-1.5 shadow-2xl shadow-black/60 ${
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

export default function Navbar({ user, onLogout }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false)
  const { authUser, isLoading } = useAuth()
  const isAuthenticated = !isLoading && authUser !== null
  const links = [
    { to: '/', label: 'Home' },
    ...(isAuthenticated
      ? [
          { to: '/books', label: 'Books' },
          { to: '/categories', label: 'Categories' },
        ]
      : []),
    { to: '/about', label: 'About' },
  ]

  const activeLink = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-4 py-2 text-[13px] font-medium ${
      isActive ? 'bg-paper/8 text-paper' : 'text-paper/75 hover:bg-paper/5 hover:text-paper'
    }`

  const handleMobileLogout = () => {
    setIsOpen(false)
    void onLogout()
  }

  return (
    <header className="library-chrome font-reading sticky top-0 z-50 border-b border-paper/8 bg-ink/95 backdrop-blur-xl">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8 lg:h-19 lg:px-10"
      >
        {/* Brand */}
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl border border-paper/10 bg-paper/6 text-brass">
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

          <span className="text-[17px] font-display font-semibold tracking-tight text-paper">
            Library<span className="text-brass">.</span>
          </span>
        </div>

        {/* Desktop Navigation */}
        <ul className="hidden items-center gap-1 md:flex">
          {links.map(({ to, label }) => (
            <li key={to}>
              <NavLink to={to} end={to === '/'} className={activeLink}>
                {label}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {!isLoading &&
            (isAuthenticated ? (
              // CHANGED: one control replaces the old "My Account" link,
              // avatar and separate "Sign out" button.
              <UserMenu user={user} align="right" onLogout={onLogout} />
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-4 py-2 text-[13px] font-medium text-paper/85 hover:text-paper"
                >
                  Sign in
                </Link>

                <Link
                  to="/signup"
                  className="rounded-lg bg-brass px-4 py-2.5 text-[13px] font-semibold text-ink hover:bg-paper"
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
          className="flex size-10 items-center justify-center rounded-lg border border-paper/10 text-paper/85 hover:bg-paper/6 hover:text-paper md:hidden"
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
        className="border-t border-paper/8 bg-ink md:hidden"
      >
        <div className="mx-auto max-w-7xl space-y-2 px-5 py-5 sm:px-8">
          <ul className="space-y-1">
            {links.map(({ to, label }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/'}
                  onClick={() => setIsOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-lg px-4 py-3 text-sm font-medium ${
                      isActive
                        ? 'bg-paper/8 text-paper'
                        : 'text-paper/75 hover:bg-paper/5 hover:text-paper'
                    }`
                  }
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Mobile Actions */}
          {!isLoading && (
            <div className="space-y-4 border-t border-paper/8 pt-4">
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
                    className="flex-1 rounded-lg border border-paper/10 py-3 text-center text-sm font-medium text-paper/85 hover:bg-paper/5"
                  >
                    Sign in
                  </Link>

                  <Link
                    to="/signup"
                    onClick={() => setIsOpen(false)}
                    className="flex-1 rounded-lg bg-brass py-3 text-center text-sm font-semibold text-ink hover:bg-paper"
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
