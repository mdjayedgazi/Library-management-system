import HeroBanner from '../components/HeroBanner.tsx'
import FeatureBooks from '../components/FeatureBooks.tsx'
import { Link } from 'react-router'

const Home = () => {
  return (
    <div className="bg-ink font-reading text-paper">
      <HeroBanner />
      <FeatureBooks />
      <section className="bg-forest text-paper">
        <div className="library-shell flex flex-wrap items-center justify-between gap-6 py-12 sm:py-16">
          <div>
            <p className="library-kicker mb-3 text-paper/75">Browse by subject</p>
            <h2 className="font-display text-3xl sm:text-4xl">What are you curious about?</h2>
          </div>
          <Link to="/categories" className="library-button">
            Browse Categories <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
    </div>
  )
}

export default Home
