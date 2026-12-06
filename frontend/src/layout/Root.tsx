import { useEffect, useRef } from 'react'
import { Outlet, useNavigate } from 'react-router'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { useAuth } from '../context/useAuth.ts'
import { resolveProfileImageUrl } from '../servies/profileImage.ts'
import type { NavbarUser } from '../types/type.ts'

const Root = () => {
  // CHANGED: the layout now reads auth state instead of hard-coding "logged out".
  const { authUser, authError, refreshUser, logout } = useAuth()
  const navigate = useNavigate()
  // Tracks whether the user was signed in on the previous render. Any logout
  // (navbar or the account page) is a true -> false change, and we send the
  // user home for it.
  const wasAuthenticated = useRef(authUser !== null)

  const user: NavbarUser | null = authUser
    ? {
        name: `${authUser.first_name} ${authUser.last_name}`.trim() || authUser.username,
        email: authUser.email,
        // The navbar reads shared auth state, so a new upload shows up here
        // immediately without a page reload.
        image: resolveProfileImageUrl(authUser.profile_image),
      }
    : null

  const handleLogout = () => {
    logout()
  }

  useEffect(() => {
    const signedOut = wasAuthenticated.current && authUser === null
    wasAuthenticated.current = authUser !== null

    if (!signedOut) {
      return
    }

    // Root is the parent route, so its effect runs after ProtectedRoute's own
    // effect. Sending the user home here means the guard cannot leave them on
    // /login when they chose to sign out.
    void navigate('/')
  }, [authUser, navigate])

  return (
    <div className="flex min-h-dvh flex-col bg-[#09090b]">
      <Navbar isAuthenticated={authUser !== null} user={user} onLogout={handleLogout} />

      {/* CHANGED: show refresh failures on any page and offer a retry. */}
      {authError && (
        <div role="alert" className="border-b border-error/30 bg-error/10 px-4 py-2 text-sm">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <span className="text-error">{authError}</span>
            <button
              type="button"
              onClick={() => void refreshUser()}
              className="btn btn-neutral btn-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}

export default Root
