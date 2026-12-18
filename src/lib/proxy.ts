import type { ProxyConfig } from '../store/proxy'

export interface HealthResult {
  ok: boolean
  /** verified: we read a real HTTP status. reachable: the server answered but hid its status (CORS). failed: no answer. */
  level: 'verified' | 'reachable' | 'failed'
  status?: number
  ms: number
  at: number
  url: string
  message: string
}

export function validateConfig(cfg: Pick<ProxyConfig, 'kind' | 'endpoint' | 'healthUrl'>): string | null {
  const endpoint = cfg.endpoint.trim()
  if (!endpoint) return 'Enter the proxy endpoint URL.'
  let parsed: URL
  try {
    parsed = new URL(endpoint.replace(/\{(url|encoded)\}/g, 'x'))
  } catch {
    return 'That endpoint is not a valid URL. It should start with https://'
  }
  if (!/^https?:$/.test(parsed.protocol)) return 'Only http:// and https:// endpoints are supported.'
  if (cfg.kind === 'scramjet' && parsed.protocol === 'http:' && !/^(localhost|127\.0\.0\.1)$/.test(parsed.hostname))
    return 'Scramjet needs HTTPS: browsers only run its service worker on https:// sites (or localhost).'
  if (cfg.kind === 'template' && !/\{(url|encoded)\}/.test(endpoint))
    return 'A template endpoint needs a {url} or {encoded} placeholder where the destination goes.'
  if (typeof location !== 'undefined' && location.protocol === 'https:' && parsed.protocol === 'http:')
    return 'This page is served over HTTPS, so browsers block an http:// proxy (mixed content). Use an https:// endpoint.'
  if (cfg.healthUrl.trim()) {
    try {
      new URL(cfg.healthUrl.trim())
    } catch {
      return 'The health-check URL is not a valid URL.'
    }
  }
  return null
}

export function healthUrlFor(cfg: Pick<ProxyConfig, 'endpoint' | 'healthUrl'> & { kind?: ProxyConfig['kind'] }): string {
  if (cfg.healthUrl.trim()) return cfg.healthUrl.trim()
  const origin = new URL(cfg.endpoint.trim().replace(/\{(url|encoded)\}/g, 'x')).origin
  return cfg.kind === 'scramjet' ? `${origin}/redline/health` : origin + '/'
}

export function buildProxiedUrl(cfg: Pick<ProxyConfig, 'kind' | 'endpoint'>, target: string): string {
  const endpoint = cfg.endpoint.trim()
  // The target goes after "#", so it never reaches the proxy server's request logs.
  if (cfg.kind === 'scramjet') return `${new URL(endpoint).origin}/redline/go#${encodeURIComponent(target)}`
  if (cfg.kind === 'template') {
    return endpoint.replaceAll('{encoded}', encodeURIComponent(target)).replaceAll('{url}', target)
  }
  return endpoint + target
}

/**
 * A Scramjet server is only usable if both halves work: its health page answers as a REDLINE
 * Scramjet server, and a WebSocket to its Wisp relay opens (many networks block WebSockets).
 */
async function checkScramjet(cfg: ProxyConfig, timeoutMs: number): Promise<HealthResult> {
  const at = Date.now()
  const url = healthUrlFor(cfg)
  const started = performance.now()
  const elapsed = () => Math.round(performance.now() - started)
  const fail = (message: string, status?: number): HealthResult => ({ ok: false, level: 'failed', status, ms: elapsed(), at, url, message })

  let info: { service?: string; version?: string; wisp?: string }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { cache: 'no-store', signal: ctrl.signal })
    if (!res.ok) return fail(`The server answered with HTTP ${res.status}. Is this the REDLINE proxy server (the proxy/ folder)?`, res.status)
    info = await res.json().catch(() => ({}))
  } catch (err) {
    return fail(
      (err as Error).name === 'AbortError'
        ? `No answer within ${timeoutMs / 1000} seconds. Free hosting can take up to a minute to wake up: press Re-test in a moment.`
        : 'Could not reach the server. It may be offline, the address may be wrong, or your network may block it.',
    )
  } finally {
    clearTimeout(timer)
  }
  if (info.service !== 'scramjet') return fail('That server answered, but it isn’t a REDLINE Scramjet server: /redline/health is missing.')

  const origin = new URL(url).origin
  const wispUrl = origin.replace(/^http/, 'ws') + (info.wisp ?? '/wisp/')
  const wsOk = await new Promise<boolean>((resolve) => {
    let ws: WebSocket
    try {
      ws = new WebSocket(wispUrl)
    } catch {
      return resolve(false)
    }
    const t = setTimeout(() => (ws.close(), resolve(false)), timeoutMs)
    ws.onopen = () => (clearTimeout(t), ws.close(), resolve(true))
    ws.onerror = () => (clearTimeout(t), resolve(false))
  })
  if (!wsOk)
    return fail(
      `The server is up, but its WebSocket relay (${wispUrl}) didn’t connect. Either your network blocks WebSockets, or this site’s address (${location.origin}) isn’t in the server’s ALLOWED_ORIGINS setting.`,
      200,
    )
  return { ok: true, level: 'verified', status: 200, ms: elapsed(), at, url, message: `Scramjet ${info.version ?? ''} is up and its relay connected.`.replace('  ', ' ') }
}

/** Pings the proxy. Never reports success unless the server actually answered. */
export async function checkEndpoint(cfg: ProxyConfig, timeoutMs = 8000): Promise<HealthResult> {
  const at = Date.now()
  const problem = validateConfig(cfg)
  if (problem) return { ok: false, level: 'failed', ms: 0, at, url: cfg.endpoint, message: problem }

  // Free hosts (like Render's free plan) sleep when idle and take a while to wake up.
  if (cfg.kind === 'scramjet') return checkScramjet(cfg, Math.max(timeoutMs, 30000))

  const url = healthUrlFor(cfg)
  const started = performance.now()
  const attempt = async (mode: RequestMode) => {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), timeoutMs)
    try {
      return await fetch(url, { mode, cache: 'no-store', signal: ctrl.signal, redirect: 'follow' })
    } finally {
      clearTimeout(timer)
    }
  }

  try {
    const res = await attempt('cors')
    const ms = Math.round(performance.now() - started)
    if (res.status >= 500)
      return { ok: false, level: 'failed', status: res.status, ms, at, url, message: `The server answered with an error (HTTP ${res.status}).` }
    return { ok: true, level: 'verified', status: res.status, ms, at, url, message: `Server answered with HTTP ${res.status}.` }
  } catch (err) {
    if ((err as Error).name === 'AbortError')
      return { ok: false, level: 'failed', ms: timeoutMs, at, url, message: `No answer within ${timeoutMs / 1000} seconds.` }
  }

  try {
    await attempt('no-cors')
    const ms = Math.round(performance.now() - started)
    return {
      ok: true,
      level: 'reachable',
      ms,
      at,
      url,
      message: 'The server is online, but its CORS settings hide the HTTP status, so REDLINE cannot confirm the proxy itself works. Try a page through it to be sure.',
    }
  } catch (err) {
    const ms = Math.round(performance.now() - started)
    const timedOut = (err as Error).name === 'AbortError'
    return {
      ok: false,
      level: 'failed',
      ms,
      at,
      url,
      message: timedOut
        ? `No answer within ${timeoutMs / 1000} seconds.`
        : 'Could not reach the server. It may be offline, the address may be wrong, or your network may block it.',
    }
  }
}
