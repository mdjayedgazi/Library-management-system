import { createContext, type Dispatch, type SetStateAction } from 'react'

// Match these fields with your /auth/user response
export interface User {
  email: string
  first_name: string
  id: number
  is_active: boolean
  last_name: string
  phone_number: string | null
  role: string
  username: string | null
  /** Relative path such as /uploads/profile_images/... or null if unset. */
  profile_image?: string | null
}

export interface AuthContextType {
  authUser: User | null
  setAuthUser: Dispatch<SetStateAction<User | null>>
  isLoading: boolean
  // Added: a refresh can fail while the token is still valid, so the UI needs
  // a message and a way to retry instead of loading forever.
  authError: string | null
  logout: () => void
  // Added: shared loader used both on page refresh and right after login.
  refreshUser: (signal?: AbortSignal) => Promise<User | null>
}

export const AuthContext = createContext<AuthContextType | null>(null)

// CHANGED: single shared storage key so login, provider and logout agree.
export const ACCESS_TOKEN_KEY = 'access_token'
