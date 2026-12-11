import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Book } from '../types/type.ts'

function ShelfBook({ book }: { book: Book }) {
  const [failedCover, setFailedCover] = useState<string | null>(null)
  const cover = book.cover_image?.trim()

  return (
    <article className="shelf-book" tabIndex={0}>
      <div className="shelf-cover-space" aria-hidden="true">
        <div className="shelf-volume">
          <div className="shelf-cover">
            {cover && cover !== failedCover ? (
              <img src={cover} alt="" onError={() => setFailedCover(cover)} />
            ) : (
              <div className="shelf-cover-fallback">
                <span>✦</span>
                <span>{book.title}</span>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="shelf-book-details">
        <h3 className="font-display text-xl leading-tight">{book.title}</h3>
        <p className="mt-1 text-sm text-ink/75">{book.author}</p>
        <p className="mt-3 text-xs font-semibold tracking-wide text-forest">
          {book.available_copies > 0 ? 'Available' : 'Unavailable'}
        </p>
      </div>
    </article>
  )
}

export default function FeaturedShelf({ books }: { books: Book[] }) {
  const shelf = useRef<HTMLUListElement>(null)
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    const element = shelf.current
    if (!element || !('IntersectionObserver' in window)) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setEntered(true)
          observer.disconnect()
        }
      },
      { threshold: 0.15 },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <ul className="featured-shelf" role="list" ref={shelf} data-entered={entered}>
      {books.map((book, index) => (
        <li key={book.id} style={{ '--shelf-delay': `${index * 95}ms` } as CSSProperties}>
          <ShelfBook book={book} />
        </li>
      ))}
    </ul>
  )
}
