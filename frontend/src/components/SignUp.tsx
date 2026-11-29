import { useState, type FormEvent, type ChangeEvent } from 'react'
import { Link } from 'react-router';
import { baseUel } from '../servies/BaseUel.tsx'

import type {
  SignUpValues,
  RegisterRequest,
  RegisterResponse,
  ValidationError,
} from '../types/type'

// Initial form values
const INITIAL_VALUES: SignUpValues = {
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  confirm_password: '',
}

// Extract readable errors from FastAPI
const getErrorMessage = async (response: Response): Promise<string> => {
  const data: unknown = await response.json().catch(() => null)

  if (typeof data !== 'object' || data === null || !('detail' in data)) {
    return 'Something went wrong. Please try again.'
  }

  const detail = data.detail

  if (typeof detail === 'string') {
    return detail
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item: unknown) => {
        if (typeof item !== 'object' || item === null) {
          return 'Invalid input'
        }

        const issue = item as ValidationError
        const message = issue.msg || 'Invalid input'

        const location = issue.loc?.filter((part) => part !== 'body').join('.')

        return location ? `${location}: ${message}` : message
      })
      .join('\n')
  }

  return 'Registration failed. Please try again.'
}

const SignUp = () => {
  const [values, setValues] = useState<SignUpValues>(INITIAL_VALUES)

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [registeredUser, setRegisteredUser] = useState<RegisterResponse | null>(null)

  // Handle input changes
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target

    setValues((previous) => ({
      ...previous,
      [name]: value,
    }))

    setError(null)
    setRegisteredUser(null)
  }

  // Handle form submission
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setError(null)
    setRegisteredUser(null)

    // Validate password confirmation
    if (values.password !== values.confirm_password) {
      setError('Passwords do not match.')
      return
    }

    try {
      setLoading(true)

      // Create the registration payload
      const payload: RegisterRequest = {
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        email: values.email.trim(),
        password: values.password,
      }

      // Send POST request to FastAPI
      const response = await fetch(`${baseUel}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      })

      // Handle backend errors
      if (!response.ok) {
        throw new Error(await getErrorMessage(response))
      }

      // Receive registered user information
      const data: RegisterResponse = await response.json()

      setRegisteredUser(data)

      // Clear form after successful registration
      setValues(INITIAL_VALUES)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to register. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-base-200/40 px-4 py-10">
      <section className="w-full max-w-lg rounded-2xl border border-base-300 bg-base-100 p-6 shadow-xl sm:p-9">
        {/* Heading */}
        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold tracking-tight">Create an Account</h1>

          <p className="mt-2 text-sm text-base-content/60">
            Register to access the Library Management System.
          </p>
        </div>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* First Name */}
            <div className="space-y-2">
              <label htmlFor="first_name" className="text-sm font-semibold">
                First Name
              </label>

              <input
                id="first_name"
                name="first_name"
                type="text"
                placeholder="Enter first name"
                autoComplete="given-name"
                required
                value={values.first_name}
                onChange={handleChange}
                disabled={loading}
                className="input input-bordered w-full"
              />
            </div>

            {/* Last Name */}
            <div className="space-y-2">
              <label htmlFor="last_name" className="text-sm font-semibold">
                Last Name
              </label>

              <input
                id="last_name"
                name="last_name"
                type="text"
                placeholder="Enter last name"
                autoComplete="family-name"
                required
                value={values.last_name}
                onChange={handleChange}
                disabled={loading}
                className="input input-bordered w-full"
              />
            </div>

            {/* Email */}
            <div className="space-y-2 sm:col-span-2">
              <label htmlFor="email" className="text-sm font-semibold">
                Email Address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                placeholder="Enter your email address"
                autoComplete="email"
                required
                value={values.email}
                onChange={handleChange}
                disabled={loading}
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
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create password"
                  autoComplete="new-password"
                  required
                  value={values.password}
                  onChange={handleChange}
                  disabled={loading}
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

            {/* Confirm Password */}
            <div className="space-y-2">
              <label htmlFor="confirm_password" className="text-sm font-semibold">
                Confirm Password
              </label>

              <div className="relative">
                <input
                  id="confirm_password"
                  name="confirm_password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm password"
                  autoComplete="new-password"
                  required
                  value={values.confirm_password}
                  onChange={handleChange}
                  disabled={loading}
                  className="input input-bordered w-full pr-16"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((previous) => !previous)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-3 text-xs font-medium text-base-content/60 hover:text-base-content"
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <p role="alert" className="whitespace-pre-line text-sm text-error">
              {error}
            </p>
          )}

          {/* Successful Registration */}
          {registeredUser && (
            <div role="status" className="space-y-1 rounded-lg border border-base-300 p-3 text-sm">
              <p className="font-semibold">Account created successfully!</p>

              <p className="text-base-content/70">
                Welcome, {registeredUser.first_name} {registeredUser.last_name}.
              </p>

              <p className="text-base-content/70">Username: {registeredUser.username}</p>

              <p className="text-base-content/70">Role: {registeredUser.role}</p>
            </div>
          )}

          {/* Submit Button */}
          <button type="submit" disabled={loading} className="btn btn-neutral mt-2 w-full">
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        {/* Login Navigation */}
        <div className="mt-7 border-t border-base-300 pt-6 text-center">
          <p className="text-sm text-base-content/60">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-base-content underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default SignUp
