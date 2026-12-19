import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Pagination, EffectFade, Keyboard, A11y } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/pagination'
import 'swiper/css/effect-fade'
import Atropos from 'atropos/react'
import 'atropos/css'
import { FilmSlateIcon, GameControllerIcon, HeartIcon, ClockCounterClockwiseIcon, NewspaperIcon, ShuffleIcon, TrophyIcon, StarIcon, YoutubeLogoIcon, ListIcon } from '../components/art/icons'
import { Box, Columns } from '../components/ui/Box'
import { GameGrid, GameRow } from '../components/ui/GameCard'
import { GameArt } from '../components/art/GameArt'
import { CategoryIcon } from '../components/art/CategoryIcon'
import { Sketch } from '../components/ui/Sketch'
import { FEATURED_GAME_IDS, GAMES, GAME_CATEGORIES, byNewest, byPopularity, gameById, resolveGame } from '../data/games'
import { NEWS } from '../data/news'
import { FEATURED_FILMS, thumbOf } from '../lib/archive'
import { POPULAR_VIDEOS } from '../data/youtube'
import { thumbOfVideo } from '../lib/youtube'
import { useLibrary } from '../store/library'
import { useSettings, motionReduced } from '../store/settings'
import { sfx } from '../lib/sound'
import riffArt from '../assets/riff/riff-point.webp'

/* ---------- Left column ---------- */
function CategoryList() {
  const counts = useMemo(() => Object.fromEntries(GAME_CATEGORIES.map((c) => [c, GAMES.filter((g) => g.category === c).length])), [])
  return (
    <Box title="Game Categories" icon={<ListIcon weight="bold" />} tone="navy" bodyClass="">
      <ul className="rows">
        {GAME_CATEGORIES.map((c) => (
          <li key={c}>
            <Link to={`/games?cat=${c}`} className="flex items-center gap-2 px-2 py-1 text-[0.92rem] hover:bg-gold/30" onClick={() => sfx.click()}>
              <CategoryIcon category={c} className="h-5 w-5 shrink-0" />
              <span className="link flex-1 font-bold">{c} Games</span>
              <span className="text-[0.78rem] text-muted">({counts[c]})</span>
            </Link>
          </li>
        ))}
        <li>
          <Link to="/games" className="block px-2 py-1 text-right text-[0.85rem] font-bold text-red hover:underline">
            All games »
          </Link>
        </li>
      </ul>
    </Box>
  )
}

function MyGames() {
  const { favorites, recent, external } = useLibrary()
  const favGames = favorites.map((id) => resolveGame(id, external)).filter((g) => g !== undefined).slice(0, 5)
  const recentGames = recent.map((r) => resolveGame(r.id, external)).filter((g) => g !== undefined).slice(0, 5)
  return (
    <>
      <Box title="My Favorites" icon={<HeartIcon weight="fill" />} tone="red" bodyClass="p-1">
        {favGames.length ? (
          <ul className="rows">
            {favGames.map((g) => (
              <GameRow key={g.id} game={g} />
            ))}
          </ul>
        ) : (
          <p className="p-1.5 text-[0.85rem] text-muted">
            Click the <HeartIcon weight="fill" className="inline text-red" /> next to any game to keep it here.
          </p>
        )}
      </Box>
      <Box title="Recently Played" icon={<ClockCounterClockwiseIcon weight="bold" />} tone="blue" bodyClass="p-1">
        {recentGames.length ? (
          <ul className="rows">
            {recentGames.map((g) => (
              <GameRow key={g.id} game={g} />
            ))}
          </ul>
        ) : (
          <p className="p-1.5 text-[0.85rem] text-muted">Games you play show up here so you can jump right back in.</p>
        )}
      </Box>
    </>
  )
}

