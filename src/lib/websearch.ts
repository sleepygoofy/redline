/**
 * In-site search for the REDLINE browser.
 *
 * DuckDuckGo, Google, Bing (mostly), Brave etc. refuse to be shown inside other websites and
 * offer no free web-results API, so REDLINE can't show their full results page without a proxy.
 * What *is* open to any website (CORS: *):
 *   - DuckDuckGo Instant Answers (api.duckduckgo.com): summaries, definitions, related topics
 *   - Wikipedia's search + article APIs
 * REDLINE builds its own results page from those, and can display Wikipedia articles itself.
 */

export interface WebResult {
  title: string
  url: string
  snippet: string
  source: 'DuckDuckGo' | 'Wikipedia'
  /** a Wikipedia article title, so it can open in the built-in reader */
  wiki?: string
}

export interface InstantAnswer {
  heading: string
  text: string
  url: string
  source: string
  image?: string
  answer?: string
}

const strip = (html: string) => {
  const d = new DOMParser().parseFromString(html, 'text/html')
  return (d.body.textContent ?? '').replace(/\s+/g, ' ').trim()
}

export async function instantAnswer(q: string, signal?: AbortSignal): Promise<{ answer: InstantAnswer | null; related: WebResult[] }> {
  const res = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1&t=redline`, { signal })
  if (!res.ok) throw new Error(`DuckDuckGo answered HTTP ${res.status}`)
  const j = await res.json()
  const text: string = j.AbstractText || j.Definition || ''
  const answer: InstantAnswer | null =
    text || j.Answer
      ? {
          heading: j.Heading || q,
          text,
          url: j.AbstractURL || j.DefinitionURL || '',
          source: j.AbstractSource || j.DefinitionSource || 'DuckDuckGo',
          image: j.Image ? (j.Image.startsWith('http') ? j.Image : `https://duckduckgo.com${j.Image}`) : undefined,
          answer: typeof j.Answer === 'string' ? strip(j.Answer) : undefined,
        }
      : null
  const flat: Array<{ Text?: string; FirstURL?: string; Topics?: unknown[] }> = []
  for (const t of j.RelatedTopics ?? []) (t.Topics ? flat.push(...t.Topics) : flat.push(t))
  for (const t of j.Results ?? []) flat.unshift(t)
  const related = flat
    .filter((t) => t.Text && t.FirstURL)
    .slice(0, 8)
    .map((t) => {
      const title = t.Text!.split(' - ')[0]
      return { title, url: t.FirstURL!, snippet: t.Text!, source: 'DuckDuckGo' as const }
    })
  return { answer, related }
}

export async function wikiSearch(q: string, signal?: AbortSignal): Promise<WebResult[]> {
  const res = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=10&format=json&origin=*`, { signal })
  if (!res.ok) throw new Error(`Wikipedia answered HTTP ${res.status}`)
  const j = await res.json()
  return (j.query?.search ?? []).map((r: { title: string; snippet: string }) => ({
    title: r.title,
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(r.title.replace(/ /g, '_'))}`,
    snippet: strip(r.snippet),
    source: 'Wikipedia' as const,
    wiki: r.title,
  }))
}

/* ---------- Wikipedia reader ---------- */

const KEEP = new Set(['P', 'H2', 'H3', 'H4', 'H5', 'UL', 'OL', 'LI', 'B', 'STRONG', 'I', 'EM', 'A', 'IMG', 'FIGURE', 'FIGCAPTION', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'CAPTION', 'BLOCKQUOTE', 'DL', 'DT', 'DD', 'SPAN', 'DIV', 'SECTION', 'BR', 'SUB', 'SUP', 'CODE', 'PRE', 'ABBR', 'SMALL'])
const DROP_CLASS = /navbox|mw-ref|reference|mw-editsection|metadata|ambox|sistersitebox|noprint|hatnote|shortdescription|mw-empty-elt/

/**
 * Turns Wikipedia's article HTML into a safe fragment: an allow-list of tags, only href/src/alt and
 * table-span attributes survive, no scripts, styles or event handlers. Article links become
 * data-wiki links the reader handles itself; other links are marked data-ext.
 */
