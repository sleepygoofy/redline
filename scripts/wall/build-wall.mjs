// builds src/data/wall.gen.json from a dump of the gamedistribution catalog.
//   node scripts/wall/build-wall.mjs <all.json> <pubs.json>
// all.json  = catalog rows {t,m,c,tag,w,h}  (crawled from catalog.api.gamedistribution.com)
// pubs.json = { md5: company } read off each game's gamedistribution.com page
//
// rules: only studios we trust to own what they upload, and nothing named after
// somebody else's game or character (gd has plenty of "happy wheels" that aren't)
import fs from 'node:fs'

const [allPath, pubsPath] = process.argv.slice(2)
if (!allPath || !pubsPath) throw new Error('usage: build-wall.mjs <all.json> <pubs.json>')
const all = JSON.parse(fs.readFileSync(allPath, 'utf8'))
const pubs = JSON.parse(fs.readFileSync(pubsPath, 'utf8'))

const TRUSTED = new Set([
  'MadPuffers', 'Agame', 'Casual_Azerion_Old', 'Azerion Casual Games', 'Code This Lab srl', 'MarketJS',
  'QkyGames', 'Inlogic Software', 'RHM Interactive', 'Kizi', 'Playtouch', 'Red Eye Production',
  'Novel Games Limited', 'Happylander Ltd', 'New Eich Games', 'BeedoGames', 'Famobi', 'Gamezop',
  'Rumata Lab', 'Onduck Games',
])

// other people's games / characters / brands
const NOT_THEIRS = /minecraft|roblox|mario|sonic|pok[eé]mon|pikachu|among ?us|impostor|granny|freddy|fnaf|five nights|sprunki|skibidi|brainrot|tung tung|huggy|poppy|squid game|spider.?man|batman|barbie|frozen|elsa|disney|marvel|naruto|dragon ball|subway surf|geometry dash|happy wheels|getting over it|fruit ninja|angry birds|cut the rope|plants vs|bendy|hello neighbor|baldi|gta|fortnite|pubg|free fire|brawl stars|clash|candy crush|tetris|pac-?man|flappy|slither|agar|paper\.io|helix jump|crossy road|temple run|stumble guys|fall guys|bluey|peppa|paw patrol|spongebob|shrek|minion|lego|hot wheels|cocomelon|tom and jerry|ben 10|teen titans/i
// keep the wall like a game wall, not a dress-up shop
const OFF = /dress ?up|makeover|make ?up|princess|baby|nail|hair salon|wedding|fashion|coloring|colouring|bff|sexy|kiss|dating|casino|gambl|blood|gore|horror|zombie hunt|slot/i

const CATS = [
  [/racing|driving|car|bike|moto|drift|truck/i, 'Racing'],
  [/sport|football|soccer|basketball|golf|tennis|volley|pool|billiard|bowling/i, 'Sports'],
  [/shoot|battle|fight|action|war|sniper|tank/i, 'Action'],
  [/agility|skill|stickman|parkour|jump|dash/i, 'Skill'],
  [/adventure|escape|platform|robber/i, 'Adventure'],
  [/puzzle|mahjong|match|merge|cards|board|quiz|jigsaw|bubble|word|solitaire|chess|2048|block/i, 'Puzzle'],
]
const category = (g) => CATS.find(([re]) => re.test(`${(g.c ?? []).join(' ')} ${g.t}`))?.[1] ?? 'Arcade'

// names people actually type, so those float to the front
const KNOWN = /moto x3m|vex|random|basketball (stars|legends)|drift boss|eggy car|bob the robber|fireboy|rooftop snipers|stickman|monster truck|tunnel|slope|stack|2048|chess|soccer|snake|bike|cluster|archer|smash|sniper|pool|billiard|mahjong|solitaire|bubble|jump|dash|escape/i

const rows = []
const seen = new Set()
for (const g of all) {
  const pub = pubs[g.m]
  if (!pub || !TRUSTED.has(pub)) continue
  const name = g.t.trim().replace(/\s+/g, ' ')
  const key = name.toLowerCase()
  if (seen.has(key) || NOT_THEIRS.test(name) || OFF.test(`${name} ${(g.c ?? []).join(' ')}`)) continue
  seen.add(key)
  const ratio = g.w && g.h ? Math.round((g.w / g.h) * 100) / 100 : 1.6
  rows.push({ row: [g.m, name, category(g), ratio], known: KNOWN.test(name), pub })
}
// big names first, then deal the rest out by category so one kind doesn't hog the top
const BIG = /moto x3m|vex|fireboy|random|basketball (stars|legends)|drift boss|eggy car|bob the robber|rooftop snipers|stickman/i
const DULL = /bubble|mahjong|solitaire|tripeaks/i
const score = (r) => (BIG.test(r.row[1]) ? 3 : r.known && !DULL.test(r.row[1]) ? 2 : DULL.test(r.row[1]) ? 0 : 1)
rows.sort((a, b) => score(b) - score(a))
const groups = {}
for (const r of rows) (groups[score(r) + r.row[2]] ??= []).push(r)
const dealt = []
for (const lvl of [3, 2, 1, 0]) {
  const piles = Object.entries(groups).filter(([k]) => k.startsWith(String(lvl))).map(([, v]) => v)
  while (piles.some((p) => p.length)) for (const p of piles) if (p.length) dealt.push(p.shift())
}
rows.splice(0, rows.length, ...dealt)
const out = rows.slice(0, 1200).map((r) => r.row)
fs.writeFileSync(new URL('../../src/data/wall.gen.json', import.meta.url), JSON.stringify(out))
const by = {}
for (const r of rows.slice(0, 1200)) by[r.pub] = (by[r.pub] ?? 0) + 1
console.log(out.length, 'games', by)
