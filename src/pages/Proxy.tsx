import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowClockwiseIcon, FloppyDiskIcon, PencilSimpleIcon, PlugIcon, PlugsConnectedIcon, TrashIcon, WarningIcon, CheckCircleIcon, InfoIcon, LinkIcon, ShieldCheckIcon, ListIcon, QuestionIcon } from '../components/art/icons'
import { isBuiltIn, useProxy, type ProxyConfig, type ProxyKind } from '../store/proxy'
import { buildProxiedUrl, healthUrlFor, validateConfig } from '../lib/proxy'
import { timeAgo } from '../lib/util'
import { Riff } from '../components/art/Riff'
import { Box, Columns, Crumbs } from '../components/ui/Box'
import { EmptyState } from '../components/ui/States'
import { sfx } from '../lib/sound'

const KINDS: Array<{ id: ProxyKind; name: string; blurb: string; example: string }> = [
  { id: 'scramjet', name: 'Scramjet server', blurb: 'Your own copy of the REDLINE proxy server (the proxy/ folder of the REDLINE repo, built on Scramjet). Enter just its address.', example: 'https://redline-proxy.onrender.com' },
  { id: 'template', name: 'URL template', blurb: 'The destination goes into a placeholder: {url} as-is or {encoded} URL-encoded. Fits most self-hosted web proxies and gateways.', example: 'https://proxy.example.com/browse?url={encoded}' },
  { id: 'prefix', name: 'Path prefix', blurb: 'The destination is stuck onto the end of the endpoint. Fits proxies that take the target in the path.', example: 'https://proxy.example.com/fetch/' },
]

const EMPTY: Omit<ProxyConfig, 'id'> = { name: '', kind: 'scramjet', endpoint: '', healthUrl: '', notes: '' }

const TROUBLE = [
  ['It says “Could not reach the server”', 'Check the address for typos, make sure the proxy is running, and try opening its health-check URL directly in a new tab. If that fails too, the server is down or your network is blocking it.'],
  ['It says “mixed content”', 'REDLINE is served over HTTPS, and browsers block calls from secure pages to plain http:// servers. Put your proxy behind HTTPS (for example with a reverse proxy and a free TLS certificate).'],
  ['It’s online but “status hidden”', 'The server answered, but it doesn’t send CORS headers, so the browser hides the HTTP status from REDLINE. Things may still work: open a page through it to be sure. To get a full check, add Access-Control-Allow-Origin to your health-check endpoint.'],
  ['Pages open but look broken', 'Your proxy may not rewrite links, scripts or cookies for the sites you visit. That depends on the proxy software, not REDLINE. Check its docs, or try the other endpoint style.'],
  ['It worked yesterday but not today', 'Connection status is re-checked every time you load REDLINE, so a red light means it failed just now. Press Re-test once the server is back.'],
  [
    'How do I set up the Scramjet server?',
    'The REDLINE repo has a proxy/ folder: a Node server built on Mercury Workshop’s Scramjet. It needs a host that runs Node with WebSockets (Render, Railway, Fly.io, a VPS); REDLINE’s own hosting can’t run it. On Render, choose New → Blueprint and pick the REDLINE repo: render.yaml sets everything up. Then add it here as a “Scramjet server” with its https:// address. Set ALLOWED_ORIGINS on the server to the sites allowed to use it (REDLINE’s address is already included).',
  ],
  ['Scramjet says the relay didn’t connect', 'Scramjet carries traffic over a WebSocket. Some networks block WebSockets, and the server also refuses sites that aren’t in its ALLOWED_ORIGINS setting. Add this site’s address there and redeploy.'],
  ['Will every website work through my proxy?', 'No. Sites with heavy logins, CAPTCHAs, video DRM or strict bot checks often break behind any web proxy. REDLINE shows you whatever your proxy returns and never claims a page loaded when it didn’t.'],
  ['Can REDLINE change my device’s proxy settings?', 'No. Web pages aren’t allowed to change browser or system network settings. REDLINE only routes links you open from its Browser page through the web proxy you configure here.'],
]

