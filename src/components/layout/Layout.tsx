import { Suspense } from 'react'
import { Link, useLocation, useOutlet, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { NavBar, SiteHeader } from './NavBar'
import { Ticker } from './Ticker'
import { Footer } from './Footer'
import { Backdrop, SCENES } from './Backdrop'
import { ErrorBoundary } from './ErrorBoundary'
import { Loader } from '../ui/Loader'
import { WobbleDefs } from '../art/Riff'
import { CategoryIcon } from '../art/CategoryIcon'
import { GAME_CATEGORIES } from '../../data/games'
import { useSettings, motionReduced } from '../../store/settings'

/** Quick category links under the tabs, on every page. */
function CategoryBar() {
  const [params] = useSearchParams()
  const loc = useLocation()
  const current = loc.pathname === '/games' ? params.get('cat') : null
  return (
    <div className="scroll-x flex items-center gap-0.5 border-b border-[#bbb] bg-[linear-gradient(#fbfbfb,#e3e3e3)] px-2 py-0.5 text-[0.82rem] text-[#333]" style={{ scrollbarWidth: 'none' }}>
      <b className="mr-1 shrink-0">Games:</b>
      {GAME_CATEGORIES.map((c, i) => (
        <span key={c} className="flex shrink-0 items-center">
          {i > 0 && <span className="mx-1 text-[#aaa]">|</span>}
          <Link to={`/games?cat=${c}`} className={`flex items-center gap-1 hover:text-red hover:underline ${current === c ? 'font-bold text-red' : ''}`}>
            <CategoryIcon category={c} className="h-4 w-4" />
            {c}
          </Link>
        </span>
      ))}
    </div>
  )
}

function sceneFor(pathname: string) {
  const parts = pathname.split('/').filter(Boolean)
  const section = parts[0] ?? 'home'
  // Game and movie players keep the static background so the GPU goes to the game/video.
  if ((section === 'games' || section === 'movies') && parts[1]) return SCENES.static
  return SCENES[section] ?? SCENES.notfound
}

export function Layout() {
  const loc = useLocation()
  const outlet = useOutlet()
  const showTicker = useSettings((s) => s.showTicker)
  const reduced = motionReduced(useSettings((s) => s.motion))

  return (
    <>
      <Backdrop scene={sceneFor(loc.pathname)} />
      <WobbleDefs />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-gold focus:p-2 focus:text-ink">
        Skip to content
      </a>
      <div className="site flex min-h-screen flex-col">
        <SiteHeader />
        <NavBar />
        {showTicker && <Ticker />}
        <CategoryBar />
        <main id="main" className="flex-1 p-2 md:p-2.5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={loc.pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.12 }}>
              <ErrorBoundary resetKey={loc.pathname}>
                <Suspense fallback={<Loader label="Loading…" className="min-h-[50vh]" />}>{outlet}</Suspense>
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
        <Footer />
      </div>
    </>
  )
}
