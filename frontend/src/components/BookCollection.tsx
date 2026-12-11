import { useEffect, useState, type ReactNode } from 'react'
import { baseUel } from '../servies/BaseUel.tsx'
import type { Book } from '../types/type.ts'

type CollectionState = { status: 'loading' | 'error' } | { status: 'ready'; books: Book[] }

export default function BookCollection({ children }: { children: (books: Book[]) => ReactNode }) {
  const [state, setState] = useState<CollectionState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    const loadBooks = async () => {
      try {
        const response = await fetch(`${baseUel}/books/all`, { signal: controller.signal })
        if (!response.ok) {
          throw new Error(`Could not load books (HTTP ${response.status})`)
        }

        const data: unknown = await response.json()
        if (!Array.isArray(data)) {
          throw new Error('Expected a list of books')
        }

        if (!controller.signal.aborted) {
          setState({ status: 'ready', books: data })
        }
      } catch {
        if (!controller.signal.aborted) {
          setState({ status: 'error' })
        }
      }
    }

    void loadBooks()
    return () => controller.abort()
  }, [attempt])

  return (
    <>
      <p aria-live="polite" className={state.status === 'error' ? 'text-center' : 'sr-only'}>
        {state.status === 'error' ? 'We could not load books. Please try again.' : ''}
      </p>
      {state.status === 'loading' && <p className="text-center">Loading books…</p>}
      {state.status === 'error' && (
        <div className="mt-3 text-center">
          <button
            type="button"
            className="btn btn-neutral"
            onClick={() => {
              setState({ status: 'loading' })
              setAttempt((previous) => previous + 1)
            }}
          >
            Retry
          </button>
        </div>
      )}
      {state.status === 'ready' && children(state.books)}
    </>
  )
}
