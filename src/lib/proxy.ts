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

export function healthUrlFor(cfg: Pick<ProxyConfig, 'endpoint' | 'healthUrl'>): string {
  if (cfg.healthUrl.trim()) return cfg.healthUrl.trim()
  return new URL(cfg.endpoint.trim().replace(/\{(url|encoded)\}/g, 'x')).origin + '/'
}

export function buildProxiedUrl(cfg: Pick<ProxyConfig, 'kind' | 'endpoint'>, target: string): string {
  const endpoint = cfg.endpoint.trim()
  if (cfg.kind === 'template') {
    return endpoint.replaceAll('{encoded}', encodeURIComponent(target)).replaceAll('{url}', target)
  }
  return endpoint + target
}

/** Pings the proxy. Never reports success unless the server actually answered. */
export async function checkEndpoint(cfg: ProxyConfig, timeoutMs = 8000): Promise<HealthResult> {
  const at = Date.now()
  const problem = validateConfig(cfg)
  if (problem) return { ok: false, level: 'failed', ms: 0, at, url: cfg.endpoint, message: problem }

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
