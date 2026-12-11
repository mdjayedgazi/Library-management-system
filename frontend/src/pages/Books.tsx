import { Link, useSearchParams } from 'react-router'
import BookCollection from '../components/BookCollection.tsx'
import BookGrid from '../components/BookGrid.tsx'

export default function Books() {
  const [searchParams] = useSearchParams()
  const category = searchParams.get('category')

  return (
    <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
      <h1 className="mb-5 text-3xl font-bold">Books</h1>
      {category !== null && (
        <div className="mb-5 flex flex-wrap items-center gap-4">
          <p>
            Category: <span className="capitalize">{category.replaceAll('_', ' ')}</span>
          </p>
          <Link to="/books" className="btn btn-neutral btn-sm">
            Clear category filter
          </Link>
        </div>
      )}
      <BookCollection>
        {(books) => {
          const visibleBooks =
            category === null ? books : books.filter((book) => book.category === category)

          if (visibleBooks.length === 0) {
            return (
              <p>
                {category === null ? 'No books are available yet.' : 'No books in this category.'}
              </p>
            )
          }

          return <BookGrid books={visibleBooks} />
        }}
      </BookCollection>
    </section>
  )
}
