import BookCollection from './BookCollection.tsx'
import FeaturedShelf from './FeaturedShelf.tsx'

const FeatureBooks = () => {
  return (
    <section
      id="featured-books"
      tabIndex={-1}
      className="library-featured scroll-mt-24 bg-paper text-ink"
    >
      <div className="library-shell py-14 sm:py-20">
        <p className="library-kicker mb-3 text-forest">On the shelf</p>
        <h2 className="mb-9 font-display text-4xl leading-tight sm:text-5xl">Our Featured Books</h2>
        <BookCollection>
          {(books) =>
            books.length > 0 ? (
              <FeaturedShelf books={books.slice(0, 5)} />
            ) : (
              <p className="text-center">No featured books are available yet.</p>
            )
          }
        </BookCollection>
      </div>
    </section>
  )
}

export default FeatureBooks
