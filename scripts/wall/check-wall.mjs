// checks every gamedistribution game on the wall still loads, drops dead ones from wall.gen.json.
//   node scripts/wall/check-wall.mjs
// a removed game answers 200 with an almost empty page, so look at the size, not the status
import fs from 'node:fs'

const file = new URL('../../src/data/wall.gen.json', import.meta.url)
const rows = JSON.parse(fs.readFileSync(file, 'utf8'))
const curated = [...fs.readFileSync(new URL('../../src/data/games.ts', import.meta.url), 'utf8').matchAll(/gd\(\s*'([^']+)',\s*'([0-9a-f]{32})'/g)].map((m) => [m[2], m[1]])

async function alive(md5) {
  for (let t = 0; t < 3; t++) {
    try {
      const page = await fetch(`https://html5.gamedistribution.com/${md5}/`).then(async (r) => (r.ok ? (await r.text()).length : 0))
      return { page: page > 1000 }
    } catch {
      await new Promise((r) => setTimeout(r, 800))
    }
  }
  return { page: false, err: true }
}

const jobs = [...rows.map((r) => [r[0], r[1], 'wall']), ...curated.map(([m, id]) => [m, id, 'curated'])]
const res = new Map()
let i = 0
await Promise.all(
  Array.from({ length: 16 }, async () => {
    while (i < jobs.length) {
      const j = jobs[i++]
      res.set(j[0], await alive(j[0]))
    }
  }),
)
const dead = jobs.filter(([m]) => !res.get(m).page)
fs.writeFileSync(file, JSON.stringify(rows.filter((r) => res.get(r[0]).page)))
console.log(`${jobs.length} checked, ${dead.length} dead`)
for (const d of dead) console.log('dead', d[2], d[1])
