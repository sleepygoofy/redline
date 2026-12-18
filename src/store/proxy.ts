import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/util'
import { checkEndpoint, type HealthResult } from '../lib/proxy'

/** scramjet: a REDLINE Scramjet server (the proxy/ folder of the REDLINE repo); endpoint is its base URL. */
export type ProxyKind = 'template' | 'prefix' | 'scramjet'

export interface ProxyConfig {
  id: string
  name: string
  kind: ProxyKind
  /** For "template": a URL containing {url} or {encoded}. For "prefix": a base URL the target is appended to. */
  endpoint: string
  /** Optional URL to ping for the connection check. Defaults to the endpoint's origin. */
  healthUrl: string
  notes: string
}

export type ProxyStatus = 'disconnected' | 'checking' | 'connected' | 'error'

interface ProxyState {
  configs: ProxyConfig[]
  activeId: string | null
  /** Whether the user wants the browser routed through the active proxy (survives reloads). */
  wantConnected: boolean
  status: ProxyStatus
  last: HealthResult | null
  saveConfig: (c: Omit<ProxyConfig, 'id'> & { id?: string }) => string
  removeConfig: (id: string) => void
  connect: (id: string) => Promise<void>
  recheck: () => Promise<void>
  disconnect: () => void
}

/** Built-in proxy every visitor gets: REDLINE's own Scramjet server (proxy/ folder, hosted on Render). */
export const DEFAULT_PROXY: ProxyConfig = {
  id: 'redline',
  name: 'REDLINE Proxy',
  kind: 'scramjet',
  endpoint: 'https://redline-proxy.onrender.com',
  healthUrl: '',
  notes: 'Built in. REDLINE’s own Scramjet server.',
}
export const isBuiltIn = (id: string) => id === DEFAULT_PROXY.id

export const useProxy = create<ProxyState>()(
  persist(
    (set, get) => ({
      configs: [DEFAULT_PROXY],
      activeId: DEFAULT_PROXY.id,
      wantConnected: true,
      // App.tsx checks the built-in proxy on load; until it answers, nothing may go direct.
      status: 'checking',
      last: null,
      saveConfig: (c) => {
        const id = c.id ?? uid()
        set((s) => {
          const exists = s.configs.some((x) => x.id === id)
          const next = { ...c, id }
          return { configs: exists ? s.configs.map((x) => (x.id === id ? next : x)) : [...s.configs, next] }
        })
        return id
      },
      removeConfig: (id) =>
        !isBuiltIn(id) &&
        set((s) => ({
          configs: s.configs.filter((x) => x.id !== id),
          ...(s.activeId === id ? { activeId: null, status: 'disconnected' as const, wantConnected: false, last: null } : {}),
        })),
      connect: async (id) => {
        const cfg = get().configs.find((x) => x.id === id)
        if (!cfg) {
          set({ status: 'disconnected', wantConnected: false, last: null })
          return
        }
        set({ activeId: id, status: 'checking', wantConnected: true })
        const result = await checkEndpoint(cfg)
        if (get().activeId !== id) return
        set({ last: result, status: result.ok ? 'connected' : 'error' })
      },
      recheck: async () => {
        const id = get().activeId
        if (id) await get().connect(id)
      },
      disconnect: () => set({ status: 'disconnected', wantConnected: false, last: null }),
    }),
    {
      name: 'redline.proxy',
      version: 2,
      // Connection status is never persisted: it must be re-verified after every reload.
      // The built-in proxy isn't stored either, so changes to it reach everyone.
      partialize: (s) => ({ configs: s.configs.filter((c) => !isBuiltIn(c.id)), activeId: s.activeId, wantConnected: s.wantConnected }),
      // v1 visitors had no built-in proxy: switch it on for them unless they were using their own.
      migrate: (persisted, version) => {
        const p = (persisted ?? {}) as Partial<Pick<ProxyState, 'configs' | 'activeId' | 'wantConnected'>>
        const saved = { configs: p.configs ?? [], activeId: p.activeId ?? null, wantConnected: p.wantConnected ?? false }
        if (version < 2 && !(saved.activeId && saved.wantConnected)) return { ...saved, activeId: DEFAULT_PROXY.id, wantConnected: true }
        return saved
      },
      // A saved connection starts as "checking" (App.tsx runs the check), so nothing treats it as
      // disconnected and goes direct before the check has had a chance to finish.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ProxyState>
        const merged = { ...current, ...p, configs: [DEFAULT_PROXY, ...(p.configs ?? []).filter((c) => !isBuiltIn(c.id))] }
        return { ...merged, status: merged.wantConnected && merged.activeId ? 'checking' : 'disconnected' }
      },
    },
  ),
)

/** The active proxy config, but only when its connection has been verified. */
export function useVerifiedProxy(): ProxyConfig | null {
  return useProxy((s) => (s.status === 'connected' ? (s.configs.find((c) => c.id === s.activeId) ?? null) : null))
}
