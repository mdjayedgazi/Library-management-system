import { Link } from 'react-router'
import BookCollection from '../components/BookCollection.tsx'

export default function Categories() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
      <h1 className="mb-5 text-3xl font-bold">Categories</h1>
      <BookCollection>
        {(books) => {
          if (books.length === 0) {
            return <p>No categories are available yet.</p>
          }

          const counts = new Map<string, number>()
          for (const { category } of books) {
            counts.set(category, (counts.get(category) ?? 0) + 1)
          }
          const categories = [...counts].sort(([first], [second]) => first.localeCompare(second))

          return (
            <ul role="list" className="grid list-none gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map(([category, count]) => (
                <li key={category}>
                  <Link
                    to={`/books?${new URLSearchParams({ category })}`}
                    className="block rounded-xl border border-white/10 bg-white/5 p-5 hover:bg-white/10"
                  >
                    <span className="block font-semibold capitalize">
                      {category.replaceAll('_', ' ')}
                    </span>
                    <span className="text-sm text-zinc-400">
                      {count} {count === 1 ? 'book' : 'books'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )
        }}
      </BookCollection>
    </section>
  )
}
