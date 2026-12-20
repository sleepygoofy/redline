import { Suspense } from 'react'
import { Link, useLocation, useOutlet, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { TopBar } from './NavBar'
import { Ticker } from './Ticker'
import { Footer } from './Footer'
import { Globe } from './Globe'
import { ErrorBoundary } from './ErrorBoundary'
import { Loader } from '../ui/Loader'
import { GAME_CATEGORIES } from '../../data/games'
import { useSettings, motionReduced } from '../../store/settings'

// category strip, only on the games pages
function CategoryBar() {
  const [params] = useSearchParams()
  const current = params.get('cat')
  return (
    <div className="wrap scroll-x flex items-center gap-2 py-3" style={{ scrollbarWidth: 'none' }}>
      <Link to="/games" className="chip shrink-0" aria-pressed={!current}>
        All
      </Link>
      {GAME_CATEGORIES.map((c) => (
        <Link key={c} to={`/games?cat=${c}`} className="chip shrink-0" aria-pressed={current === c}>
          {c}
        </Link>
      ))}
    </div>
  )
}

export function Layout() {
  const loc = useLocation()
  const outlet = useOutlet()
  const showTicker = useSettings((s) => s.showTicker)
  const reduced = motionReduced(useSettings((s) => s.motion))
  const parts = loc.pathname.split('/').filter(Boolean)
  // leave the gpu alone while a game or movie is playing
  const playing = (parts[0] === 'games' || parts[0] === 'movies') && !!parts[1]
  const home = parts.length === 0

  return (
    <>
      <Globe still={playing} />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-bone focus:p-2 focus:text-ink">
        Skip to content
      </a>
      <div className="site flex min-h-screen flex-col">
        <TopBar />
        {showTicker && !home && <Ticker />}
        {parts[0] === 'games' && !parts[1] && <CategoryBar />}
        <main id="main" className={`flex-1 ${home ? '' : 'wrap pt-5'}`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={loc.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.25 }}>
              <ErrorBoundary resetKey={loc.pathname}>
                <Suspense fallback={<Loader label="Loading" className="min-h-[50vh]" />}>{outlet}</Suspense>
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
        <Footer />
      </div>
    </>
  )
}
