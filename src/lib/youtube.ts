export interface Video {
  id: string
  title: string
  channel: string
}

export const thumbOfVideo = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
export const embedOfVideo = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`
export const youtubeSearchUrl = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`

/** Pulls the 11-character video id out of any common YouTube link (watch, youtu.be, shorts, embed). */
export function parseVideoId(input: string): string | null {
  const text = input.trim()
  if (/^[\w-]{11}$/.test(text)) return text
  try {
    const u = new URL(text)
    const host = u.hostname.replace(/^www\.|^m\./, '')
    if (host === 'youtu.be') return u.pathname.slice(1, 12) || null
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      const v = u.searchParams.get('v')
      if (v) return v.slice(0, 11)
      const m = u.pathname.match(/\/(shorts|embed|live|v)\/([\w-]{11})/)
      if (m) return m[2]
    }
  } catch {
    /* not a URL */
  }
  return null
}

/** Real title + channel for a video via YouTube's public oEmbed endpoint (no key needed). */
export async function lookupVideo(id: string, signal?: AbortSignal): Promise<Video> {
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(id))}`, { signal })
  if (!res.ok) throw new Error(res.status === 404 || res.status === 400 ? 'That video is private, removed, or does not exist.' : `YouTube answered HTTP ${res.status}`)
  const j = await res.json()
  return { id, title: j.title, channel: j.author_name }
}

/** In-app search using the YouTube Data API v3. Only used when the user supplies their own key in Settings. */
export async function searchVideos(q: string, apiKey: string, signal?: AbortSignal): Promise<Video[]> {
  const params = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: '18', safeSearch: 'strict', q, key: apiKey })
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, { signal })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(j?.error?.message ?? `YouTube API answered HTTP ${res.status}`)
  const decode = (s: string) => new DOMParser().parseFromString(s, 'text/html').body.textContent ?? s
  return (j.items ?? [])
    .filter((it: any) => it?.id?.videoId)
    .map((it: any) => ({ id: it.id.videoId, title: decode(it.snippet.title), channel: decode(it.snippet.channelTitle) }))
}