function StatusLamp() {
  const { status, last, configs, activeId } = useProxy()
  const active = configs.find((c) => c.id === activeId)
  const lamp = { disconnected: '#7a7f95', checking: '#ffc21a', connected: '#3fdc5a', error: '#ff3b3b' }[status]
  const title = {
    disconnected: 'Not connected',
    checking: 'Checking connection…',
    connected: last?.level === 'verified' ? 'Connected' : 'Online (status hidden)',
    error: 'Connection failed',
  }[status]
  return (
    <div className="flex items-start gap-3">
      <div className="relative mr-3 shrink-0">
        <span
          className={`block h-12 w-12 rounded-full border-2 border-[#333] ${status === 'checking' ? 'anim-blink' : ''}`}
          style={{ background: `radial-gradient(circle at 35% 30%, #fff 0 8%, ${lamp} 30%, #000 140%)`, boxShadow: status === 'disconnected' ? 'none' : `0 0 10px ${lamp}` }}
          aria-hidden
        />
        <Riff pose="head" mood={status === 'connected' ? 'grin' : status === 'error' ? 'dizzy' : status === 'checking' ? 'wow' : 'sly'} className="riff-opt absolute -bottom-3 -right-4 h-8 w-8" />
      </div>
      <div className="min-w-0" role="status" aria-live="polite">
        <p className="font-display text-[1.35rem] leading-tight" style={{ color: status === 'connected' ? '#2f8f2f' : status === 'error' ? '#d81f27' : undefined }}>
          {title}
        </p>
        {active && status !== 'disconnected' && <p className="text-[0.88rem]">Using “{active.name}”</p>}
        {last && status !== 'checking' && status !== 'disconnected' && (
          <p className="mt-0.5 max-w-xl text-[0.82rem] text-muted">
            {last.message} {last.status ? `HTTP ${last.status}.` : ''} {last.ms ? `${last.ms} ms.` : ''} Checked {timeAgo(last.at)} at {last.url}.
          </p>
        )}
        {status === 'disconnected' && <p className="text-[0.88rem] text-muted">Links from the Browser page open directly. Connect a saved proxy to route them through it.</p>}
      </div>
    </div>
  )
}

