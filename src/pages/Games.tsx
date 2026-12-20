import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDownIcon, ClockCounterClockwiseIcon, GlobeHemisphereWestIcon, HeartIcon, ListIcon, MagnifyingGlassIcon, ShuffleIcon, GameControllerIcon } from '../components/art/icons'
import { GAMES, GAME_CATEGORIES, byNewest, byPopularity, resolveGame, searchGames, type EmbedGame, type GameCategory } from '../data/games'
import { fetchCatalog } from '../lib/catalog'
import { useLibrary } from '../store/library'
import { GameGrid, GameRow } from '../components/ui/GameCard'
import { Box, Columns, Crumbs } from '../components/ui/Box'
import { CategoryIcon } from '../components/art/CategoryIcon'
import { EmptyState, ErrorState } from '../components/ui/States'
import { sfx } from '../lib/sound'

type Sort = 'popular' | 'newest' | 'az'

/* Live GameDistribution catalog, beyond the curated list */
function LiveCatalog({ q, cat }: { q: string; cat: string }) {
  const [games, setGames] = useState<EmbedGame[]>([])
  const [page, setPage] = useState(1)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')

  const load = useCallback(async (p: number, signal?: AbortSignal) => {
    setState('loading')
    try {
      const next = await fetchCatalog(p, 48, signal)
      setGames((old) => {
        const seen = new Set(old.map((g) => g.id))
        return p === 1 ? next : [...old, ...next.filter((g) => !seen.has(g.id))]
      })
      setState('ready')
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setError((e as Error).message)
      setState('error')
    }
  }, [])

  useEffect(() => {
    const ctrl = new AbortController()
    void load(1, ctrl.signal)
    return () => ctrl.abort()
  }, [load])

  const shown = games.filter((g) => (cat === 'All' || g.category === cat) && (!q || g.title.toLowerCase().includes(q.toLowerCase())))

  return (
    <Box title="More Free Games" icon={<GlobeHemisphereWestIcon weight="fill" />} tone="blue" action={<span className="text-[0.78rem] font-normal">live from GameDistribution</span>}>
      <p className="mb-2.5 text-[0.85rem] text-muted">Newest HTML5 games from the GameDistribution catalog, licensed by their publishers for sites like this one. Quality varies; the picks above are the best of the bunch.</p>
      {state === 'error' && !games.length ? (
        <ErrorState title="Couldn’t reach the game catalog" message={error} onRetry={() => void load(page)} />
      ) : (
        <>
          {shown.length ? (
            <GameGrid games={shown} size="sm" />
          ) : state === 'ready' ? (
            <EmptyState title="Nothing matches in what’s loaded so far." message="Load more of the catalog, or clear your filters." />
          ) : null}
          {state === 'loading' && (
            <div className="mt-2.5 grid gap-2.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))' }} aria-hidden>
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="skeleton aspect-[4/3.7]" />
              ))}
            </div>
          )}
          {state === 'error' && games.length > 0 && <p className="mt-2 text-center text-red">Couldn’t load more: {error}</p>}
          {state !== 'loading' && (
            <div className="mt-3 text-center">
              <button
                className="btn-arcade btn-blue"
                onClick={() => {
                  const p = page + 1
                  setPage(p)
                  void load(p)
                }}
              >
                <ArrowDownIcon weight="bold" /> Load more games
              </button>
            </div>
          )}
        </>
      )}
    </Box>
  )
}

