import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../context/useAuth.ts'

// CHANGED: new route guard. It waits while the saved token is checked, then
// sends logged-out users to /login and remembers the page they wanted.
// The redirect runs in an effect (after render). That way, if logout has
// already navigated away and unmounted this guard, it cannot redirect too.
const ProtectedRoute = () => {
  const { authUser, isLoading, authError, refreshUser } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const shouldRedirect = !isLoading && !authUser && !authError

  useEffect(() => {
    if (!shouldRedirect) {
      return
    }

    // The location state lets Login send the user back after signing in.
    void navigate('/login', {
      replace: true,
      state: { from: `${location.pathname}${location.search}` },
    })
  }, [shouldRedirect, navigate, location.pathname, location.search])

  if (isLoading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <span className="loading loading-spinner loading-lg" aria-label="Checking your session" />
      </div>
    )
  }

  // A valid token may be saved even when the backend is unreachable. Do not
  // pretend the user is logged out; keep them here and let them retry.
  if (!authUser && authError) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
        <section className="w-full max-w-md rounded-2xl border border-base-300 bg-base-100 p-7 text-center shadow-xl">
          <h1 className="text-xl font-bold">We could not check your session</h1>
          <p role="alert" className="mt-3 text-sm text-error">
            {authError}
          </p>
          <button
            type="button"
            onClick={() => void refreshUser()}
            className="btn btn-neutral mt-6 w-full"
          >
            Try again
          </button>
        </section>
      </main>
    )
  }

  // While the redirect effect runs, render nothing instead of the protected
  // content.
  if (!authUser) {
    return null
  }

  return <Outlet />
}

export default ProtectedRoute
