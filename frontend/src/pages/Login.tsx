import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import { baseUel } from '../servies/BaseUel.tsx'
import type { LoginResponse, LoginError } from '../types/type.ts'

const Login = () => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    try {
      setLoading(true)

      const formData = new URLSearchParams()
      formData.append('username', username)
      formData.append('password', password)

      const response = await fetch(`${baseUel}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: formData,
      })

      const data = (await response.json().catch(() => null)) as (LoginResponse & LoginError) | null

      if (!response.ok) {
        const detail = data?.detail
        const errorMessage = Array.isArray(detail)
          ? detail
              .map((item) => item.msg)
              .filter(Boolean)
              .join(', ')
          : detail || `Unable to sign in (HTTP ${response.status}). Please try again.`

        setError(errorMessage)
        return
      }

      if (!data?.access_token) {
        setError('Access token was not returned by the server.')
        return
      }

      const userRes = await fetch(`${baseUel}/auth/user`, {
        headers: {
          Authorization: `Bearer ${data.access_token}`,
        },
      })

      if (!userRes.ok) {
        setError('Signed in, but your profile could not be loaded. Please try again.')
        return
      }

      localStorage.setItem('access_token', data.access_token)
      setSuccess('Login successful!')
      setUsername('')
      setPassword('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-base-200/40 px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-base-300 bg-base-100 p-7 shadow-xl sm:p-9">
        {/* Heading */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-xl bg-neutral text-neutral-content">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              className="size-6"
              aria-hidden="true"
            >
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
              <path d="M4 5.5v16M8 7h8M8 11h7" />
            </svg>
          </div>

          <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>

          <p className="mt-2 text-sm text-base-content/60">
            Sign in to access your library account.
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email or username */}
          <div className="space-y-2">
            <label htmlFor="username" className="text-sm font-semibold">
              Email or username
            </label>

            <input
              id="username"
              type="text"
              placeholder="Email or username"
              autoComplete="username"
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="input input-bordered w-full"
            />
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-semibold">
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="input input-bordered w-full pr-16"
              />

              <button
                type="button"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-3 text-xs font-medium text-base-content/60 hover:text-base-content"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          )}

          {/* Success */}
          {success && (
            <p role="status" className="text-sm text-success">
              {success}
            </p>
          )}

          {/* Submit */}
          <button type="submit" disabled={loading} className="btn btn-neutral mt-2 w-full">
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        {/* Registration */}
        <div className="mt-7 border-t border-base-300 pt-6 text-center">
          <p className="text-sm text-base-content/60">
            Don't have an account?{' '}
            <Link
              to="/signup"
              className="font-semibold text-base-content underline-offset-4 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default Login
