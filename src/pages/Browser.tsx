import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowClockwiseIcon,
  ArrowSquareOutIcon,
  BookmarkSimpleIcon,
  ClockCounterClockwiseIcon,
  GlobeIcon,
  HouseIcon,
  PencilSimpleIcon,
  PlusIcon,
  ShieldCheckIcon,
  TrashIcon,
  XIcon,
  InfoIcon,
  MagnifyingGlassIcon,
  ProhibitIcon,
  BookOpenIcon,
} from '../components/art/icons'
import { useBrowser, type Bookmark } from '../store/browser'
import { useProxy, useVerifiedProxy } from '../store/proxy'
import { engineById, ENGINES, resolveInput } from '../lib/search'
import { buildProxiedUrl } from '../lib/proxy'
import { blocksFraming, ddgTopicQuery, instantAnswer, wikiArticle, wikiSearch, wikiTitleOf, type InstantAnswer, type WebResult, type WikiArticle } from '../lib/websearch'
import { hostOf, timeAgo } from '../lib/util'
import { Modal } from '../components/ui/Modal'
import { Box, Crumbs } from '../components/ui/Box'
import { EmptyState, ErrorState } from '../components/ui/States'
import { Loader } from '../components/ui/Loader'
import { sfx } from '../lib/sound'

const AVATAR_COLORS = ['#d81f27', '#2f74c8', '#e39c00', '#3fae5a', '#e0559a', '#8a63d2']
const avatarColor = (s: string) => AVATAR_COLORS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length]

/** What the built-in viewer is showing. */
type Page = { kind: 'results'; q: string } | { kind: 'site'; url: string; proxied: boolean } | { kind: 'wiki'; title: string }

const pageAddress = (p: Page, _engine?: string) => (p.kind === 'results' ? p.q : p.kind === 'wiki' ? `https://en.wikipedia.org/wiki/${p.title.replace(/ /g, '_')}` : p.url)
const pageExternalUrl = (p: Page, engine: string) => (p.kind === 'results' ? engineById(engine).url(p.q) : p.kind === 'wiki' ? `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}` : p.url)

function BookmarkForm({ initial, onSave, onCancel }: { initial?: Bookmark; onSave: (b: { title: string; url: string }) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [url, setUrl] = useState(initial?.url ?? '')
  const [err, setErr] = useState('')
  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault()
        const { url: resolved, isSearch } = resolveInput(url, 'duckduckgo')
        if (!url.trim() || isSearch) return setErr('Enter a web address, like example.com')
        onSave({ title: title.trim() || hostOf(resolved), url: resolved })
      }}
    >
      <label className="block">
        <span className="text-[0.85rem] font-bold">Name:</span>
        <input className="field mt-0.5" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="My favorite site" />
      </label>
      <label className="block">
        <span className="text-[0.85rem] font-bold">Address:</span>
        <input className="field mt-0.5" value={url} onChange={(e) => (setUrl(e.target.value), setErr(''))} placeholder="example.com" required />
      </label>
      {err && <p className="text-[0.88rem] font-bold text-red">{err}</p>}
      <div className="flex justify-end gap-1.5">
        <button type="button" className="btn-arcade btn-cream btn-sm" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-arcade btn-sm">
          Save bookmark
        </button>
      </div>
    </form>
  )
}

