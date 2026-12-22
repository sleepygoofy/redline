import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { MagnifyingGlassIcon, ShuffleIcon } from '../components/art/icons'
import { GAMES, GAME_CATEGORIES, WALL_EXTRA, byNewest, byPopularity, resolveGame, searchGames, type EmbedGame, type GameInfo } from '../data/games'
import { SITES, siteById, type SiteTile } from '../data/sites'
import { fetchCatalog } from '../lib/catalog'
import { useLibrary } from '../store/library'
import { GameTile, SiteTileBtn } from '../components/games/GameWall'
import { PlayOverlay, type Playing } from '../components/games/PlayOverlay'
import { EmptyState } from '../components/ui/States'
import { sfx } from '../lib/sound'

type Sort = 'popular' | 'newest' | 'az'
type Show = 'favorites' | 'recent' | 'sites' | null

// endless tail of the wall: newest games from the live catalog, a page at a time as you scroll
function useLiveTail(on: boolean) {
  const [games, setGames] = useState<EmbedGame[]>([])
  const [state, setState] = useState<'idle' | 'loading' | 'error' | 'end'>('idle')
  const page = useRef(0)
  const busy = useRef(false)
  const more = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    setState('loading')
    try {
      const next = await fetchCatalog(page.current + 1, 60)
      page.current++
      setGames((old) => {
        const seen = new Set(old.map((g) => g.id))
        return [...old, ...next.filter((g) => !seen.has(g.id))]
      })
      setState(next.length ? 'idle' : 'end')
    } catch {
      setState('error')
    }
    busy.current = false
  }, [])
  const sentinel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = sentinel.current
    if (!on || !el) return
    const io = new IntersectionObserver((e) => e[0].isIntersecting && state === 'idle' && void more(), { rootMargin: '900px' })
    io.observe(el)
    return () => io.disconnect()
  }, [on, more, state])
  return { games, state, more, sentinel }
}

