import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowSquareOutIcon, MagnifyingGlassIcon, PlayIcon, TelevisionIcon, YoutubeLogoIcon, LinkIcon, UsersIcon, StarIcon } from '../components/art/icons'
import { FEATURED_CHANNELS, POPULAR_VIDEOS, QUICK_LINKS } from '../data/youtube'
import { embedOfVideo, lookupVideo, parseVideoId, searchVideos, thumbOfVideo, watchUrl, youtubeSearchUrl, type Video } from '../lib/youtube'
import { useSettings } from '../store/settings'
import { Box, Columns, Crumbs } from '../components/ui/Box'
import { EmptyState, ErrorState } from '../components/ui/States'
import { Loader } from '../components/ui/Loader'
import { sfx } from '../lib/sound'

function Player({ video }: { video: Video | null }) {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(false), [video?.id])
  return (
    <Box title={video ? video.title : 'Video Zone'} h="h1" icon={<TelevisionIcon weight="fill" />} tone="red" bodyClass="p-2">
      <div className="relative aspect-video overflow-hidden border-2 border-[#333] bg-black">
        {video ? (
          <>
            <iframe
              key={video.id}
              src={embedOfVideo(video.id)}
              title={video.title}
              className="absolute inset-0 h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              onLoad={() => setReady(true)}
            />
            {!ready && (
              <div className="absolute inset-0 grid place-items-center bg-[#f4f4f4] text-[#222]">
                <Loader label="Loading video" />
              </div>
            )}
          </>
        ) : (
          <div className="grid h-full place-items-center text-white/80">Pick a video below.</div>
        )}
      </div>
      {video && (
        <div className="mt-2 flex flex-wrap items-center gap-2 border border-line bg-alt p-1.5">
          <p className="min-w-0 flex-1 text-[0.85rem]">
            From <b>{video.channel}</b>
          </p>
          <a className="btn-arcade btn-red btn-sm" href={watchUrl(video.id)} target="_blank" rel="noreferrer">
            <YoutubeLogoIcon weight="fill" /> Watch on YouTube
          </a>
        </div>
      )}
    </Box>
  )
}

function VideoTile({ v, onPlay, active }: { v: Video; onPlay: (v: Video) => void; active: boolean }) {
  return (
    <button onClick={() => onPlay(v)} className="tile min-w-0 text-left" aria-label={`Play ${v.title}`}>
      <span className={`thumb relative ${active ? '!border-red !outline !outline-1 !outline-red' : ''}`}>
        <img src={thumbOfVideo(v.id)} alt="" loading="lazy" className="aspect-video w-full object-cover" />
        {active && <span className="badge absolute left-1 top-1 bg-red text-white">Playing</span>}
        <PlayIcon weight="fill" size={22} className="absolute bottom-1 right-1 rounded-sm bg-black/70 p-1 text-white" />
      </span>
      <span className="link mt-1 line-clamp-2 text-[0.85rem] font-bold leading-tight">{v.title}</span>
      <span className="block truncate text-[0.75rem] text-muted">{v.channel}</span>
    </button>
  )
}

