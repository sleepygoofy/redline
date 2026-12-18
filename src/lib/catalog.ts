import type { EmbedGame, GameCategory } from '../data/games'

/** Live GameDistribution catalog: newest HTML5 games licensed for embedding on other sites. */
const CATEGORY_MAP: Array<[RegExp, GameCategory]> = [
  [/racing|driving|car|bike/i, 'Racing'],
  [/sport|football|soccer|basketball|golf/i, 'Sports'],
  [/shoot|battle|fight|action|war/i, 'Action'],
  [/agility|skill|stickman|parkour/i, 'Skill'],
  [/adventure|escape|platform/i, 'Adventure'],
  [/puzzle|mahjong|match|merge|cards|board|quiz|jigsaw|bubble|word/i, 'Puzzle'],
  [/arcade|casual|hypercasual|clicker|\.io/i, 'Arcade'],
]
const BLOCKED = /(sexy|kiss|dating|blood|gore|horror|gun ?shop|casino|gambl)/i

interface RawGame {
  Title: string
  Md5: string
  Description: string
  Instructions: string
  Category: string[]
  Tag: string[]
  Asset: string[]
  Width: number
  Height: number
  Mobile: string | boolean
}

export function mapCategory(cats: string[]): GameCategory {
  const joined = cats.join(' ')
  return CATEGORY_MAP.find(([re]) => re.test(joined))?.[1] ?? 'Arcade'
}

export function externalFromMd5(md5: string, title = 'Discovered game'): EmbedGame {
  return {
    kind: 'embed',
    provider: 'GameDistribution',
    id: `gd-${md5}`,
    title,
    tagline: 'From the GameDistribution catalog',
    description: 'A game from the GameDistribution catalog.',
    category: 'Arcade',
    controls: ['See the in-game instructions'],
    added: new Date().toISOString().slice(0, 10),
    hype: 50,
    embed: `https://html5.gamedistribution.com/${md5}/`,
    thumb: `https://img.gamedistribution.com/${md5}-512x384.jpg`,
    ratio: 16 / 10,
  }
}

export async function fetchCatalog(page: number, amount = 48, signal?: AbortSignal): Promise<EmbedGame[]> {
  const url = `https://catalog.api.gamedistribution.com/api/v2.0/rss/All/?collection=all&categories=All&type=html5&amount=${amount}&page=${page}&format=json`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`The game catalog answered HTTP ${res.status}`)
  const raw: RawGame[] = await res.json()
  if (!Array.isArray(raw)) throw new Error('The game catalog sent something unexpected.')
  return raw
    // Content tags like "No Blood" are safety labels, so they must not trip the filter.
    .filter((g) => g.Md5 && g.Title && !BLOCKED.test(`${g.Title} ${(g.Tag ?? []).filter((t) => !/^no\s/i.test(t)).join(' ')}`))
    .map((g) => {
      const base = externalFromMd5(g.Md5, g.Title.trim())
      const thumb = g.Asset?.find((a) => /512x384/.test(a)) ?? g.Asset?.[0]
      return {
        ...base,
        tagline: g.Description?.split(/(?<=[.!?])\s/)[0]?.slice(0, 90) ?? base.tagline,
        description: g.Description?.slice(0, 600) || base.description,
        controls: g.Instructions ? [g.Instructions.slice(0, 240)] : base.controls,
        category: mapCategory(g.Category ?? []),
        thumb: thumb ?? base.thumb,
        ratio: g.Width && g.Height ? g.Width / g.Height : base.ratio,
      }
    })
}
