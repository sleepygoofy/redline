/** Internet Archive client: public-domain and openly licensed films, fetched live. */

export interface Film {
  id: string
  title: string
  year?: number
  description?: string
  downloads?: number
}

export interface FilmCategory {
  id: string
  label: string
  query: string
}

const BLOCKED_WORDS = 'sex OR sexual OR sexy OR erotic OR erotica OR nudity OR nude OR nudist OR naked OR molester OR rape OR prostitution OR striptease OR burlesque OR exploitation OR drug OR drugs OR reefer OR marijuana OR narcotic OR madness OR nazi OR concentration OR holocaust OR bloody OR gore OR slaughter OR torture OR adult OR adults'
const SAFE = ` AND mediatype:movies AND -subject:(${BLOCKED_WORDS}) AND -title:(${BLOCKED_WORDS}) AND -description:(nudist OR nudity OR erotic OR molester)`

export const FILM_CATEGORIES: FilmCategory[] = [
  { id: 'all', label: 'Family Picks', query: '(collection:classic_cartoons OR (collection:feature_films AND subject:(comedy OR adventure OR western OR "science fiction" OR animation OR family OR musical OR fantasy)))' },
  { id: 'cartoons', label: 'Cartoons', query: '(collection:classic_cartoons OR (collection:animationandcartoons AND subject:cartoon))' },
  { id: 'animation', label: 'Animation', query: 'collection:animationandcartoons' },
  { id: 'comedy', label: 'Comedy', query: 'collection:feature_films AND subject:comedy' },
  { id: 'scifi', label: 'Sci-Fi', query: 'collection:feature_films AND subject:("science fiction" OR sci-fi)' },
  { id: 'horror', label: 'Spooky', query: 'collection:feature_films AND subject:horror' },
  { id: 'western', label: 'Westerns', query: 'collection:feature_films AND subject:western' },
  { id: 'silent', label: 'Silent Era', query: 'collection:silent_films' },
]

export const FEATURED_FILMS: Film[] = [
  { id: 'superman_the_mechanical_monsters', title: 'Superman: The Mechanical Monsters', year: 1941, description: 'Fleischer Studios’ gorgeous Technicolor Superman short. Giant robots, a mad scientist, and pure golden-age animation.' },
  { id: 'gullivers_travels1939', title: "Gulliver's Travels", year: 1939, description: 'The Fleischer brothers’ animated feature about a shipwrecked sailor who wakes up as a giant in Lilliput.' },
  { id: 'The_General_Buster_Keaton', title: 'The General', year: 1926, description: 'Buster Keaton chases a stolen locomotive in one of the greatest action-comedies ever filmed.' },
  { id: 'his_girl_friday', title: 'His Girl Friday', year: 1940, description: 'Cary Grant and Rosalind Russell trade the fastest dialogue in Hollywood history.' },
  { id: 'POPEYEMeetsSindbadTheSailor1936', title: 'Popeye Meets Sindbad the Sailor', year: 1936, description: 'Fleischer Studios’ first two-reel Technicolor Popeye: giant birds, a two-headed giant and a whole lot of spinach.' },
  { id: 'Sita_Sings_the_Blues', title: 'Sita Sings the Blues', year: 2008, description: 'Nina Paley’s hand-made animated musical, released free for everyone to watch and share.' },
  { id: 'ElephantsDream', title: 'Elephants Dream', year: 2006, description: 'The first open movie from the Blender Foundation: a surreal trip through an endless machine.' },
  { id: 'Sintel', title: 'Sintel', year: 2010, description: 'A young woman searches for her baby dragon in this open-source fantasy short from Blender.' },
  { id: 'ThePhantomoftheOpera', title: 'The Phantom of the Opera', year: 1925, description: 'Lon Chaney’s terrifying silent-era masterpiece beneath the Paris Opera House.' },
  { id: 'plan.-9.-from.-outer.-space.-1957', title: 'Plan 9 from Outer Space', year: 1957, description: 'Ed Wood’s famously wonky sci-fi B-movie. So bad it’s a cult treasure.' },
]

export const thumbOf = (id: string) => `https://archive.org/services/img/${encodeURIComponent(id)}`
export const embedOf = (id: string) => `https://archive.org/embed/${encodeURIComponent(id)}`
export const detailsOf = (id: string) => `https://archive.org/details/${encodeURIComponent(id)}`

export async function searchFilms(opts: { category: string; text: string; page: number; rows?: number; signal?: AbortSignal }) {
  const cat = FILM_CATEGORIES.find((c) => c.id === opts.category) ?? FILM_CATEGORIES[0]
  const words = opts.text.trim().replace(/[()":]/g, ' ').trim()
  const q = `${cat.query}${words ? ` AND title:(${words})` : ''}${SAFE}`
  const params = new URLSearchParams({ q, rows: String(opts.rows ?? 24), page: String(opts.page), output: 'json' })
  ;['identifier', 'title', 'year', 'downloads'].forEach((f) => params.append('fl[]', f))
  params.append('sort[]', 'downloads desc')
  const res = await fetch(`https://archive.org/advancedsearch.php?${params}`, { signal: opts.signal })
  if (!res.ok) throw new Error(`Internet Archive answered HTTP ${res.status}`)
  const json = await res.json()
  const docs: Array<Record<string, unknown>> = json?.response?.docs ?? []
  return {
    total: Number(json?.response?.numFound ?? 0),
    films: docs.map((d) => ({
      id: String(d.identifier),
      title: Array.isArray(d.title) ? String(d.title[0]) : String(d.title ?? d.identifier),
      year: d.year ? Number(d.year) : undefined,
      downloads: d.downloads ? Number(d.downloads) : undefined,
    })) as Film[],
  }
}

export interface FilmMeta {
  id: string
  title: string
  description: string
  year?: string
  creator?: string
  runtime?: string
  licenseurl?: string
}

function stripHtml(s: string): string {
  const doc = new DOMParser().parseFromString(s, 'text/html')
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim()
}

export async function getFilmMeta(id: string, signal?: AbortSignal): Promise<FilmMeta> {
  const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}/metadata`, { signal })
  if (!res.ok) throw new Error(`Internet Archive answered HTTP ${res.status}`)
  const json = await res.json()
  const m = json?.result
  if (!m) throw new Error('That film could not be found on the Internet Archive.')
  const first = (v: unknown) => (Array.isArray(v) ? String(v[0]) : v == null ? undefined : String(v))
  return {
    id,
    title: first(m.title) ?? id,
    description: stripHtml(first(m.description) ?? ''),
    year: first(m.year) ?? first(m.date),
    creator: first(m.creator),
    runtime: first(m.runtime),
    licenseurl: first(m.licenseurl),
  }
}
