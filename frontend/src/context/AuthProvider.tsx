import {
  useCallback,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { baseUel } from '../servies/BaseUel.tsx'
import { AuthContext, ACCESS_TOKEN_KEY, type User } from './AuthContext.ts'

// A small runtime guard so malformed server data never becomes an "any" value.
const isUser = (value: unknown): value is User => {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const candidate = value as Partial<User>

  return typeof candidate.id === 'number' && typeof candidate.email === 'string'
}

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.'

const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [authUser, setAuthUser] = useState<User | null>(null)
  // Added: starts as true so protected pages wait for the refresh check.
  const [isLoading, setIsLoading] = useState(true)
  // Added: a refresh can fail while the token is still valid, so we keep a
  // readable message and let the user retry instead of loading forever.
  const [authError, setAuthError] = useState<string | null>(null)

  // Read /auth/user with the saved token. A 401 means the token is invalid,
  // so it is removed. Other failures are thrown to the caller, which keeps
  // the token and shows a retry message.
  const loadUser = useCallback(async (signal?: AbortSignal): Promise<User | null> => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY)

    if (!token) {
      setAuthUser(null)
      return null
    }

    const response = await fetch(`${baseUel}/auth/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal,
    })

    if (response.status === 401) {
      // The saved token is invalid or expired, so it is safe to delete it.
      localStorage.removeItem(ACCESS_TOKEN_KEY)
      setAuthUser(null)
      return null
    }

    if (!response.ok) {
      throw new Error(`Your session could not be checked (HTTP ${response.status}).`)
    }

    const data: unknown = await response.json().catch(() => null)

    if (!isUser(data)) {
      throw new Error('The server returned an unexpected profile.')
    }

    setAuthUser(data)
    return data
  }, [])

  // Public loader used on page refresh and by the "Try again" button.
  // It always clears the loading flag, except when the caller aborted it.
  const refreshUser = useCallback(
    async (signal?: AbortSignal): Promise<User | null> => {
      setIsLoading(true)
      setAuthError(null)

      try {
        return await loadUser(signal)
      } catch (error) {
        if (signal?.aborted) {
          return null
        }

        setAuthError(
          `We could not load your account. ${getErrorMessage(error)} ` +
            'Your saved login was kept, so you can try again.',
        )

        return null
      } finally {
        // Do not touch state after cleanup/unmount.
        if (!signal?.aborted) {
          setIsLoading(false)
        }
      }
    },
    [loadUser],
  )

  // On the first render, restore the user from the saved token.
  useEffect(() => {
    const controller = new AbortController()

    void refreshUser(controller.signal)

    // Cleanup cancels the request if the provider unmounts.
    return () => controller.abort()
  }, [refreshUser])

  // Clear both the saved token and the in-memory user.
  const logout = useCallback(() => {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    setAuthUser(null)
    setAuthError(null)
    setIsLoading(false)
  }, [])

  // CHANGED: wrap the raw setter so a successful login also removes any stale
  // "could not load your account" message from an earlier failed refresh.
  const updateAuthUser: Dispatch<SetStateAction<User | null>> = useCallback((value) => {
    setAuthUser(value)
    setAuthError(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{ authUser, setAuthUser: updateAuthUser, isLoading, authError, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
