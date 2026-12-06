import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useAuth } from '../context/useAuth.ts'
import { ACCESS_TOKEN_KEY, type User } from '../context/AuthContext.ts'
import { baseUel } from '../servies/BaseUel.tsx'
import { getInitials, resolveProfileImageUrl } from '../servies/profileImage.ts'

// Mirrors the backend limits so the user gets instant feedback.
const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const readErrorDetail = async (response: Response): Promise<string> => {
  const data: unknown = await response.json().catch(() => null)

  if (data && typeof data === 'object' && 'detail' in data && typeof data.detail === 'string') {
    return data.detail
  }

  return `We could not save your photo (HTTP ${response.status}). Please try again.`
}

// CHANGED: new protected page. It is intentionally simple and only displays
// the profile returned by /auth/user.
const Account = () => {
  const { authUser, setAuthUser, logout } = useAuth()
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const inputId = useId()

  // Release the temporary blob URL whenever the preview changes or the page
  // unmounts, so the browser can free the file.
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  // ProtectedRoute guarantees a user here, but this keeps TypeScript honest.
  if (!authUser) {
    return null
  }

  const fullName = `${authUser.first_name} ${authUser.last_name}`.trim()
  const savedImageUrl = resolveProfileImageUrl(authUser.profile_image)
  const displayedImage = previewUrl ?? savedImageUrl

  const resetInput = () => {
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    setError('')
    setSuccess('')
    setImageFailed(false)

    if (!file) {
      return
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Choose a JPG, PNG, or WebP image.')
      resetInput()
      return
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError('That image is larger than 2 MB. Please choose a smaller file.')
      resetInput()
      return
    }

    // Show the chosen file immediately, then upload it on submit.
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const file = inputRef.current?.files?.[0]

    setError('')
    setSuccess('')

    if (!file) {
      setError('Choose an image first.')
      return
    }

    const token = localStorage.getItem(ACCESS_TOKEN_KEY)

    if (!token) {
      setError('Your session has expired. Please sign in again.')
      return
    }

    const formData = new FormData()
    formData.append('file', file)

    try {
      setIsUploading(true)

      const response = await fetch(`${baseUel}/auth/profile-image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })

      if (!response.ok) {
        setError(await readErrorDetail(response))
        return
      }

      const updated = (await response.json()) as User

      // Update shared auth state so the navbar avatar changes without a reload.
      setAuthUser((previous) => (previous ? { ...previous, ...updated } : updated))

      setPreviewUrl(null)
      resetInput()
      setSuccess('Your profile photo has been updated.')
    } catch (err) {
      setError(
        err instanceof Error
          ? `We could not save your photo. ${err.message}`
          : 'We could not save your photo. Please try again.',
      )
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <section className="rounded-2xl border border-base-300 bg-base-100 p-7 shadow-xl">
        <h1 className="text-2xl font-bold tracking-tight">My account</h1>
        <p className="mt-2 text-sm text-base-content/60">
          You are signed in to your library account.
        </p>

        {/* Profile photo */}
        <div className="mt-7 flex flex-col items-start gap-4 border-b border-base-300 pb-7 sm:flex-row sm:items-center">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-base-300 bg-base-200 text-xl font-semibold text-base-content/70">
            {displayedImage && !imageFailed ? (
              <img
                src={displayedImage}
                alt={fullName ? `${fullName}'s profile photo` : 'Profile photo'}
                onError={() => setImageFailed(true)}
                className="size-full object-cover"
              />
            ) : (
              getInitials(fullName, authUser.email)
            )}
          </div>

          <form onSubmit={handleSubmit} className="w-full sm:w-auto">
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                htmlFor={inputId}
                className="cursor-pointer rounded-lg border border-base-300 px-4 py-2 text-sm font-medium transition-colors hover:bg-base-200 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-base-content/30"
              >
                <input
                  ref={inputRef}
                  id={inputId}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                {savedImageUrl || previewUrl ? 'Change photo' : 'Upload photo'}
              </label>

              <button
                type="submit"
                disabled={!previewUrl || isUploading}
                className="rounded-lg bg-neutral px-4 py-2 text-sm font-semibold text-neutral-content transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isUploading ? 'Saving…' : 'Save photo'}
              </button>
            </div>

            <p className="mt-2 text-xs text-base-content/50">JPG, PNG, or WebP. Maximum 2 MB.</p>

            {previewUrl && !error && (
              <p className="mt-1 text-xs text-base-content/70">
                Previewing your new photo. Select “Save photo” to apply it.
              </p>
            )}

            {error && (
              <p role="alert" className="mt-2 text-sm text-error">
                {error}
              </p>
            )}

            {success && (
              <p role="status" className="mt-2 text-sm text-success">
                {success}
              </p>
            )}
          </form>
        </div>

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