/* ---------- Center column ---------- */
function Featured() {
  const featured = FEATURED_GAME_IDS.map(gameById).filter((g) => g !== undefined)
  const reduced = motionReduced(useSettings((s) => s.motion))
  return (
    <Box title="Featured Games" icon={<StarIcon weight="fill" />} tone="red" bodyClass="">
      <Swiper
        modules={[Autoplay, Pagination, EffectFade, Keyboard, A11y]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        autoplay={reduced ? false : { delay: 6000, disableOnInteraction: true, pauseOnMouseEnter: true }}
        pagination={{ clickable: true, el: '.feat-pager', renderBullet: (i, cls) => `<span class="${cls}">${i + 1}</span>` }}
        keyboard
        loop
        speed={reduced ? 0 : 350}
        className="bg-box"
      >
        {featured.map((g) => (
          <SwiperSlide key={g.id} className="bg-box">
            <div className="flex flex-col gap-3 p-2.5 sm:flex-row">
              <Link to={`/games/${g.id}`} onClick={() => sfx.coin()} className="thumb shrink-0 sm:w-[300px]" aria-label={`Play ${g.title}`}>
                <span className="block aspect-[4/3] overflow-hidden bg-navy">
                  <GameArt game={g} className="h-full w-full" />
                </span>
              </Link>
              <div className="flex min-w-0 flex-col">
                <p className="text-[0.78rem] font-bold uppercase text-muted">
                  {g.kind === 'original' ? 'REDLINE Original' : g.category} game
                </p>
                <h3 className="font-display text-[1.75rem] leading-tight text-red">{g.title}</h3>
                <p className="mt-1 text-[0.92rem]">{g.description}</p>
                <p className="mt-2 text-[0.85rem] text-muted">
                  <b className="text-text">Controls:</b> {g.controls.join(' · ')}
                </p>
                <div className="mt-auto pt-3">
                  <Link to={`/games/${g.id}`} className="btn-arcade btn-gold btn-lg" onClick={() => sfx.coin()}>
                    ▶ PLAY NOW!
                  </Link>
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
      <div className="feat-pager num-pager swiper-pagination border-t border-line bg-alt" />
    </Box>
  )
}

type Tab = 'new' | 'top' | 'originals'
function GameTabs() {
  const [tab, setTab] = useState<Tab>('new')
  const plays = useLibrary((s) => s.plays)
  const list = tab === 'top' ? byPopularity(plays).slice(0, 12) : tab === 'new' ? byNewest(GAMES.filter((g) => g.kind === 'embed')).slice(0, 12) : GAMES.filter((g) => g.kind === 'original')
  const TABS: Array<[Tab, string]> = [
    ['new', 'New Games'],
    ['top', 'Most Popular'],
    ['originals', 'REDLINE Originals'],
  ]
  return (
    <section className="box" aria-label="Games">
      <div className="tabstrip gloss-gray rounded-t-[4px] pt-1.5" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => (sfx.tab(), setTab(id))}>
            {label}
          </button>
        ))}
        <Link to="/games" className="!ml-auto !border-0 !bg-none !px-1 text-[0.85rem] !font-normal !text-[#1a4fa0] underline">
          View all {GAMES.length} »
        </Link>
      </div>
      <div className="p-2.5" role="tabpanel">
        <GameGrid games={list} size="sm" badge={(_g, i) => (tab === 'new' && i < 4 ? 'New' : tab === 'top' && i < 3 ? 'Hot' : undefined)} />
      </div>
    </section>
  )
}

function MoviesAndVideos() {
  return (
    <div className="grid gap-2.5 md:grid-cols-2">
      <Box title="Classic Cartoons & Movies" icon={<FilmSlateIcon weight="fill" />} tone="navy" action={<Link to="/movies">More »</Link>}>
        <div className="grid grid-cols-4 gap-1.5">
          {FEATURED_FILMS.slice(0, 4).map((f) => (
            <Link key={f.id} to={`/movies/${encodeURIComponent(f.id)}`} className="tile block">
              <span className="thumb">
                <img src={thumbOf(f.id)} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover" />
              </span>
              <span className="link mt-0.5 line-clamp-2 text-[0.75rem] font-bold leading-tight">{f.title}</span>
            </Link>
          ))}
        </div>
      </Box>
      <Box title="Popular Videos" icon={<YoutubeLogoIcon weight="fill" />} tone="navy" action={<Link to="/youtube">More »</Link>}>
        <div className="grid grid-cols-2 gap-1.5">
          {POPULAR_VIDEOS.slice(0, 4).map((v) => (
            <Link key={v.id} to={`/youtube?v=${v.id}`} className="tile block">
              <span className="thumb">
                <img src={thumbOfVideo(v.id)} alt="" loading="lazy" className="aspect-video w-full object-cover" />
              </span>
              <span className="link mt-0.5 line-clamp-1 text-[0.75rem] font-bold">{v.title}</span>
            </Link>
          ))}
        </div>
      </Box>
    </div>
  )
}

