import { useAuth } from '../context/useAuth.ts'

// CHANGED: new protected page. It is intentionally simple and only displays
// the profile returned by /auth/user.
const Account = () => {
  const { authUser, logout } = useAuth()

  // ProtectedRoute guarantees a user here, but this keeps TypeScript honest.
  if (!authUser) {
    return null
  }

  const fullName = `${authUser.first_name} ${authUser.last_name}`.trim()

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <section className="rounded-2xl border border-base-300 bg-base-100 p-7 shadow-xl">
        <h1 className="text-2xl font-bold tracking-tight">My account</h1>
        <p className="mt-2 text-sm text-base-content/60">
          You are signed in to your library account.
        </p>

        <dl className="mt-7 space-y-4 text-sm">
          <div>
            <dt className="text-base-content/60">Name</dt>
            <dd className="font-semibold">{fullName || 'Not set'}</dd>
          </div>
          <div>
            <dt className="text-base-content/60">Username</dt>
            <dd className="font-semibold">{authUser.username ?? 'Not set'}</dd>
          </div>
          <div>
            <dt className="text-base-content/60">Email</dt>
            <dd className="font-semibold">{authUser.email}</dd>
          </div>
          <div>
            <dt className="text-base-content/60">Role</dt>
            <dd className="font-semibold capitalize">{authUser.role}</dd>
          </div>
        </dl>

        <button type="button" onClick={logout} className="btn btn-neutral mt-8">
          Sign out
        </button>
      </section>
    </main>
  )
}

export default Account
