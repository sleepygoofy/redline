import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uid } from '../lib/util'

export interface Bookmark {
  id: string
  title: string
  url: string
}
export interface HistoryEntry {
  url: string
  title: string
  at: number
  viaProxy: boolean
}

export const DEFAULT_BOOKMARKS: Bookmark[] = [
  { id: 'wiki', title: 'Wikipedia', url: 'https://www.wikipedia.org/' },
  { id: 'archive', title: 'Internet Archive', url: 'https://archive.org/' },
  { id: 'khan', title: 'Khan Academy', url: 'https://www.khanacademy.org/' },
  { id: 'nasa', title: 'NASA', url: 'https://www.nasa.gov/' },
  { id: 'scratch', title: 'Scratch', url: 'https://scratch.mit.edu/' },
  { id: 'osm', title: 'OpenStreetMap', url: 'https://www.openstreetmap.org/' },
]

interface BrowserState {
  engine: string
  bookmarks: Bookmark[]
  history: HistoryEntry[]
  setEngine: (id: string) => void
  addBookmark: (b: Omit<Bookmark, 'id'>) => void
  updateBookmark: (id: string, b: Partial<Omit<Bookmark, 'id'>>) => void
  removeBookmark: (id: string) => void
  pushHistory: (e: Omit<HistoryEntry, 'at'>) => void
  removeHistory: (at: number) => void
  clearHistory: () => void
  resetBookmarks: () => void
}

export const useBrowser = create<BrowserState>()(
  persist(
    (set) => ({
      engine: 'duckduckgo',
      bookmarks: DEFAULT_BOOKMARKS,
      history: [],
      setEngine: (engine) => set({ engine }),
      addBookmark: (b) => set((s) => ({ bookmarks: [...s.bookmarks, { ...b, id: uid() }] })),
      updateBookmark: (id, b) => set((s) => ({ bookmarks: s.bookmarks.map((x) => (x.id === id ? { ...x, ...b } : x)) })),
      removeBookmark: (id) => set((s) => ({ bookmarks: s.bookmarks.filter((x) => x.id !== id) })),
      pushHistory: (e) => set((s) => ({ history: [{ ...e, at: Date.now() }, ...s.history].slice(0, 50) })),
      removeHistory: (at) => set((s) => ({ history: s.history.filter((h) => h.at !== at) })),
      clearHistory: () => set({ history: [] }),
      resetBookmarks: () => set({ bookmarks: DEFAULT_BOOKMARKS }),
    }),
    { name: 'redline.browser', version: 1 },
  ),
)
