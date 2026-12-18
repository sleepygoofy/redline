import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { EmbedGame } from '../data/games'

export interface RecentPlay {
  id: string
  at: number
}

interface LibraryState {
  favorites: string[]
  recent: RecentPlay[]
  plays: Record<string, number>
  highScores: Record<string, number>
  /** Games found in the live catalog, remembered so recents and favorites keep working. */
  external: Record<string, EmbedGame>
  rememberExternal: (g: EmbedGame) => void
  toggleFavorite: (id: string) => void
  recordPlay: (id: string) => void
  submitScore: (id: string, score: number) => boolean
  clearRecent: () => void
  clearScores: () => void
  clearFavorites: () => void
}

export const useLibrary = create<LibraryState>()(
  persist(
    (set, get) => ({
      favorites: [],
      recent: [],
      plays: {},
      highScores: {},
      external: {},
      rememberExternal: (g) => set((s) => (s.external[g.id] ? s : { external: { ...s.external, [g.id]: g } })),
      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [id, ...s.favorites],
        })),
      recordPlay: (id) =>
        set((s) => ({
          recent: [{ id, at: Date.now() }, ...s.recent.filter((r) => r.id !== id)].slice(0, 12),
          plays: { ...s.plays, [id]: (s.plays[id] ?? 0) + 1 },
        })),
      submitScore: (id, score) => {
        const best = get().highScores[id] ?? 0
        if (score > best) {
          set((s) => ({ highScores: { ...s.highScores, [id]: score } }))
          return true
        }
        return false
      },
      clearRecent: () => set({ recent: [] }),
      clearScores: () => set({ highScores: {} }),
      clearFavorites: () => set({ favorites: [] }),
    }),
    { name: 'redline.library', version: 1 },
  ),
)
