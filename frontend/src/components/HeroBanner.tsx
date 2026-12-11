import type { PointerEvent } from 'react'
import { Link } from 'react-router'

const tiltBooks = (event: PointerEvent<HTMLDivElement>) => {
  if (event.pointerType !== 'mouse') return

  const stage = event.currentTarget
  const bounds = stage.getBoundingClientRect()
  const x = (event.clientX - bounds.left) / bounds.width - 0.5
  const y = (event.clientY - bounds.top) / bounds.height - 0.5
  stage.style.setProperty('--tilt-x', `${-y * 14}deg`)
  stage.style.setProperty('--tilt-y', `${x * 18}deg`)
}

export default function HeroBanner() {
  return (
    <section className="library-hero">
      <div className="library-shell library-hero-layout">
        <div>
          <p className="library-kicker mb-5 text-paper/75">The library catalogue</p>
          <h1 className="library-headline">
            Find your next <em>chapter.</em>
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-paper/75 sm:text-lg">
            Follow a favorite subject or find something unexpected on the library shelves.
          </p>
          <div className="mt-8 flex min-h-12 flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/books" className="library-button">
              Explore Books <span aria-hidden="true">↗</span>
            </Link>
            <a href="#featured-books" className="library-text-link">
              See featured books <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
        <div
          className="library-book-stage"
          aria-hidden="true"
          onPointerMove={tiltBooks}
          onPointerLeave={({ currentTarget }) => {
            currentTarget.style.removeProperty('--tilt-x')
            currentTarget.style.removeProperty('--tilt-y')
          }}
        >
          <div className="library-book-tilt">
            <div className="library-book-fan">
              <span className="library-hero-book" />
              <span className="library-hero-book" />
              <span className="library-hero-book">
                <span>✦</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