function News() {
  return (
    <Box title="REDLINE News" icon={<NewspaperIcon weight="fill" />} tone="gray">
      <ul className="space-y-2.5">
        {NEWS.slice(0, 4).map((n) => (
          <li key={n.title} className="dotted-top pt-2 first:border-0 first:pt-0">
            <p className="text-[0.78rem] text-muted">
              {new Date(n.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} · <span className="font-bold text-red">{n.tag}</span>
            </p>
            <h3 className="text-[1rem] font-bold">{n.link ? <Link to={n.link} className="link">{n.title}</Link> : n.title}</h3>
            <p className="text-[0.88rem]">{n.body}</p>
          </li>
        ))}
      </ul>
    </Box>
  )
}

/* ---------- Right column ---------- */
function GameOfTheDay() {
  const reduced = motionReduced(useSettings((s) => s.motion))
  // Changes every calendar day, same pick for everyone on that day.
  const day = Math.floor(Date.now() / 86_400_000)
  const pool = GAMES.filter((g) => g.kind === 'embed')
  const g = pool[day % pool.length]
  const card = (
    <Link to={`/games/${g.id}`} onClick={() => sfx.coin()} className="thumb block" aria-label={`Play ${g.title}, game of the day`}>
      <span className="relative block aspect-[4/3] overflow-hidden bg-navy" data-atropos-offset="-2">
        <GameArt game={g} className="h-full w-full" />
      </span>
    </Link>
  )
  return (
    <Box title="Game of the Day" icon={<TrophyIcon weight="fill" />} tone="gold">
      {reduced ? card : <Atropos className="gotd" shadow={false} highlight rotateXMax={8} rotateYMax={8} activeOffset={20}>{card}</Atropos>}
      <Link to={`/games/${g.id}`} className="link mt-1.5 block text-center font-bold">
        {g.title}
      </Link>
      <p className="text-center text-[0.78rem] text-muted">{g.tagline}</p>
    </Box>
  )
}

function TopGames() {
  const plays = useLibrary((s) => s.plays)
  return (
    <Box title="Top 10 Games" icon={<GameControllerIcon weight="fill" />} tone="navy" bodyClass="p-1">
      <ol className="rows">
        {byPopularity(plays)
          .slice(0, 10)
          .map((g, i) => (
            <GameRow key={g.id} game={g} rank={i + 1} />
          ))}
      </ol>
    </Box>
  )
}

/** House ad starring Riff (the user's concept art), with marker scribbles from Rough.js. */
function RiffAd() {
  const root = useRef<HTMLDivElement>(null)
  const reduced = motionReduced(useSettings((s) => s.motion))
  const nav = useNavigate()
  useLayoutEffect(() => {
    if (reduced || !root.current) return
    const ctx = gsap.context(() => {
      gsap.from('[data-pop]', { scale: 0, duration: 0.4, ease: 'back.out(2.5)', delay: 0.4 })
      gsap.to('[data-riff]', { y: -3, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1 })
    }, root)
    return () => ctx.revert()
  }, [reduced])
  return (
    <div ref={root} className="riff-opt overflow-hidden border border-[#d9a400] bg-[#fff8d6] text-center text-[#3a2a00]">
      <p className="relative px-2 pt-2 font-display text-[1.15rem] leading-tight">
        <span data-pop className="inline-block">
          {GAMES.length} games.
        </span>
        <br />
        <span className="relative inline-block px-1 text-red">
          100% FREE!
          <Sketch width={120} height={40} className="absolute -inset-x-2 -inset-y-1.5 h-[calc(100%+12px)] w-[calc(100%+16px)]" shapes={[{ kind: 'ellipse', x: 60, y: 20, w: 114, h: 34 }]} />
        </span>
      </p>
      <img data-riff src={riffArt} alt="Riff the rabbit pointing at you" className="mx-auto -mt-1 w-[170px] mix-blend-multiply" width={900} height={822} loading="lazy" />
      <button
        className="btn-arcade btn-red mb-2.5"
        onClick={() => {
          sfx.boing()
          nav(`/games/${GAMES[Math.floor(Math.random() * GAMES.length)].id}`)
        }}
      >
        <ShuffleIcon weight="bold" /> Random game!
      </button>
    </div>
  )
}

export default function Home() {
  return (
    <Columns
      left={
        <>
          <CategoryList />
          <MyGames />
        </>
      }
      right={
        <>
          <GameOfTheDay />
          <TopGames />
          <RiffAd />
        </>
      }
    >
      <Featured />
      <GameTabs />
      <MoviesAndVideos />
      <News />
    </Columns>
  )
}
