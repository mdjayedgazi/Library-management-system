import type { Book } from '../types/type.ts'
import BookCard from './BookCard.tsx'

export default function BookGrid({ books }: { books: Book[] }) {
  return (
    <ul
      role="list"
      className="grid list-none grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
    >
      {books.map((book) => (
        <li key={book.id} className="min-w-0">
          <BookCard book={book} />
        </li>
      ))}
    </ul>
  )
}
