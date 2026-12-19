import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowSquareOutIcon, FilmSlateIcon, InfoIcon, ListIcon } from '../components/art/icons'
import { FEATURED_FILMS, detailsOf, embedOf, getFilmMeta, thumbOf, type FilmMeta } from '../lib/archive'
import { Loader } from '../components/ui/Loader'
import { ErrorState } from '../components/ui/States'
import { Box, Columns, Crumbs } from '../components/ui/Box'

export default function MovieWatch() {
  const { id = '' } = useParams()
  const [meta, setMeta] = useState<FilmMeta | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [playerReady, setPlayerReady] = useState(false)

  useEffect(() => {
    const ctrl = new AbortController()
    setState('loading')
    setPlayerReady(false)
    getFilmMeta(id, ctrl.signal)
      .then((m) => {
        setMeta(m)
        setState('ready')
        document.title = `${m.title} — REDLINE Movies`
      })
      .catch((e: Error) => {
        if (e.name === 'AbortError') return
        setError(e.message === 'Failed to fetch' ? 'Couldn’t reach the Internet Archive.' : e.message)
        setState('error')
      })
    window.scrollTo({ top: 0 })
    return () => {
      ctrl.abort()
      document.title = 'REDLINE — Run it. Play it. Enjoy it.'
    }
  }, [id, attempt])

  const more = FEATURED_FILMS.filter((f) => f.id !== id).slice(0, 6)

  return (
    <>
      <Crumbs trail={[['Home', '/'], ['Movies', '/movies'], [meta?.title ?? 'Watch']]} />
      <Columns
        rightWidth={210}
        right={
          <Box title="More Films" icon={<ListIcon weight="bold" />} tone="navy" bodyClass="p-1">
            <ul className="rows">
              {more.map((f) => (
                <li key={f.id}>
                  <Link to={`/movies/${encodeURIComponent(f.id)}`} className="flex items-center gap-1.5 p-1 hover:bg-gold/30">
                    <img src={thumbOf(f.id)} alt="" loading="lazy" className="h-12 w-9 shrink-0 border border-[#999] object-cover" />
                    <span className="min-w-0">
                      <span className="link block truncate text-[0.85rem] font-bold">{f.title}</span>
                      <span className="text-[0.75rem] text-muted">{f.year}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Box>
        }
      >
        {state === 'error' ? (
          <ErrorState title="This film won’t load" message={error} onRetry={() => setAttempt((a) => a + 1)} />
        ) : (
          <>
            <Box title={meta?.title ?? 'Loading…'} h="h1" icon={<FilmSlateIcon weight="fill" />} tone="red" bodyClass="p-2">
              <div className="relative aspect-video overflow-hidden border-2 border-[#333] bg-black">
                <iframe
                  src={embedOf(id)}
                  title={meta?.title ?? 'Movie player'}
                  className="absolute inset-0 h-full w-full border-0"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  onLoad={() => setPlayerReady(true)}
                />
                {!playerReady && (
                  <div className="absolute inset-0 grid place-items-center bg-[#f4f4f4] text-[#222]">
                    <Loader label="Loading film" />
                  </div>
                )}
              </div>
            </Box>
            <Box title="About this film" icon={<InfoIcon weight="fill" />} tone="gray">
              {state === 'loading' ? (
                <div className="space-y-1.5" aria-hidden>
                  <div className="skeleton h-4 w-1/3" />
                  <div className="skeleton h-3.5 w-full" />
                  <div className="skeleton h-3.5 w-5/6" />
                </div>
              ) : (
                meta && (
                  <>
                    <p className="text-[0.85rem] font-bold text-muted">{[meta.year, meta.creator, meta.runtime].filter(Boolean).join(' · ') || 'Internet Archive'}</p>
                    <p className="mt-1.5 whitespace-pre-line text-[0.92rem]">{meta.description || 'No description was provided for this film.'}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      <a className="btn-arcade btn-navy btn-sm" href={detailsOf(id)} target="_blank" rel="noreferrer">
                        <ArrowSquareOutIcon weight="bold" /> Open on archive.org
                      </a>
                      {meta.licenseurl && (
                        <a className="btn-link text-[0.85rem]" href={meta.licenseurl} target="_blank" rel="noreferrer">
                          View license
                        </a>
                      )}
                    </div>
                  </>
                )
              )}
            </Box>
          </>
        )}
      </Columns>
    </>
  )
}