function sanitizeArticle(html: string): string {
  const src = new DOMParser().parseFromString(html, 'text/html')
  const out = document.implementation.createHTMLDocument('')
  const walk = (node: Node, into: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        into.appendChild(out.createTextNode(child.textContent ?? ''))
        continue
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue
      const el = child as Element
      if (DROP_CLASS.test(el.getAttribute('class') ?? '') || el.getAttribute('typeof')?.includes('mw:Extension/ref')) continue
      if (!KEEP.has(el.tagName)) {
        // unknown wrappers: keep their text content, drop the element
        if (!['SCRIPT', 'STYLE', 'LINK', 'META', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON', 'SVG', 'MATH', 'NOSCRIPT', 'TEMPLATE', 'AUDIO', 'VIDEO'].includes(el.tagName)) walk(el, into)
        continue
      }
      const copy = out.createElement(el.tagName.toLowerCase())
      if (el.tagName === 'A') {
        const href = el.getAttribute('href') ?? ''
        if (href.startsWith('./')) {
          const title = decodeURIComponent(href.slice(2).split('#')[0]).replace(/_/g, ' ')
          if (title && !title.includes(':')) copy.setAttribute('data-wiki', title)
          copy.setAttribute('href', `https://en.wikipedia.org/wiki/${href.slice(2)}`)
        } else if (/^https?:\/\//i.test(href) || href.startsWith('//')) {
          const abs = href.startsWith('//') ? 'https:' + href : href
          copy.setAttribute('href', abs)
          copy.setAttribute('data-ext', '1')
        }
      } else if (el.tagName === 'IMG') {
        let s = el.getAttribute('src') ?? ''
        if (s.startsWith('//')) s = 'https:' + s
        if (!/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(s)) continue
        copy.setAttribute('src', s)
        copy.setAttribute('alt', el.getAttribute('alt') ?? '')
        copy.setAttribute('loading', 'lazy')
        for (const a of ['width', 'height']) if (/^\d+$/.test(el.getAttribute(a) ?? '')) copy.setAttribute(a, el.getAttribute(a)!)
      } else if (el.tagName === 'TD' || el.tagName === 'TH') {
        for (const a of ['colspan', 'rowspan']) if (/^\d+$/.test(el.getAttribute(a) ?? '')) copy.setAttribute(a, el.getAttribute(a)!)
      } else if (el.tagName === 'TABLE' && /infobox/.test(el.getAttribute('class') ?? '')) {
        copy.setAttribute('class', 'infobox')
      }
      walk(el, copy)
      into.appendChild(copy)
    }
  }
  walk(src.body, out.body)
  return out.body.innerHTML
}

export interface WikiArticle {
  title: string
  html: string
  url: string
}

export async function wikiArticle(title: string, signal?: AbortSignal): Promise<WikiArticle> {
  const slug = encodeURIComponent(title.replace(/ /g, '_'))
  const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/html/${slug}?redirect=true`, { signal })
  if (res.status === 404) throw new Error(`Wikipedia has no article called “${title}”.`)
  if (!res.ok) throw new Error(`Wikipedia answered HTTP ${res.status}`)
  const raw = await res.text()
  const realTitle = new DOMParser().parseFromString(raw, 'text/html').querySelector('title')?.textContent || title
  return { title: realTitle, html: sanitizeArticle(raw), url: `https://en.wikipedia.org/wiki/${slug}` }
}

/** Wikipedia article title from a Wikipedia URL, if it is one. */
export function wikiTitleOf(url: string): string | null {
  try {
    const u = new URL(url)
    if (!/(^|\.)wikipedia\.org$/.test(u.hostname)) return null
    if (u.hostname === 'www.wikipedia.org' || u.hostname === 'wikipedia.org') return 'Main Page'
    if (!u.hostname.startsWith('en.')) return null
    const m = u.pathname.match(/^\/wiki\/(.+)$/)
    return m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : null
  } catch {
    return null
  }
}

/** DuckDuckGo topic links (duckduckgo.com/Some_Topic) are really searches. */
export function ddgTopicQuery(url: string): string | null {
  try {
    const u = new URL(url)
    if (!/(^|\.)duckduckgo\.com$/.test(u.hostname)) return null
    if (u.searchParams.get('q')) return u.searchParams.get('q')
    if (u.pathname === '/' || u.pathname.includes('.')) return null
    // topic pages look like /Some_Topic, category pages like /c/Some_Category
    return decodeURIComponent(u.pathname.replace(/^\/(c\/)?/, '')).replace(/_/g, ' ')
  } catch {
    return null
  }
}

/*
 * Sites checked to send X-Frame-Options / CSP frame-ancestors that forbid other websites from
 * showing them. Anything not listed is tried in the built-in viewer.
 */
const BLOCKS_FRAMING = [
  'duckduckgo.com', 'google.com', 'brave.com', 'startpage.com', 'ecosia.org', 'youtube.com', 'youtu.be', 'github.com', 'reddit.com', 'twitch.tv', 'soundcloud.com', 'tiktok.com',
  'nasa.gov', 'scratch.mit.edu', 'openstreetmap.org', 'wikipedia.org', 'facebook.com', 'instagram.com', 'x.com', 'twitter.com', 'amazon.com', 'netflix.com', 'discord.com', 'spotify.com', 'roblox.com', 'linkedin.com',
]
export function blocksFraming(url: string): boolean {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '')
    return BLOCKS_FRAMING.some((d) => h === d || h.endsWith('.' + d))
  } catch {
    return false
  }
}
