import HeroBanner from '../components/HeroBanner.tsx'
import FeatureBooks from '../components/FeatureBooks.tsx'
import { Link } from 'react-router'
import { useAuth } from '../context/useAuth.ts'

const Home = () => {
  const { authUser, isLoading } = useAuth()

  return (
    <div className="bg-ink font-reading text-paper">
      <HeroBanner />
      <FeatureBooks />
      {!isLoading && (
        <section className="bg-forest text-paper">
          <div className="library-shell flex flex-wrap items-center justify-between gap-6 py-12 sm:py-16">
            <h2 className="font-display text-3xl sm:text-4xl">
              {authUser ? 'What will you read next?' : 'Make yourself at home.'}
            </h2>
            <Link to={authUser ? '/books' : '/signup'} className="library-button">
              {authUser ? 'Browse all books' : 'Create an account'}
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>
      )}
    </div>
  )
}

export default Home