/* ---------- Search results built by REDLINE ---------- */
function SearchResults({ q, engine, onOpen, onNewTab }: { q: string; engine: string; onOpen: (url: string, title?: string, wiki?: string) => void; onNewTab: (url: string) => void }) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [answer, setAnswer] = useState<InstantAnswer | null>(null)
  const [related, setRelated] = useState<WebResult[]>([])
  const [wiki, setWiki] = useState<WebResult[]>([])
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    setState('loading')
    void Promise.allSettled([instantAnswer(q, ctrl.signal), wikiSearch(q, ctrl.signal)]).then(([ia, ws]) => {
      if (ctrl.signal.aborted) return
      if (ia.status === 'rejected' && ws.status === 'rejected') {
        setError('Couldn’t reach DuckDuckGo or Wikipedia. Check your connection and try again.')
        return setState('error')
      }
      setAnswer(ia.status === 'fulfilled' ? ia.value.answer : null)
      setRelated(ia.status === 'fulfilled' ? ia.value.related : [])
      setWiki(ws.status === 'fulfilled' ? ws.value : [])
      setState('ready')
    })
    return () => ctrl.abort()
  }, [q, attempt])

  const eng = engineById(engine)
  if (state === 'loading') return <Loader label="Searching" />
  if (state === 'error') return <ErrorState title="Search failed" message={error} onRetry={() => setAttempt((a) => a + 1)} />

  const Result = ({ r }: { r: WebResult }) => (
    <li className="py-1.5">
      <button className="link text-left text-[1rem] font-bold underline" onClick={() => onOpen(r.url, r.title, r.wiki)}>
        {r.title}
      </button>
      <p className="text-[0.88rem]">{r.snippet}</p>
      <p className="truncate text-[0.78rem] text-[#2f8f2f]">{r.url.replace(/^https?:\/\//, '')}</p>
    </li>
  )

  return (
    <div className="space-y-3 p-2.5">
      {answer && (
        <div className="flex gap-3 border border-[#d9a400] bg-[#fff8d6] p-2.5 text-[#2b1d00]">
          {answer.image && <img src={answer.image} alt="" className="h-20 w-20 shrink-0 border border-[#999] bg-white object-contain" loading="lazy" />}
          <div className="min-w-0">
            <p className="text-[1.05rem] font-bold">{answer.heading}</p>
            {answer.answer && <p className="font-bold">{answer.answer}</p>}
            {answer.text && <p className="text-[0.92rem]">{answer.text}</p>}
            {answer.url && (
              <button className="link mt-1 text-[0.82rem] underline" onClick={() => onOpen(answer.url, answer.heading)}>
                More from {answer.source} »
              </button>
            )}
          </div>
        </div>
      )}
      {related.length > 0 && (
        <section>
          <h3 className="border-b border-line text-[0.92rem] font-bold text-muted">Related topics · DuckDuckGo</h3>
          <ul className="divide-y divide-dotted divide-line">
            {related.map((r) => (
              <Result key={r.url} r={r} />
            ))}
          </ul>
        </section>
      )}
      {wiki.length > 0 && (
        <section>
          <h3 className="border-b border-line text-[0.92rem] font-bold text-muted">Encyclopedia · Wikipedia (opens right here)</h3>
          <ul className="divide-y divide-dotted divide-line">
            {wiki.map((r) => (
              <Result key={r.url} r={r} />
            ))}
          </ul>
        </section>
      )}
      {!answer && !related.length && !wiki.length && <EmptyState title={`Nothing found for “${q}”.`} message="Try different words, or see the full web results below." mood="sad" />}
      <div className="border border-line bg-alt p-2 text-[0.82rem]">
        <p>
          <b>Want every web result?</b> {eng.name} doesn’t allow other websites to show its results page, so REDLINE builds this page from DuckDuckGo Instant Answers and Wikipedia instead.
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <button className="btn-arcade btn-cream btn-sm" onClick={() => onNewTab(eng.url(q))}>
            <ArrowSquareOutIcon weight="bold" /> Full {eng.name} results (new tab)
          </button>
          <span className="text-muted">
            or{' '}
            <Link to="/proxy" className="link">
              connect a proxy
            </Link>{' '}
            to load them inside REDLINE.
          </span>
        </div>
      </div>
    </div>
  )
}

/* ---------- Wikipedia articles, displayed by REDLINE itself ---------- */
function WikiReader({ title, onWiki, onOpen }: { title: string; onWiki: (title: string) => void; onOpen: (url: string) => void }) {
  const [article, setArticle] = useState<WikiArticle | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const top = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ctrl = new AbortController()
    setState('loading')
    wikiArticle(title, ctrl.signal)
      .then((a) => (setArticle(a), setState('ready'), top.current?.scrollIntoView({ block: 'nearest' })))
      .catch((e: Error) => {
        if (e.name === 'AbortError') return
        setError(e.message === 'Failed to fetch' ? 'Couldn’t reach Wikipedia.' : e.message)
        setState('error')
      })
    return () => ctrl.abort()
  }, [title, attempt])

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const a = (e.target as HTMLElement).closest('a')
    if (!a) return
    e.preventDefault()
    const wiki = a.getAttribute('data-wiki')
    if (wiki) onWiki(wiki)
    else if (a.getAttribute('data-ext')) onOpen(a.getAttribute('href')!)
  }

  if (state === 'loading') return <Loader label="Loading article" />
  if (state === 'error') return <ErrorState title="Couldn’t open that article" message={error} onRetry={() => setAttempt((a) => a + 1)} />
  return (
    <div ref={top} className="p-3">
      <h2 className="border-b border-line pb-1 font-head text-[1.6rem] font-normal" style={{ fontFamily: 'Georgia, serif' }}>
        {article!.title}
      </h2>
      <p className="mb-2 text-[0.75rem] text-muted">
        From Wikipedia, the free encyclopedia · text under{' '}
        <a className="link" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
          CC BY-SA 4.0
        </a>{' '}
        ·{' '}
        <a className="link" href={article!.url} target="_blank" rel="noreferrer">
          original page
        </a>
      </p>
      <div className="wiki-article" onClick={onClick} dangerouslySetInnerHTML={{ __html: article!.html }} />
    </div>
  )
}