function ConfigForm({ initial, onDone }: { initial: Omit<ProxyConfig, 'id'> & { id?: string }; onDone: (id: string | null) => void }) {
  const save = useProxy((s) => s.saveConfig)
  const [cfg, setCfg] = useState(initial)
  const [touched, setTouched] = useState(false)
  const problem = validateConfig(cfg)
  const kind = KINDS.find((k) => k.id === cfg.kind)!
  let preview = ''
  let health = ''
  if (!problem) {
    preview = buildProxiedUrl(cfg, 'https://example.com/')
    health = healthUrlFor(cfg)
  }
  const set = (patch: Partial<typeof cfg>) => setCfg((c) => ({ ...c, ...patch }))

  return (
    <form
      className="space-y-2.5 text-[0.92rem]"
      onSubmit={(e) => {
        e.preventDefault()
        setTouched(true)
        if (problem || !cfg.name.trim()) return
        const id = save({ ...cfg, name: cfg.name.trim(), endpoint: cfg.endpoint.trim(), healthUrl: cfg.healthUrl.trim() })
        sfx.pop()
        onDone(id)
      }}
    >
      <fieldset className="border border-line p-2">
        <legend className="px-1 text-[0.85rem] font-bold">Proxy type</legend>
        <div className="space-y-1.5">
          {KINDS.map((k) => (
            <label key={k.id} className="flex cursor-pointer items-start gap-2">
              <input type="radio" name="kind" value={k.id} checked={cfg.kind === k.id} onChange={() => set({ kind: k.id })} className="mt-1" />
              <span>
                <b>{k.name}</b>
                <span className="block text-[0.82rem] text-muted">{k.blurb}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="font-bold">Name:</span>
        <input className="field mt-0.5" value={cfg.name} onChange={(e) => set({ name: e.target.value })} placeholder="School gateway" />
        {touched && !cfg.name.trim() && <span className="text-[0.85rem] font-bold text-red">Give it a name.</span>}
      </label>
      <label className="block">
        <span className="font-bold">Endpoint:</span>
        <input className="field mt-0.5 font-mono" value={cfg.endpoint} onChange={(e) => set({ endpoint: e.target.value })} placeholder={kind.example} spellCheck={false} />
      </label>
      <label className="block">
        <span className="font-bold">Health-check URL</span> <span className="text-muted">(optional)</span>
        <input className="field mt-0.5 font-mono" value={cfg.healthUrl} onChange={(e) => set({ healthUrl: e.target.value })} placeholder="Defaults to the endpoint’s home page" spellCheck={false} />
      </label>
      <label className="block">
        <span className="font-bold">Notes</span> <span className="text-muted">(optional)</span>
        <input className="field mt-0.5" value={cfg.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Who runs it, when to use it…" />
      </label>

      <div className={`border p-2 text-[0.82rem] ${problem && (touched || cfg.endpoint) ? 'border-red bg-red/10' : 'border-line bg-alt'}`}>
        {problem ? (
          (touched || cfg.endpoint) ? (
            <p className="flex gap-1.5 font-bold text-red">
              <WarningIcon weight="fill" className="mt-0.5 shrink-0" /> {problem}
            </p>
          ) : (
            <p className="text-muted">Enter an endpoint to see a preview.</p>
          )
        ) : (
          <div className="space-y-1">
            <p className="flex items-start gap-1.5">
              <LinkIcon weight="bold" className="mt-0.5 shrink-0" />
              <span>
                example.com will open as <code className="break-all bg-box px-1">{preview}</code>
              </span>
            </p>
            <p className="flex items-start gap-1.5">
              <CheckCircleIcon weight="bold" className="mt-0.5 shrink-0" />
              <span>
                Connection checks will ping <code className="break-all bg-box px-1">{health}</code>
              </span>
            </p>
          </div>
        )}
      </div>
      <div className="flex justify-end gap-1.5">
        <button type="button" className="btn-arcade btn-cream" onClick={() => onDone(null)}>
          Cancel
        </button>
        <button type="submit" className="btn-arcade">
          <FloppyDiskIcon weight="bold" /> Save
        </button>
      </div>
    </form>
  )
}

export default function Proxy() {
  const { configs, activeId, status, connect, disconnect, recheck, removeConfig } = useProxy()
  const [editing, setEditing] = useState<(Omit<ProxyConfig, 'id'> & { id?: string }) | null>(configs.length ? null : EMPTY)

  return (
    <>
      <Crumbs trail={[['Home', '/'], ['Proxy']]} />
      <Columns
        rightWidth={300}
        right={
          <Box title={editing?.id ? 'Edit proxy' : 'Add a proxy'} icon={<PlugIcon weight="fill" />} tone="gold">
            {editing ? (
              <ConfigForm
                key={editing.id ?? 'new'}
                initial={editing}
                onDone={(id) => {
                  setEditing(null)
                  if (id && id === activeId && status !== 'disconnected') void connect(id)
                }}
              />
            ) : (
              <div className="space-y-2 text-[0.92rem]">
                <p>Pick a saved proxy to edit, or add a new one.</p>
                <button className="btn-arcade btn-gold" onClick={() => setEditing(EMPTY)}>
                  + New proxy
                </button>
              </div>
            )}
          </Box>
        }
      >
        <Box title="Proxy Connection" h="h1" icon={<ShieldCheckIcon weight="fill" />} tone="navy">
          <p className="mb-2.5 text-[0.88rem]">
            Route sites you open from the{' '}
            <Link to="/browser" className="link font-bold">
              Browser
            </Link>{' '}
            through the built-in REDLINE Proxy (it’s on by default), or through another web proxy you run or are allowed to use. REDLINE tests the connection on every visit and never pretends it’s working.
          </p>
          <div className="border border-line bg-alt p-2.5">
            <StatusLamp />
            <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-dotted border-line pt-2">
              {status === 'disconnected' || !activeId ? (
                <p className="text-[0.85rem] text-muted">{configs.length ? 'Pick a saved proxy below and press Connect.' : 'Add a proxy to get started.'}</p>
              ) : (
                <>
                  <button className="btn-arcade btn-gold btn-sm" onClick={() => void recheck()} disabled={status === 'checking'}>
                    <ArrowClockwiseIcon weight="bold" /> Test again
                  </button>
                  <button className="btn-arcade btn-cream btn-sm" onClick={() => (sfx.click(), disconnect())}>
                    <PlugIcon weight="bold" /> Disconnect
                  </button>
                </>
              )}
            </div>
          </div>
        </Box>

        <Box
          title="Saved Proxies"
          icon={<ListIcon weight="bold" />}
          tone="red"
          bodyClass={configs.length ? '' : 'box-body'}
          action={
            !editing && (
              <button className="btn-arcade btn-gold btn-sm" onClick={() => setEditing(EMPTY)}>
                + New
              </button>
            )
          }
        >
          {configs.length ? (
            <ul className="rows">
              {configs.map((c) => {
                const isActive = c.id === activeId && status !== 'disconnected'
                return (
                  <li key={c.id} className="flex flex-wrap items-start gap-2 px-2 py-1.5">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">
                        {c.name} <span className="text-[0.78rem] font-normal text-muted">({KINDS.find((k) => k.id === c.kind)?.name})</span>
                      </p>
                      <p className="break-all font-mono text-[0.78rem] text-muted">{c.endpoint}</p>
                      {c.notes && <p className="text-[0.82rem] text-muted">{c.notes}</p>}
                    </div>
                    <div className="flex gap-1">
                      {isActive ? (
                        <span className={`badge self-center text-white ${status === 'error' ? 'bg-red' : status === 'checking' ? 'bg-gold-dark' : 'bg-[#2f8f2f]'}`}>{status === 'checking' ? 'Checking' : status === 'error' ? 'Failed' : 'Active'}</span>
                      ) : (
                        <button className="btn-arcade btn-green btn-sm" onClick={() => (sfx.click(), void connect(c.id))}>
                          <PlugsConnectedIcon weight="bold" /> Connect
                        </button>
                      )}
                      {isBuiltIn(c.id) ? (
                        <span className="badge self-center bg-blue text-white">Built in</span>
                      ) : (
                        <>
                          <button className="btn-arcade btn-cream btn-sm" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}>
                            <PencilSimpleIcon weight="bold" />
                          </button>
                          <button className="btn-arcade btn-red btn-sm" aria-label={`Delete ${c.name}`} onClick={() => removeConfig(c.id)}>
                            <TrashIcon weight="bold" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <EmptyState title="No proxies saved." message="Use the form to add your first one. Settings stay on this computer." />
          )}
        </Box>

        <Box title="Help & Troubleshooting" icon={<QuestionIcon weight="fill" />} tone="gray" bodyClass="p-1">
          <div className="rows">
            {TROUBLE.map(([q, a]) => (
              <details key={q} className="group px-2 py-1.5">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[0.92rem] font-bold marker:hidden">
                  <InfoIcon weight="fill" className="shrink-0 text-blue" /> <span className="link">{q}</span>
                </summary>
                <p className="mt-1 pl-5 text-[0.88rem]">{a}</p>
              </details>
            ))}
          </div>
        </Box>
      </Columns>
    </>
  )
}