export default function Games() {
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const loc = useLocation()
  const q = params.get('q') ?? ''
  const cat = params.get('cat')
  const show = (params.get('show') as Show) ?? null
  const sort = (params.get('sort') as Sort) ?? 'popular'
  const { favorites, recent, plays, external } = useLibrary()

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next, { replace: true })
  }

  // old links: /games#favorites and /games#recent
  useEffect(() => {
    const h = loc.hash.slice(1)
    if (h === 'favorites' || h === 'recent') nav(`/games?show=${h}`, { replace: true })
  }, [loc.hash, nav])

  // ---- what's on the wall
  const live = useLiveTail(!show && !q)
  const pool = useMemo(() => {
    const seen = new Set<string>()
    const all: GameInfo[] = []
    for (const g of [...GAMES, ...WALL_EXTRA, ...live.games]) if (!seen.has(g.id)) (seen.add(g.id), all.push(g))
    return all
  }, [live.games])

  const games = useMemo(() => {
    let list: GameInfo[]
    if (show === 'favorites') list = favorites.map((id) => resolveGame(id, external)).filter((g) => g !== undefined)
    else if (show === 'recent') list = recent.map((r) => resolveGame(r.id, external)).filter((g) => g !== undefined)
    else if (show === 'sites') list = []
    else {
      list = pool
      if (cat) list = list.filter((g) => g.category === cat)
      if (q) list = searchGames(q, list)
      // curated + checked games sort; the live tail stays at the end in catalog order
      const fixed = new Set(pool.slice(0, GAMES.length + WALL_EXTRA.length))
      const head = list.filter((g) => fixed.has(g))
      const tail = list.filter((g) => !fixed.has(g))
      const sorted = sort === 'newest' ? byNewest(head) : sort === 'az' ? [...head].sort((a, b) => a.title.localeCompare(b.title)) : byPopularity(plays, head)
      list = [...sorted, ...tail]
    }
    return list
  }, [show, favorites, recent, external, pool, cat, q, sort, plays])

  const sites = show === 'sites' || (!show && !cat) ? SITES.filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase())) : []

  // ---- the pop-up player. ?play=<game id> or ?play=site:<id>, so back closes it
  const playId = params.get('play')
  const playing: Playing | null = useMemo(() => {
    if (!playId) return null
    if (playId.startsWith('site:')) {
      const site = siteById(playId.slice(5))
      return site ? { kind: 'site', site } : null
    }
    const game = resolveGame(playId, external) ?? pool.find((g) => g.id === playId)
    return game ? { kind: 'game', game } : null
  }, [playId, external, pool])

  const pushed = useRef(false)
  const open = useCallback(
    (id: string) => {
      sfx.click()
      const next = new URLSearchParams(params)
      next.set('play', id)
      pushed.current = true
      setParams(next)
    },
    [params, setParams],
  )
  const onPlay = useCallback((g: GameInfo) => open(g.id), [open])
  const onSite = useCallback((s: SiteTile) => open(`site:${s.id}`), [open])
  const close = useCallback(() => {
    if (pushed.current) {
      pushed.current = false
      nav(-1)
    } else update({ play: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav, params])

  const filters: Array<[string, Record<string, string | null>, boolean]> = [
    ['All', { cat: null, show: null }, !cat && !show],
    [`Favorites${favorites.length ? ` ${favorites.length}` : ''}`, { cat: null, show: 'favorites' }, show === 'favorites'],
    ['Recent', { cat: null, show: 'recent' }, show === 'recent'],
    ['Sites', { cat: null, show: 'sites' }, show === 'sites'],
    ...GAME_CATEGORIES.map((c) => [c, { cat: c, show: null }, cat === c && !show] as [string, Record<string, string | null>, boolean]),
  ]

  return (
    <div className="pb-6">
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <h1 className="font-display text-[2.4rem] font-extrabold uppercase leading-none tracking-wide">Games</h1>
        <span className="mb-1 text-[0.85rem] text-muted">{pool.length} games{live.state === 'idle' && !q ? ', more as you scroll' : ''}</span>
        <div className="ml-auto flex flex-wrap items-center gap-2" role="search">
          <div className="relative w-[min(260px,70vw)]">
            <MagnifyingGlassIcon className="absolute left-2 top-1/2 -translate-y-1/2 text-muted" />
            <input className="field pl-7" placeholder="Search games" aria-label="Search games" value={q} onChange={(e) => update({ q: e.target.value || null })} />
          </div>
          <select className="field w-auto" aria-label="Sort" value={sort} onChange={(e) => update({ sort: e.target.value === 'popular' ? null : e.target.value })}>
            <option value="popular">Most popular</option>
            <option value="newest">Newest</option>
            <option value="az">A to Z</option>
          </select>
          <button
            className="btn-arcade btn-gold btn-sm"
            onClick={() => {
              const from = games.length ? games : pool
              sfx.boing()
              open(from[Math.floor(Math.random() * from.length)].id)
            }}
          >
            <ShuffleIcon weight="bold" /> Random
          </button>
        </div>
      </div>

      <div className="scroll-x mb-4 flex gap-2 pb-1" style={{ scrollbarWidth: 'none' }}>
        {filters.map(([label, patch, on]) => (
          <button key={label} className="chip shrink-0" aria-pressed={on} onClick={() => (sfx.click(), update(patch))}>
            {label}
          </button>
        ))}
      </div>

      {games.length || sites.length ? (
        <div className="wall">
          {sites.map((s) => (
            <SiteTileBtn key={s.id} site={s} onOpen={onSite} />
          ))}
          {games.map((g) => (
            <GameTile key={g.id} game={g} onPlay={onPlay} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={show === 'favorites' ? 'No favorites yet.' : show === 'recent' ? 'Nothing played yet.' : 'No games match that.'}
          message={show === 'favorites' ? 'Open a game and hit the heart to keep it here.' : show === 'recent' ? 'Games you play show up here.' : 'Try another word, or clear the filters.'}
          action={
            <button className="btn-arcade btn-gold btn-sm" onClick={() => update({ q: null, cat: null, show: null })}>
              Show everything
            </button>
          }
        />
      )}

      {!show && !q && (
        <div ref={live.sentinel} className="mt-6 text-center text-[0.85rem] text-muted">
          {live.state === 'loading' && <span className="loadbar mx-auto block w-40" aria-label="Loading more games" />}
          {live.state === 'error' && (
            <>
              Couldn’t load more from the game catalog.{' '}
              <button className="link underline" onClick={() => void live.more()}>
                Try again
              </button>
            </>
          )}
          {live.state === 'end' && 'That’s every game.'}
        </div>
      )}

      {playing && <PlayOverlay playing={playing} onClose={close} />}
    </div>
  )
}
