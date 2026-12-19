import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Keyboard, A11y } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import { ArrowDownIcon, FilmSlateIcon, FilmStripIcon, MagnifyingGlassIcon, StarIcon } from '../components/art/icons'
import { FEATURED_FILMS, FILM_CATEGORIES, searchFilms, thumbOf, type Film } from '../lib/archive'
import { Box, Crumbs } from '../components/ui/Box'
import { EmptyState, ErrorState } from '../components/ui/States'
import { sfx } from '../lib/sound'

function Poster({ film }: { film: Film }) {
  const [broken, setBroken] = useState(false)
  const to = `/movies/${encodeURIComponent(film.id)}`
  return (
    <div className="tile min-w-0">
      <Link to={to} onClick={() => sfx.click()} className="thumb" aria-label={`Watch ${film.title}`}>
        <span className="relative block aspect-[3/4] overflow-hidden bg-navy">
          {broken ? (
            <span className="grid h-full place-items-center p-2 text-center text-[0.85rem] font-bold text-gold">{film.title}</span>
          ) : (
            <img src={thumbOf(film.id)} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className="h-full w-full object-cover" />
          )}
        </span>
      </Link>
      <Link to={to} className="link mt-1 line-clamp-2 text-[0.85rem] font-bold leading-tight">
        {film.title}
      </Link>
      {film.year && <p className="text-[0.75rem] text-muted">{film.year}</p>}
    </div>
  )
}

function Featured() {
  return (
    <Box title="Featured Films" icon={<StarIcon weight="fill" />} tone="red" bodyClass="px-9 py-2.5 relative">
      <Swiper
        modules={[Navigation, Keyboard, A11y]}
        navigation
        keyboard
        spaceBetween={10}
        slidesPerView={2}
        breakpoints={{ 560: { slidesPerView: 3 }, 760: { slidesPerView: 4 }, 960: { slidesPerView: 5 } }}
        className="!static"
      >
        {FEATURED_FILMS.map((f) => (
          <SwiperSlide key={f.id}>
            <Poster film={f} />
          </SwiperSlide>
        ))}
      </Swiper>
    </Box>
  )
}

export default function Movies() {
  const [params, setParams] = useSearchParams()
  const cat = params.get('cat') ?? 'all'
  const urlQ = params.get('q') ?? ''
  const [text, setText] = useState(urlQ)
  const [films, setFilms] = useState<Film[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => setText(urlQ), [urlQ])

  // debounce typing into the URL
  useEffect(() => {
    if (text === urlQ) return
    const t = setTimeout(() => {
      const next = new URLSearchParams(params)
      if (text.trim()) next.set('q', text.trim())
      else next.delete('q')
      setParams(next, { replace: true })
    }, 450)
    return () => clearTimeout(t)
  }, [text, urlQ, params, setParams])

  useEffect(() => setPage(1), [cat, urlQ])

  useEffect(() => {
    const ctrl = new AbortController()
    setState('loading')
    searchFilms({ category: cat, text: urlQ, page, signal: ctrl.signal })
      .then((r) => {
        setFilms((old) => (page === 1 ? r.films : [...old, ...r.films.filter((f) => !old.some((o) => o.id === f.id))]))
        setTotal(r.total)
        setState('ready')
      })
      .catch((e: Error) => {
        if (e.name === 'AbortError') return
        setError(e.message === 'Failed to fetch' ? 'Couldn’t reach the Internet Archive. Check your connection or try again in a moment.' : e.message)
        setState('error')
      })
    return () => ctrl.abort()
  }, [cat, urlQ, page, attempt])

  const setCat = (id: string) => {
    sfx.tab()
    const next = new URLSearchParams(params)
    if (id === 'all') next.delete('cat')
    else next.set('cat', id)
    setParams(next, { replace: true })
  }

  const label = FILM_CATEGORIES.find((c) => c.id === cat)?.label ?? 'All Films'

  return (
    <div className="space-y-2.5">
      <Crumbs trail={[['Home', '/'], ['Movies']]} />
      <div className="flex items-center gap-3 border border-[#5a0408] bg-[linear-gradient(#2a070c,#4a0b12)] px-3 py-2 text-white">
        <FilmStripIcon weight="fill" size={34} className="shrink-0 text-gold" />
        <div className="min-w-0">
          <h1 className="font-display text-[1.6rem] leading-none text-gold">REDLINE Movies</h1>
          <p className="text-[0.85rem] text-white/80">Classic cartoons, silent comedies and old-time films, free and legal from the Internet Archive.</p>
        </div>
      </div>

      {!urlQ && cat === 'all' && <Featured />}

      <section className="box" aria-labelledby="vault-title">
        <div className="box-head gloss-navy">
          <FilmSlateIcon weight="fill" />
          <h2 id="vault-title" className="flex-1">
            Movie Vault: {label}
          </h2>
        </div>
        <div className="tabstrip bg-alt pt-1.5" role="tablist" aria-label="Movie categories">
          {FILM_CATEGORIES.map((c) => (
            <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        <div className="p-2.5">
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1 sm:max-w-sm">
              <MagnifyingGlassIcon className="absolute left-1.5 top-1/2 -translate-y-1/2 text-muted" />
              <input className="field pl-6" placeholder="Search titles… e.g. Popeye, Chaplin" aria-label="Search movies" value={text} onChange={(e) => setText(e.target.value)} />
            </div>
            <p className="text-[0.85rem] text-muted" aria-live="polite">
              {state === 'ready' ? `${total.toLocaleString()} found${urlQ ? ` for “${urlQ}”` : ''} · most watched first` : state === 'loading' && page === 1 ? 'Loading films…' : ''}
            </p>
          </div>

          {state === 'error' && films.length === 0 ? (
            <ErrorState title="The films wouldn’t load" message={error} onRetry={() => setAttempt((a) => a + 1)} />
          ) : state === 'ready' && films.length === 0 ? (
            <EmptyState title="No films match that." message="Try a shorter title, another category, or a famous name like Popeye or Keaton." mood="sad" />
          ) : (
            <div className="grid gap-x-2.5 gap-y-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))' }}>
              {films.map((f) => (
                <Poster key={f.id} film={f} />
              ))}
              {state === 'loading' && Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton aspect-[3/4.4]" aria-hidden />)}
            </div>
          )}
          {state === 'error' && films.length > 0 && <p className="mt-2 text-center text-red">Couldn’t load more: {error}</p>}
          {state !== 'loading' && films.length > 0 && films.length < total && (
            <div className="mt-3 text-center">
              <button className="btn-arcade btn-navy" onClick={() => setPage((p) => p + 1)}>
                <ArrowDownIcon weight="bold" /> More films
              </button>
            </div>
          )}
          <p className="mt-3 border-t border-dotted border-line pt-2 text-[0.78rem] text-muted">
            Films stream from the{' '}
            <a className="link" href="https://archive.org/details/movies" target="_blank" rel="noreferrer">
              Internet Archive
            </a>
            , a non-profit library of public-domain and openly licensed media.
          </p>
        </div>
      </section>
    </div>
  )
}
