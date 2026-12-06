// Helpers shared by the navbar and the account page. The backend stores a
// relative path (for example /uploads/profile_images/1-abc.jpg), so the UI
// needs to resolve it against the API base.

import { baseUel } from './BaseUel.tsx'

/** Turn a stored profile-image path into a URL the browser can load. */
export const resolveProfileImageUrl = (path: string | null | undefined): string | null => {
  if (!path) {
    return null
  }

  // Full URLs (for example a future CDN) are used as-is.
  if (/^https?:\/\//i.test(path)) {
    return path
  }

  return `${baseUel}${path.startsWith('/') ? path : `/${path}`}`
}

/** Build up to two initials from a person's name, falling back to their email. */
export const getInitials = (name: string | null | undefined, email?: string | null): string => {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean)

  if (words.length > 0) {
    const letters =
      words.length === 1 ? words[0].slice(0, 2) : `${words[0][0]}${words.at(-1)?.[0] ?? ''}`

    return letters.toUpperCase()
  }

  const emailInitial = email?.trim().charAt(0)

  return emailInitial ? emailInitial.toUpperCase() : 'U'
}
