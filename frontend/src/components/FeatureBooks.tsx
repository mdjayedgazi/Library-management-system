import BookCollection from './BookCollection.tsx'
import BookGrid from './BookGrid.tsx'

const FeatureBooks = () => {
  return (
    <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
      <h2 className="mb-5 text-center text-3xl font-bold sm:text-4xl">Our Featured Books</h2>
      <BookCollection>
        {(books) =>
          books.length > 0 ? (
            <BookGrid books={books.slice(0, 5)} />
          ) : (
            <p className="text-center">No featured books are available yet.</p>
          )
        }
      </BookCollection>
    </section>
  )
}

export default FeatureBooks