export default function YouTube() {
  const [params, setParams] = useSearchParams()
  const apiKey = useSettings((s) => s.youtubeApiKey)
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [video, setVideo] = useState<Video | null>(null)
  const [results, setResults] = useState<Video[] | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // ?v= deep link (from the homepage) or default video
  useEffect(() => {
    const v = params.get('v')
    if (!v) {
      setVideo((cur) => cur ?? POPULAR_VIDEOS[0])
      return
    }
    const known = POPULAR_VIDEOS.find((p) => p.id === v)
    if (known) return setVideo(known)
    const ctrl = new AbortController()
    lookupVideo(v, ctrl.signal)
      .then(setVideo)
      .catch(() => setNotice('That video link didn’t work. It may be private or removed.'))
    return () => ctrl.abort()
  }, [params])

  const play = (v: Video) => {
    sfx.click()
    setVideo(v)
    const next = new URLSearchParams(params)
    next.set('v', v.id)
    setParams(next, { replace: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = async () => {
    const text = query.trim()
    if (!text) return
    setNotice('')
    const id = parseVideoId(text)
    if (id) {
      setState('loading')
      try {
        play(await lookupVideo(id))
        setState('idle')
      } catch (e) {
        setState('idle')
        setNotice((e as Error).message)
      }
      return
    }
    if (!apiKey) {
      window.open(youtubeSearchUrl(text), '_blank', 'noopener')
      setNotice(`Opened YouTube search for “${text}” in a new tab. Add a YouTube API key in Options to search right here instead.`)
      return
    }
    setState('loading')
    try {
      setResults(await searchVideos(text, apiKey))
      setState('idle')
    } catch (e) {
      setError((e as Error).message)
      setState('error')
    }
  }

  return (
    <>
      <Crumbs trail={[['Home', '/'], ['YouTube']]} />
      <Columns
        rightWidth={220}
        right={
          <>
            <Box title="Channels" icon={<UsersIcon weight="fill" />} tone="navy" bodyClass="p-1">
              <ul className="rows">
                {FEATURED_CHANNELS.map((c) => (
                  <li key={c.handle}>
                    <a href={`https://www.youtube.com/@${c.handle}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 p-1 hover:bg-gold/30">
                      <span className="grid h-7 w-7 shrink-0 place-items-center border border-black/40 text-[0.85rem] font-bold text-white" style={{ background: c.color }}>
                        {c.name[0]}
                      </span>
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="link block truncate text-[0.85rem] font-bold">{c.name}</span>
                        <span className="block truncate text-[0.75rem] text-muted">{c.blurb}</span>
                      </span>
                      <ArrowSquareOutIcon className="shrink-0 text-muted" />
                    </a>
                  </li>
                ))}
              </ul>
            </Box>
            <Box title="Quick Links" icon={<LinkIcon weight="bold" />} tone="gray">
              <ul className="space-y-1 text-[0.85rem]">
                {QUICK_LINKS.map((l) => (
                  <li key={l.url}>
                    <a href={l.url} target="_blank" rel="noreferrer" className="link">
                      » {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </Box>
          </>
        }
      >
        <Player video={video} />

        <Box title="Search YouTube" icon={<MagnifyingGlassIcon weight="bold" />} tone="gray">
          <form
            className="flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              void submit()
            }}
          >
            <input className="field flex-1" placeholder="Search YouTube or paste a video link…" aria-label="Search YouTube or paste a link" value={query} onChange={(e) => setQuery(e.target.value)} />
            <button type="submit" className="btn-arcade btn-red">
              <YoutubeLogoIcon weight="fill" /> {parseVideoId(query) ? 'Play' : 'Search'}
            </button>
          </form>
          <p className="mt-1.5 text-[0.8rem] text-muted">Paste any YouTube link to play it here. {apiKey ? 'Searching uses your YouTube API key.' : 'Search opens YouTube in a new tab.'}</p>
          {notice && (
            <p className="mt-2 border border-[#d9a400] bg-[#fff8d6] px-2 py-1.5 text-[0.88rem] text-[#3a2a00]" role="status">
              {notice}{' '}
              {!apiKey && notice.includes('API key') && (
                <Link to="/settings#youtube" className="link font-bold">
                  Add a key
                </Link>
              )}
            </p>
          )}
        </Box>

        {state === 'loading' && <Loader label="Searching" />}
        {state === 'error' && <ErrorState title="YouTube search failed" message={error} onRetry={() => void submit()} />}
        {results && state === 'idle' && (
          <Box title={`Results for “${query}”`} icon={<MagnifyingGlassIcon weight="bold" />} tone="blue">
            {results.length ? (
              <div className="grid gap-x-2.5 gap-y-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
                {results.map((v) => (
                  <VideoTile key={v.id} v={v} onPlay={play} active={video?.id === v.id} />
                ))}
              </div>
            ) : (
              <EmptyState title="No videos found." mood="sad" />
            )}
          </Box>
        )}

        <Box title="Popular Videos" icon={<StarIcon weight="fill" />} tone="navy">
          <div className="grid gap-x-2.5 gap-y-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
            {POPULAR_VIDEOS.map((v) => (
              <VideoTile key={v.id} v={v} onPlay={play} active={video?.id === v.id} />
            ))}
          </div>
        </Box>
      </Columns>
    </>
  )
}
