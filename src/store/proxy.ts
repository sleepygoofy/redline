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

export const useProxy = create<ProxyState>()(
  persist(
    (set, get) => ({
      configs: [],
      activeId: null,
      wantConnected: false,
      status: 'disconnected',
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
        set((s) => ({
          configs: s.configs.filter((x) => x.id !== id),
          ...(s.activeId === id ? { activeId: null, status: 'disconnected' as const, wantConnected: false, last: null } : {}),
        })),
      connect: async (id) => {
        const cfg = get().configs.find((x) => x.id === id)
        if (!cfg) return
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
      version: 1,
      // Connection status is never persisted: it must be re-verified after every reload.
      partialize: (s) => ({ configs: s.configs, activeId: s.activeId, wantConnected: s.wantConnected }),
    },
  ),
)

/** The active proxy config, but only when its connection has been verified. */
export function useVerifiedProxy(): ProxyConfig | null {
  return useProxy((s) => (s.status === 'connected' ? (s.configs.find((c) => c.id === s.activeId) ?? null) : null))
}
