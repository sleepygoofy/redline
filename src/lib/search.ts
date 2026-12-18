export interface SearchEngine {
  id: string
  name: string
  url: (q: string) => string
}

export const ENGINES: SearchEngine[] = [
  { id: 'duckduckgo', name: 'DuckDuckGo', url: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}` },
  { id: 'google', name: 'Google', url: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}` },
  { id: 'bing', name: 'Bing', url: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}` },
  { id: 'brave', name: 'Brave Search', url: (q) => `https://search.brave.com/search?q=${encodeURIComponent(q)}` },
  { id: 'startpage', name: 'Startpage', url: (q) => `https://www.startpage.com/do/search?q=${encodeURIComponent(q)}` },
  { id: 'ecosia', name: 'Ecosia', url: (q) => `https://www.ecosia.org/search?q=${encodeURIComponent(q)}` },
  { id: 'wikipedia', name: 'Wikipedia', url: (q) => `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}` },
]

export function engineById(id: string): SearchEngine {
  return ENGINES.find((e) => e.id === id) ?? ENGINES[0]
}

/** Turns address-bar text into a URL: real addresses pass through, anything else becomes a search. */
export function resolveInput(input: string, engineId: string): { url: string; isSearch: boolean } {
  const text = input.trim()
  if (/^https?:\/\//i.test(text)) {
    try {
      return { url: new URL(text).toString(), isSearch: false }
    } catch {
      /* fall through to search */
    }
  }
  const looksLikeHost = !/\s/.test(text) && /^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/.test(text)
  if (looksLikeHost) {
    try {
      return { url: new URL(`https://${text}`).toString(), isSearch: false }
    } catch {
      /* fall through */
    }
  }
  return { url: engineById(engineId).url(text), isSearch: true }
}