/* ---------- Other sites, in a sandboxed frame when they allow it ---------- */
function SiteFrame({ url, proxied, reloadKey, onNewTab }: { url: string; proxied: boolean; reloadKey: number; onNewTab: (url: string) => void }) {
  const proxy = useVerifiedProxy()
  const [state, setState] = useState<'loading' | 'slow' | 'ready'>('loading')
  const [proxyError, setProxyError] = useState('')
  useEffect(() => {
    setState('loading')
    setProxyError('')
    const t = setTimeout(() => setState((s) => (s === 'loading' ? 'slow' : s)), 10000)
    return () => clearTimeout(t)
  }, [url, reloadKey])

  // The Scramjet server's /redline/go page reports what really happened (proxy/public/redline/go.js).
  useEffect(() => {
    if (!proxied || proxy?.kind !== 'scramjet') return
    const origin = new URL(proxy.endpoint).origin
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== origin || e.data?.source !== 'redline-proxy') return
      if (e.data.state === 'error') setProxyError(String(e.data.message || 'The proxy reported an error.'))
      else setProxyError('')
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [proxied, proxy])

  if (!proxied && blocksFraming(url)) {
    return (
      <div className="flex items-start gap-3 p-4">
        <ProhibitIcon weight="fill" size={40} className="shrink-0 text-red" />
        <div className="min-w-0 text-[0.92rem]">
          <p className="text-[1.05rem] font-bold">{hostOf(url)} can’t be shown inside REDLINE.</p>
          <p className="mt-1">This site tells browsers not to display it inside other websites (a security setting called X-Frame-Options). That’s the site’s choice, and REDLINE can’t override it.</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button className="btn-arcade btn-green" onClick={() => onNewTab(url)}>
              <ArrowSquareOutIcon weight="bold" /> Open {hostOf(url)} in a new tab
            </button>
            <span className="text-[0.82rem] text-muted">
              Or{' '}
              <Link to="/proxy" className="link">
                connect a proxy
              </Link>{' '}
              you’re allowed to use and REDLINE will try loading it through that.
            </span>
          </div>
        </div>
      </div>
    )
  }

  const src = proxied && proxy ? buildProxiedUrl(proxy, url) : url
  return (
    <>
      <div className="relative h-[70vh] min-h-[420px] bg-white">
        <iframe
          key={`${src}-${reloadKey}`}
          src={src}
          title={hostOf(url)}
          className="absolute inset-0 h-full w-full border-0"
          // Sites keep their own origin but can't navigate or take over the REDLINE page.
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          onLoad={() => setState('ready')}
        />
        {state !== 'ready' && (
          <div className="absolute inset-0 grid place-items-center bg-[#f4f4f4] text-[#222]">
            {state === 'loading' ? (
              <Loader label={`Loading ${hostOf(url)}`} />
            ) : (
              <div className="max-w-sm p-4 text-center text-[0.92rem]">
                <p className="font-bold">{hostOf(url)} is taking a long time…</p>
                <p className="mt-1 text-[#555]">It may be slow, offline, or blocked on this network.</p>
                <button className="btn-arcade btn-gold btn-sm mt-2" onClick={() => onNewTab(url)}>
                  <ArrowSquareOutIcon weight="bold" /> Open in a new tab
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      <p className={`flex flex-wrap items-center gap-1.5 border-t border-line px-2 py-1 text-[0.8rem] ${proxyError ? 'bg-red/10 font-bold text-red' : 'bg-alt text-muted'}`}>
        <InfoIcon weight="fill" />
        {proxyError ? `Proxy error: ${proxyError}` : proxied ? `Loaded through your proxy “${proxy?.name}”. Some sites still won’t work through a proxy.` : 'Blank page or “refused to connect”? That site blocks being shown inside other websites.'}
        <button className="link font-bold underline" onClick={() => onNewTab(url)}>
          Open in a new tab
        </button>
      </p>
    </>
  )
}

export default function Browser() {
  const [params, setParams] = useSearchParams()
  const { engine, setEngine, bookmarks, history, addBookmark, updateBookmark, removeBookmark, pushHistory, removeHistory, clearHistory, resetBookmarks } = useBrowser()
  const proxy = useVerifiedProxy()
  const proxyStatus = useProxy((s) => s.status)
  const [input, setInput] = useState('')
  const [viaProxy, setViaProxy] = useState(true)
  const [toast, setToast] = useState('')
  const [editing, setEditing] = useState<Bookmark | 'new' | null>(null)
  // Built-in navigation: REDLINE's own back/forward list of pages opened in the viewer.
  const [nav, setNav] = useState<{ stack: Page[]; idx: number }>({ stack: [], idx: -1 })
  const [reloadKey, setReloadKey] = useState(0)
  const viewerRef = useRef<HTMLDivElement>(null)
  const current = nav.idx >= 0 ? nav.stack[nav.idx] : null
  const useProxyNow = !!proxy && viaProxy

  const show = (page: Page) => {
    setNav((n) => {
      const stack = [...n.stack.slice(0, n.idx + 1), page]
      return { stack, idx: stack.length - 1 }
    })
    setInput(pageAddress(page, engine))
    requestAnimationFrame(() => viewerRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }

  const newTab = (url: string) => {
    const finalUrl = useProxyNow ? buildProxiedUrl(proxy, url) : url
    // Not using the "noopener" feature string: with it, window.open always returns null and a blocked pop-up can't be detected.
    const win = window.open(finalUrl, '_blank')
    if (win) win.opener = null
    sfx.click()
    setToast(win === null ? 'Your browser blocked the new window. Allow pop-ups for REDLINE and try again.' : `Opened ${hostOf(url)} in a new tab.`)
  }

  const search = (q: string) => {
    sfx.click()
    pushHistory({ url: engineById(engine).url(q), title: `Search: ${q}`, viaProxy: useProxyNow })
    // With a verified proxy the engine's real results page can load inside the viewer.
    if (useProxyNow) show({ kind: 'site', url: engineById(engine).url(q), proxied: true })
    else show({ kind: 'results', q })
  }

  const openUrl = (url: string, title?: string, wiki?: string) => {
    sfx.click()
    const topic = ddgTopicQuery(url)
    if (topic) return search(topic)
    const wikiTitle = wiki ?? wikiTitleOf(url)
    pushHistory({ url, title: title ?? (wikiTitle ? `${wikiTitle} - Wikipedia` : hostOf(url)), viaProxy: useProxyNow && !wikiTitle })
    if (wikiTitle && !useProxyNow) return show({ kind: 'wiki', title: wikiTitle })
    show({ kind: 'site', url, proxied: useProxyNow })
  }

  const go = (text = input) => {
    if (!text.trim()) return
    const { url, isSearch } = resolveInput(text, engine)
    if (isSearch) search(text.trim())
    else openUrl(url)
  }

  // ?q= from the header search box (the ref stops a double run in React's dev mode)
  const handledQ = useRef<string | null>(null)
  useEffect(() => {
    const q = params.get('q')
    if (!q || handledQ.current === params.toString()) return
    // After a page load the saved proxy is re-checked; wait for that so the search goes the right way.
    if (proxyStatus === 'checking') return
    handledQ.current = params.toString()
    go(q)
    const next = new URLSearchParams(params)
    next.delete('q')
    setParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, proxyStatus])

  const step = (d: -1 | 1) => {
    sfx.tab()
    setNav((n) => {
      const idx = Math.min(Math.max(n.idx + d, 0), n.stack.length - 1)
      setInput(pageAddress(n.stack[idx], engine))
      return { ...n, idx }
    })
  }

  const ToolBtn = ({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) => (
    <button type="button" className="btn-arcade btn-cream btn-sm !px-1.5" aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  )

  return (
    <div className="space-y-2.5">
      <Crumbs trail={[['Home', '/'], ['Web Browser']]} />
      <Box title="REDLINE Web Browser" h="h1" icon={<GlobeIcon weight="fill" />} tone="blue" bodyClass="">
        <form
          className="flex flex-wrap items-center gap-1.5 border-b border-line bg-alt p-2"
          onSubmit={(e) => {
            e.preventDefault()
            go()
          }}
        >
          <span className="flex gap-0.5">
            <ToolBtn label="Back" disabled={nav.idx <= 0} onClick={() => step(-1)}>
              <ArrowLeftIcon weight="bold" />
            </ToolBtn>
            <ToolBtn label="Forward" disabled={nav.idx >= nav.stack.length - 1} onClick={() => step(1)}>
              <ArrowRightIcon weight="bold" />
            </ToolBtn>
            <ToolBtn label="Reload" disabled={!current} onClick={() => (sfx.tab(), setReloadKey((k) => k + 1))}>
              <ArrowClockwiseIcon weight="bold" />
            </ToolBtn>
            <ToolBtn label="Start page" disabled={!current} onClick={() => (setNav((n) => ({ ...n, idx: -1 })), setInput(''))}>
              <HouseIcon weight="fill" />
            </ToolBtn>
          </span>
          <input aria-label="Search or type a web address" className="field min-w-[180px] flex-1" placeholder={`Search ${engineById(engine).name} or type a web address`} value={input} onChange={(e) => setInput(e.target.value)} onFocus={(e) => e.target.select()} />
          <select aria-label="Search engine" className="field w-auto" value={engine} onChange={(e) => setEngine(e.target.value)}>
            {ENGINES.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-arcade btn-green">
            <MagnifyingGlassIcon weight="bold" /> Go
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-2 py-1.5 text-[0.82rem]">
          {proxy ? (
            <label className="flex cursor-pointer items-center gap-1.5 font-bold">
              <input type="checkbox" checked={viaProxy} onChange={(e) => setViaProxy(e.target.checked)} />
              <ShieldCheckIcon weight="fill" className="text-mint" /> Route through “{proxy.name}”
            </label>
          ) : (
            <span className="flex items-center gap-1 text-muted">
              <ShieldCheckIcon weight="bold" />
              {proxyStatus === 'checking' ? 'Checking your proxy…' : 'Direct connection (no proxy).'}{' '}
              <Link to="/proxy" className="link font-bold">
                Set up a proxy
              </Link>
            </span>
          )}
          <span className="flex items-center gap-1 text-muted sm:ml-auto">
            <InfoIcon weight="fill" /> Searches and pages open right here. Sites that refuse to be shown inside other websites get an “open in new tab” button.
          </span>
        </div>
        {toast && (
          <div className="flex items-center gap-2 border-t border-[#d9a400] bg-[#fff8d6] px-2 py-1.5 text-[0.88rem] font-bold text-[#3a2a00]" role="status">
            {toast}
            <button className="ml-auto p-0.5 hover:bg-black/10" aria-label="Dismiss" onClick={() => setToast('')}>
              <XIcon weight="bold" />
            </button>
          </div>
        )}
      </Box>

      {current && (
        <div ref={viewerRef} className="scroll-mt-12">
          <Box
            title={current.kind === 'results' ? `Search results: “${current.q}”` : current.kind === 'wiki' ? `${current.title} · Wikipedia` : hostOf(current.url)}
            icon={current.kind === 'results' ? <MagnifyingGlassIcon weight="bold" /> : current.kind === 'wiki' ? <BookOpenIcon weight="fill" /> : <GlobeIcon weight="fill" />}
            tone="navy"
            bodyClass=""
            action={
              <button className="btn-arcade btn-cream btn-sm" onClick={() => newTab(pageExternalUrl(current, engine))} title="Open this page in a new browser tab">
                <ArrowSquareOutIcon weight="bold" /> New tab
              </button>
            }
          >
            {current.kind === 'results' && <SearchResults key={`${current.q}-${reloadKey}`} q={current.q} engine={engine} onOpen={openUrl} onNewTab={newTab} />}
            {current.kind === 'wiki' && <WikiReader key={`${current.title}-${reloadKey}`} title={current.title} onWiki={(t) => (pushHistory({ url: pageExternalUrl({ kind: 'wiki', title: t }, engine), title: `${t} - Wikipedia`, viaProxy: false }), show({ kind: 'wiki', title: t }))} onOpen={(u) => openUrl(u)} />}
            {current.kind === 'site' && <SiteFrame url={current.url} proxied={current.proxied} reloadKey={reloadKey} onNewTab={newTab} />}
          </Box>
        </div>
      )}

      <div className="grid gap-2.5 lg:grid-cols-[1.4fr_1fr]">
        <Box
          title="Bookmarks"
          icon={<BookmarkSimpleIcon weight="fill" />}
          tone="red"
          action={
            <button className="btn-arcade btn-gold btn-sm" onClick={() => setEditing('new')}>
              <PlusIcon weight="bold" /> Add
            </button>
          }
        >
          {bookmarks.length ? (
            <ul className="grid gap-1.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))' }}>
              {bookmarks.map((b) => (
                <li key={b.id} className="group relative border border-line bg-alt">
                  <button onClick={() => openUrl(b.url, b.title)} className="flex w-full items-center gap-2 p-1.5 text-left hover:bg-gold/30" title={b.url}>
                    <span className="grid h-7 w-7 shrink-0 place-items-center border border-black/40 text-[0.92rem] font-bold text-white" style={{ background: avatarColor(b.title) }}>
                      {b.title[0]?.toUpperCase()}
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="link block truncate text-[0.85rem] font-bold">{b.title}</span>
                      <span className="block truncate text-[0.72rem] text-muted">{hostOf(b.url)}</span>
                    </span>
                  </button>
                  <span className="absolute right-0.5 top-0.5 flex gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    <button className="border border-line bg-box p-0.5 hover:bg-gold" aria-label={`Edit ${b.title}`} onClick={() => setEditing(b)}>
                      <PencilSimpleIcon weight="bold" size={11} />
                    </button>
                    <button className="border border-line bg-box p-0.5 hover:bg-red hover:text-white" aria-label={`Delete ${b.title}`} onClick={() => removeBookmark(b.id)}>
                      <TrashIcon weight="bold" size={11} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No bookmarks."
              message="Add your favorite sites for one-click access."
              action={
                <button className="btn-arcade btn-sm" onClick={resetBookmarks}>
                  Restore the defaults
                </button>
              }
            />
          )}
        </Box>

        <Box
          title="History"
          icon={<ClockCounterClockwiseIcon weight="bold" />}
          tone="navy"
          bodyClass="p-1"
          action={
            history.length > 0 && (
              <button className="btn-arcade btn-cream btn-sm" onClick={clearHistory}>
                Clear
              </button>
            )
          }
        >
          {history.length ? (
            <ul className="rows">
              {history.slice(0, 15).map((h) => (
                <li key={h.at} className="group flex items-center gap-1.5 px-1.5 py-1">
                  <button className="min-w-0 flex-1 text-left" onClick={() => (h.title.startsWith('Search: ') ? search(h.title.slice(8)) : openUrl(h.url, h.title))}>
                    <span className="link block truncate text-[0.85rem] font-bold">{h.title}</span>
                    <span className="block truncate text-[0.72rem] text-muted">
                      {hostOf(h.url)} · {timeAgo(h.at)}
                      {h.viaProxy && ' · via proxy'}
                    </span>
                  </button>
                  <button className="p-0.5 text-muted hover:bg-red hover:text-white" aria-label={`Remove ${h.title} from history`} onClick={() => removeHistory(h.at)}>
                    <XIcon weight="bold" size={11} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-1.5">
              <EmptyState title="Nothing yet." message="Sites and searches you open show up here. The list stays on this computer." mood="wink" />
            </div>
          )}
        </Box>
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'New bookmark' : 'Edit bookmark'}>
        {editing !== null && (
          <BookmarkForm
            initial={editing === 'new' ? undefined : editing}
            onCancel={() => setEditing(null)}
            onSave={(b) => {
              if (editing === 'new') addBookmark(b)
              else updateBookmark(editing.id, b)
              setEditing(null)
              sfx.pop()
            }}
          />
        )}
      </Modal>
    </div>
  )
}