export default function Games() {
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const q = params.get('q') ?? ''
  const cat = params.get('cat') ?? 'All'
  const sort = (params.get('sort') as Sort) ?? 'popular'
  const { favorites, recent, plays, external } = useLibrary()

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next, { replace: true })
  }

  const results = useMemo(() => {
    let list = searchGames(q)
    if (cat !== 'All') list = list.filter((g) => g.category === cat)
    if (sort === 'newest') return byNewest(list)
    if (sort === 'az') return [...list].sort((a, b) => a.title.localeCompare(b.title))
    return byPopularity(plays, list)
  }, [q, cat, sort, plays])

  const favGames = favorites.map((id) => resolveGame(id, external)).filter((g) => g !== undefined)
  const recentGames = recent.map((r) => resolveGame(r.id, external)).filter((g) => g !== undefined).slice(0, 6)
  const newest = new Set(byNewest(GAMES.filter((g) => g.kind === 'embed')).slice(0, 4).map((g) => g.id))
  const title = q ? `Search results for “${q}”` : cat === 'All' ? 'All Games' : `${cat} Games`

  return (
    <>
      <Crumbs trail={[['Home', '/'], ['Games', cat !== 'All' || q ? '/games' : undefined], ...(cat !== 'All' ? [[cat] as [string]] : []), ...(q ? [[`“${q}”`] as [string]] : [])]} />
      <Columns
        left={
          <>
            <Box title="Categories" icon={<ListIcon weight="bold" />} tone="navy" bodyClass="">
              <ul className="rows">
                {(['All', ...GAME_CATEGORIES] as Array<'All' | GameCategory>).map((c) => (
                  <li key={c}>
                    <button
                      className={`flex w-full items-center gap-2 px-2 py-1 text-left text-[0.92rem] hover:bg-gold/30 ${cat === c ? 'bg-gold/50 font-bold' : ''}`}
                      aria-pressed={cat === c}
                      onClick={() => (sfx.click(), update({ cat: c === 'All' ? null : c }))}
                    >
                      {c === 'All' ? <GameControllerIcon weight="fill" className="h-5 w-5 shrink-0 text-red" /> : <CategoryIcon category={c} className="h-5 w-5 shrink-0" />}
                      <span className="link flex-1">{c === 'All' ? 'All Games' : c}</span>
                      <span className="text-[0.78rem] text-muted">({c === 'All' ? GAMES.length : GAMES.filter((g) => g.category === c).length})</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Box>
            <Box id="favorites" title="My Favorites" icon={<HeartIcon weight="fill" />} tone="red" bodyClass="p-1">
              {favGames.length ? (
                <ul className="rows">
                  {favGames.map((g) => (
                    <GameRow key={g.id} game={g} />
                  ))}
                </ul>
              ) : (
                <p className="p-1.5 text-[0.85rem] text-muted">No favorites yet. Click a game’s ♥ to save it here.</p>
              )}
            </Box>
            <Box id="recent" title="Recently Played" icon={<ClockCounterClockwiseIcon weight="bold" />} tone="blue" bodyClass="p-1">
              {recentGames.length ? (
                <ul className="rows">
                  {recentGames.map((g) => (
                    <GameRow key={g.id} game={g} />
                  ))}
                </ul>
              ) : (
                <p className="p-1.5 text-[0.85rem] text-muted">Nothing yet. Games you play land here.</p>
              )}
            </Box>
          </>
        }
      >
        <Box title={title} icon={<GameControllerIcon weight="fill" />} tone="red" action={<span className="text-[0.78rem] font-normal">{results.length} game{results.length === 1 ? '' : 's'}</span>}>
          {/* toolbar */}
          <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-dotted border-line pb-2.5" role="search">
            <div className="relative min-w-[180px] flex-1">
              <MagnifyingGlassIcon className="absolute left-1.5 top-1/2 -translate-y-1/2 text-muted" />
              <input className="field pl-6" placeholder="Search games…" aria-label="Search games" value={q} onChange={(e) => update({ q: e.target.value || null })} />
            </div>
            <label className="flex items-center gap-1 text-[0.85rem]">
              Sort by:
              <select className="field w-auto" value={sort} onChange={(e) => update({ sort: e.target.value === 'popular' ? null : e.target.value })}>
                <option value="popular">Most popular</option>
                <option value="newest">Newest</option>
                <option value="az">A–Z</option>
              </select>
            </label>
            {(q || cat !== 'All') && (
              <button className="btn-arcade btn-cream btn-sm" onClick={() => update({ q: null, cat: null })}>
                Clear
              </button>
            )}
            <button
              className="btn-arcade btn-gold btn-sm"
              onClick={() => {
                sfx.boing()
                const pool = results.length ? results : GAMES
                nav(`/games/${pool[Math.floor(Math.random() * pool.length)].id}`)
              }}
            >
              <ShuffleIcon weight="bold" /> Random
            </button>
          </div>
          {results.length ? (
            <GameGrid games={results} badge={(g) => (newest.has(g.id) ? 'New' : undefined)} />
          ) : (
            <EmptyState
              title="No games match that."
              message="Try another word or category, or look through More Free Games below."
              action={
                <button className="btn-arcade btn-gold btn-sm" onClick={() => update({ q: null, cat: null })}>
                  Show all games
                </button>
              }
            />
          )}
          <p className="mt-3 text-[0.78rem] text-muted">
            Tip: REDLINE Originals (marked <span className="badge bg-gold text-[#2b1d00]">Original</span>) save your high scores. <Link to="/settings" className="link">Manage saved games</Link>
          </p>
        </Box>
        <LiveCatalog q={q} cat={cat} />
      </Columns>
    </>
  )
}
