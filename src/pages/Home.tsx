import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Pagination, EffectFade, Keyboard, A11y } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/pagination'
import 'swiper/css/effect-fade'
import { ArrowDownIcon } from '../components/art/icons'
import { GameGrid, GameRow } from '../components/ui/GameCard'
import { GameArt } from '../components/art/GameArt'
import { Spin } from '../components/art/Spin'
import { SiteLogo } from '../components/layout/SiteLogo'
import { BigMenu } from '../components/layout/BigMenu'
import { RoundButtons } from '../components/layout/Footer'
import { FEATURED_GAME_IDS, GAMES, byNewest, byPopularity, gameById, resolveGame } from '../data/games'
import { NEWS } from '../data/news'
import { FEATURED_FILMS, thumbOf } from '../lib/archive'
import { POPULAR_VIDEOS } from '../data/youtube'
import { thumbOfVideo } from '../lib/youtube'
import { useLibrary } from '../store/library'
import { useSettings, motionReduced } from '../store/settings'
import { sfx } from '../lib/sound'

function Hero() {
  const root = useRef<HTMLElement>(null)
  const reduced = motionReduced(useSettings((s) => s.motion))

  useLayoutEffect(() => {
    if (reduced || !root.current) return
    const ctx = gsap.context(() => {
      gsap.from('.hero-logo', { y: -30, opacity: 0, duration: 1, ease: 'power3.out' })
      // animate the row, not the buttons -- their css hover transition fights gsap and they get stuck at 0
      gsap.from('.hero-btns', { y: 24, opacity: 0, duration: 0.7, ease: 'power3.out', delay: 0.7 })
      gsap.from('.hero-spin', { x: 120, rotate: 12, opacity: 0, duration: 0.9, ease: 'back.out(1.4)', delay: 1 })
      gsap.to('.hero-spin', { y: -6, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2 })
      gsap.to('.hero-cue', { y: 6, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: -1 })
    }, root)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section ref={root} className="relative -mt-16 flex min-h-[100svh] flex-col items-center px-4 pb-8 pt-6">
      <h1 className="hero-logo">
        <span className="sr-only">Redline</span>
        <SiteLogo className="h-[clamp(110px,17vh,170px)] w-auto" />
      </h1>
      <div className="flex w-full flex-1 items-center">
        <BigMenu />
      </div>
      <RoundButtons className="hero-btns" />
      <a href="#more" className="hero-cue mt-5 flex flex-col items-center font-display text-[0.8rem] font-bold uppercase tracking-[0.2em] text-muted hover:text-bone">
        More
        <ArrowDownIcon weight="bold" />
      </a>
      <Spin pose="wave" mood="grin" className="hero-spin riff-opt pointer-events-none absolute right-[4vw] top-[calc(100svh-clamp(160px,26vh,250px)-1.5rem)] hidden h-[clamp(160px,26vh,250px)] w-auto md:block" />
    </section>
  )
}

function Section({ title, more, children, id }: { title: string; more?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-20">
      <div className="mb-4 flex items-end justify-between gap-4 border-b border-line pb-2.5">
        <h2 className="kicker">{title}</h2>
        {more}
      </div>
      {children}
    </section>
  )
}

const more = (to: string, label = 'See all') => (
  <Link to={to} className="font-display text-[0.9rem] font-bold uppercase tracking-[0.14em] text-link hover:text-bone">
    {label} →
  </Link>
)

function Featured() {
  const featured = FEATURED_GAME_IDS.map(gameById).filter((g) => g !== undefined)
  const reduced = motionReduced(useSettings((s) => s.motion))
  return (
    <div className="box overflow-hidden">
      <Swiper
        modules={[Autoplay, Pagination, EffectFade, Keyboard, A11y]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        autoplay={reduced ? false : { delay: 6500, disableOnInteraction: true, pauseOnMouseEnter: true }}
        pagination={{ clickable: true, el: '.feat-pager' }}
        keyboard
        loop
        speed={reduced ? 0 : 500}
      >
        {featured.map((g) => (
          <SwiperSlide key={g.id} className="bg-[#0a1010]">
            <div className="grid gap-6 p-5 md:grid-cols-[1.25fr_1fr] md:p-6">
              <Link to={`/games/${g.id}`} onClick={() => sfx.coin()} className="thumb" aria-label={`Play ${g.title}`}>
                <span className="block aspect-[16/10] overflow-hidden">
                  <GameArt game={g} className="h-full w-full object-cover" />
                </span>
              </Link>
              <div className="flex min-w-0 flex-col justify-center">
                <p className="label">{g.kind === 'original' ? 'Redline original' : g.category}</p>
                <h3 className="mt-1 font-display text-[clamp(2rem,4vw,3.2rem)] font-extrabold uppercase leading-[0.95] text-bone">{g.title}</h3>
                <p className="mt-3 text-[1rem] text-text">{g.description}</p>
                <p className="mt-2 text-[0.88rem] text-muted">{g.controls.join(' · ')}</p>
                <div className="mt-5">
                  <Link to={`/games/${g.id}`} className="btn-arcade btn-gold btn-lg" onClick={() => sfx.coin()}>
                    Play now
                  </Link>
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
      <div className="feat-pager num-pager swiper-pagination" />
    </div>
  )
}

type Tab = 'new' | 'top' | 'originals'
function GameTabs() {
  const [tab, setTab] = useState<Tab>('new')
  const plays = useLibrary((s) => s.plays)
  const list = tab === 'top' ? byPopularity(plays).slice(0, 12) : tab === 'new' ? byNewest(GAMES.filter((g) => g.kind === 'embed')).slice(0, 12) : GAMES.filter((g) => g.kind === 'original')
  const TABS: Array<[Tab, string]> = [
    ['new', 'New'],
    ['top', 'Popular'],
    ['originals', 'Originals'],
  ]
  return (
    <div>
      <div className="mb-4 flex gap-2" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" className="chip" aria-selected={tab === id} onClick={() => (sfx.tab(), setTab(id))}>
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        <GameGrid games={list} size="sm" min={150} badge={(_g, i) => (tab === 'new' && i < 4 ? 'New' : tab === 'top' && i < 3 ? 'Hot' : undefined)} />
      </div>
    </div>
  )
}

function Mine() {
  const { favorites, recent, external } = useLibrary()
  const favs = favorites.map((id) => resolveGame(id, external)).filter((g) => g !== undefined).slice(0, 6)
  const recents = recent.map((r) => resolveGame(r.id, external)).filter((g) => g !== undefined).slice(0, 6)
  if (!favs.length && !recents.length) return null
  const lists = [
    { title: 'Keep playing', games: recents, to: '/games#recent', none: 'Games you play show up here.' },
    { title: 'Your favorites', games: favs, to: '/games#favorites', none: 'Hit the heart on any game to keep it here.' },
  ]
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {lists.map((l) => (
        <Section key={l.title} title={l.title} more={more(l.to)}>
          {l.games.length ? (
            <ul className="box rows py-1">
              {l.games.map((g) => (
                <GameRow key={g.id} game={g} />
              ))}
            </ul>
          ) : (
            <p className="text-muted">{l.none}</p>
          )}
        </Section>
      ))}
    </div>
  )
}

function Watch() {
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <Section title="Classic movies" more={more('/movies')}>
        <div className="grid grid-cols-4 gap-3">
          {FEATURED_FILMS.slice(0, 4).map((f) => (
            <Link key={f.id} to={`/movies/${encodeURIComponent(f.id)}`} className="tile block">
              <span className="thumb">
                <img src={thumbOf(f.id)} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover" />
              </span>
              <span className="mt-1.5 line-clamp-2 text-[0.82rem] font-semibold leading-tight text-text">{f.title}</span>
            </Link>
          ))}
        </div>
      </Section>
      <Section title="Videos" more={more('/youtube')}>
        <div className="grid grid-cols-2 gap-3">
          {POPULAR_VIDEOS.slice(0, 4).map((v) => (
            <Link key={v.id} to={`/youtube?v=${v.id}`} className="tile block">
              <span className="thumb">
                <img src={thumbOfVideo(v.id)} alt="" loading="lazy" className="aspect-video w-full object-cover" />
              </span>
              <span className="mt-1.5 line-clamp-1 text-[0.82rem] font-semibold text-text">{v.title}</span>
            </Link>
          ))}
        </div>
      </Section>
    </div>
  )
}

function TopTen() {
  const plays = useLibrary((s) => s.plays)
  return (
    <ol className="box rows py-1">
      {byPopularity(plays)
        .slice(0, 10)
        .map((g, i) => (
          <GameRow key={g.id} game={g} rank={i + 1} />
        ))}
    </ol>
  )
}

function News() {
  return (
    <ul className="space-y-5">
      {NEWS.slice(0, 4).map((n) => (
        <li key={n.title} className="border-b border-line pb-5 last:border-0">
          <p className="label">
            {new Date(n.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} · <span className="text-teal">{n.tag}</span>
          </p>
          <h3 className="mt-1 text-[1.35rem] uppercase text-bone">{n.link ? <Link to={n.link} className="hover:text-link">{n.title}</Link> : n.title}</h3>
          <p className="mt-1 text-[0.95rem] text-text">{n.body}</p>
        </li>
      ))}
    </ul>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <div id="more" className="wrap scroll-mt-16 space-y-14 pt-10">
        <Mine />
        <Section title="Featured">
          <Featured />
        </Section>
        <Section title="Games" more={more('/games', `All ${GAMES.length}`)}>
          <GameTabs />
        </Section>
        <Watch />
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <Section title="News">
            <News />
          </Section>
          <Section title="Top 10">
            <TopTen />
          </Section>
        </div>
      </div>
    </>
  )
}
