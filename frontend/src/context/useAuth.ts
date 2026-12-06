import { useContext } from 'react'
import { AuthContext } from './AuthContext.ts'

// CHANGED: every auth consumer (pages, layout, protected routes) now uses this
// one hook, so the "must be inside AuthProvider" check lives in a single place.
export const useAuth = () => {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
