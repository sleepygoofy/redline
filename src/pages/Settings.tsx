import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { DownloadSimpleIcon, TrashIcon, UploadSimpleIcon, ArrowCounterClockwiseIcon, UserIcon, PaletteIcon, FilmStripIcon, SpeakerHighIcon, LayoutIcon, YoutubeLogoIcon, TrophyIcon, FloppyDiskIcon, MonitorIcon } from '../components/art/icons'
import { ACCENTS, useSettings, type MotionPref, type ThemeName, type UiScale } from '../store/settings'
import { useLibrary } from '../store/library'
import { resolveGame } from '../data/games'
import { GameArt } from '../components/art/GameArt'
import { Box, Crumbs, type BoxTone } from '../components/ui/Box'
import { sfx } from '../lib/sound'

function Card({ title, icon, tone = 'gray', children, id }: { title: string; icon: ReactNode; tone?: BoxTone; children: ReactNode; id?: string }) {
  return (
    <Box id={id} title={title} icon={icon} tone={tone} className="scroll-mt-16 break-inside-avoid text-[0.92rem]">
      {children}
    </Box>
  )
}

function Check({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-start gap-2 py-1 ${disabled ? 'opacity-60' : ''}`}>
      <input type="checkbox" className="mt-0.5" checked={checked} disabled={disabled} onChange={(e) => (onChange(e.target.checked), sfx.click())} />
      <span>
        <b>{label}</b>
        {hint && <span className="block text-[0.82rem] text-muted">{hint}</span>}
      </span>
    </label>
  )
}

// ids are old (cream/night/comic) so saved settings keep working. they're all dark now, just different glows
const THEMES: Array<{ id: ThemeName; name: string; site: string; box: string; line: string; blurb: string }> = [
  { id: 'cream', name: 'Teal', site: '#050808', box: '#2fa69b', line: '#1c3b38', blurb: 'The default. Teal glow on black.' },
  { id: 'night', name: 'Ice', site: '#04060a', box: '#5a8cd2', line: '#1d2b40', blurb: 'Colder, blue glow.' },
  { id: 'comic', name: 'Ember', site: '#090706', box: '#c87850', line: '#3a261c', blurb: 'Warm orange glow.' },
]

const MOTION: Array<{ id: MotionPref; name: string; blurb: string }> = [
  { id: 'system', name: 'Follow my computer', blurb: 'Uses your system’s “reduce motion” setting.' },
  { id: 'full', name: 'Full', blurb: 'Rotating banners, bouncing mascot, animated backgrounds.' },
  { id: 'reduced', name: 'Calm', blurb: 'No auto-rotating or moving extras.' },
  { id: 'off', name: 'Off', blurb: 'No animation at all.' },
]

function exportData() {
  const data: Record<string, unknown> = {}
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!
    if (k.startsWith('redline.')) data[k] = JSON.parse(localStorage.getItem(k) ?? 'null')
  }
  const blob = new Blob([JSON.stringify({ app: 'REDLINE', exported: new Date().toISOString(), data }, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `redline-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export default function Settings() {
  const s = useSettings()
  const lib = useLibrary()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [keyDraft, setKeyDraft] = useState(s.youtubeApiKey)
  const loc = useLocation()

  useEffect(() => {
    if (loc.hash) document.getElementById(loc.hash.slice(1))?.scrollIntoView()
  }, [loc.hash])

  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(''), 4000)
    return () => clearTimeout(t)
  }, [msg])

  const scores = Object.entries(lib.highScores)
    .map(([id, score]) => ({ game: resolveGame(id, lib.external), score }))
    .filter((x) => x.game)

  const importData = async (file: File) => {
    try {
      const json = JSON.parse(await file.text())
      if (json?.app !== 'REDLINE' || typeof json.data !== 'object') throw new Error('That file isn’t a REDLINE backup.')
      Object.entries(json.data as Record<string, unknown>).forEach(([k, v]) => k.startsWith('redline.') && localStorage.setItem(k, JSON.stringify(v)))
      setMsg('Backup restored! Reloading…')
      setTimeout(() => location.reload(), 800)
    } catch (e) {
      setMsg((e as Error).message.includes('JSON') ? 'That file isn’t valid JSON.' : (e as Error).message)
    }
  }

  return (
    <>
      <Crumbs trail={[['Home', '/'], ['Options']]} />
      <div className="mb-2.5 flex items-center gap-2 border border-line bg-box px-3 py-2">
        <h1 className="font-display text-[1.6rem] leading-none text-red">Options</h1>
        <p className="text-[0.88rem] text-muted">Everything here is saved on this computer only.</p>
      </div>
      {msg && (
        <p className="mb-3 rounded border border-teal/50 bg-teal/10 px-3 py-2 font-semibold text-bone" role="status">
          {msg}
        </p>
      )}

      <div className="columns-1 gap-2.5 space-y-2.5 md:columns-2 lg:columns-3">
        <Card title="Your name" icon={<UserIcon weight="fill" />} tone="red">
          <label className="block">
            <span className="font-bold">Display name:</span>
            <input className="field mt-0.5" value={s.displayName} maxLength={24} onChange={(e) => s.set({ displayName: e.target.value })} />
          </label>
          <p className="mt-1 text-[0.82rem] text-muted">Only kept on this computer. Never sent anywhere.</p>
        </Card>

        <Card title="Color scheme" icon={<PaletteIcon weight="fill" />} tone="blue">
          <div className="space-y-1.5" role="radiogroup" aria-label="Color scheme">
            {THEMES.map((t) => (
              <label key={t.id} className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="theme" checked={s.theme === t.id} onChange={() => (s.set({ theme: t.id }), sfx.click())} />
                <span className="grid h-8 w-12 shrink-0 place-items-center rounded border" style={{ background: t.site, borderColor: t.line }} aria-hidden>
                  <span className="h-3 w-7 rounded-full" style={{ background: t.box, boxShadow: `0 0 10px ${t.box}` }} />
                </span>
                <span>
                  <b>{t.name}</b>
                  <span className="block text-[0.82rem] text-muted">{t.blurb}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2.5 font-bold">Button color:</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Button color">
            {ACCENTS.map((a) => (
              <button
                key={a.value}
                role="radio"
                aria-checked={s.accent === a.value}
                aria-label={a.name}
                title={a.name}
                onClick={() => (s.set({ accent: a.value }), sfx.pop())}
                className={`h-7 w-7 rounded-full ${s.accent === a.value ? 'outline outline-2 outline-offset-2 outline-bone' : ''}`}
                style={{ background: a.value }}
              />
            ))}
            <button className="btn-arcade btn-sm ml-2">Preview</button>
          </div>
        </Card>

        <Card title="Animations" icon={<FilmStripIcon weight="fill" />} tone="navy">
          <div className="space-y-1" role="radiogroup" aria-label="Animation level">
            {MOTION.map((m) => (
              <label key={m.id} className="flex cursor-pointer items-start gap-2">
                <input type="radio" name="motion" className="mt-1" checked={s.motion === m.id} onChange={() => s.set({ motion: m.id })} />
                <span>
                  <b>{m.name}</b>
                  <span className="block text-[0.82rem] text-muted">{m.blurb}</span>
                </span>
              </label>
            ))}
          </div>
        </Card>

        <Card title="Page background" icon={<MonitorIcon weight="fill" />} tone="navy">
          <Check
            label="Animated backgrounds"
            hint="The slowly turning globe behind the site."
            checked={s.animatedBg}
            onChange={(v) => s.set({ animatedBg: v })}
          />
          <p className="mt-1 text-[0.82rem] text-muted">
            When it’s off (or animations are reduced, or your computer can’t keep up) the globe still shows, it just stops turning. It also holds still while a game or movie is playing so they get full speed.
          </p>
        </Card>

        <Card title="Sound" icon={<SpeakerHighIcon weight="fill" />} tone="green">
          <Check label="Play sound effects" checked={s.sound} onChange={(v) => s.set({ sound: v })} />
          <label className="mt-1 block">
            <span className="font-bold">Volume: {Math.round(s.volume * 100)}%</span>
            <input type="range" min={0} max={1} step={0.05} value={s.volume} disabled={!s.sound} onChange={(e) => s.set({ volume: Number(e.target.value) })} className="mt-1 w-full" />
          </label>
          <button className="btn-arcade btn-gold btn-sm mt-1.5" disabled={!s.sound} onClick={() => sfx.coin()}>
            Test sound
          </button>
        </Card>

        <Card title="Page layout" icon={<LayoutIcon weight="fill" />} tone="gray">
          <p className="font-bold">Text size:</p>
          <div className="mb-2 mt-1 flex gap-3" role="radiogroup" aria-label="Text size">
            {(['cozy', 'comfy', 'big'] as UiScale[]).map((u) => (
              <label key={u} className="flex cursor-pointer items-center gap-1">
                <input type="radio" name="scale" checked={s.uiScale === u} onChange={() => s.set({ uiScale: u })} />
                {u === 'cozy' ? 'Small' : u === 'comfy' ? 'Normal' : 'Large'}
              </label>
            ))}
          </div>
          <Check label="Show the news ticker" checked={s.showTicker} onChange={(v) => s.set({ showTicker: v })} />
          <Check label="Show Spin, the Redline mascot" checked={s.showMascot} onChange={(v) => s.set({ showMascot: v })} />
        </Card>

        <Card title="YouTube search" icon={<YoutubeLogoIcon weight="fill" />} tone="red" id="youtube">
          <p>
            Without a key, searching opens YouTube in a new tab. With your own free{' '}
            <a className="btn-link" href="https://developers.google.com/youtube/v3/getting-started" target="_blank" rel="noreferrer">
              YouTube Data API key
            </a>
            , results show right inside REDLINE.
          </p>
          <form
            className="mt-2 flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              s.set({ youtubeApiKey: keyDraft.trim() })
              setMsg(keyDraft.trim() ? 'YouTube key saved.' : 'YouTube key removed.')
            }}
          >
            <input className="field font-mono" type="password" autoComplete="off" placeholder="AIza…" value={keyDraft} onChange={(e) => setKeyDraft(e.target.value)} aria-label="YouTube API key" />
            <button className="btn-arcade btn-sm">Save</button>
          </form>
          <p className="mt-1 text-[0.82rem] text-muted">Stored only in this browser and sent only to Google’s API.</p>
        </Card>

        <Card title="My games" icon={<TrophyIcon weight="fill" />} tone="gold">
          <table className="w-full border border-line text-center text-[0.85rem]">
            <tbody>
              <tr className="bg-alt font-bold">
                <td className="border border-line p-1">Favorites</td>
                <td className="border border-line p-1">Recent</td>
                <td className="border border-line p-1">High scores</td>
              </tr>
              <tr>
                <td className="border border-line p-1 text-[1.1rem] font-bold">{lib.favorites.length}</td>
                <td className="border border-line p-1 text-[1.1rem] font-bold">{lib.recent.length}</td>
                <td className="border border-line p-1 text-[1.1rem] font-bold">{scores.length}</td>
              </tr>
            </tbody>
          </table>
          {scores.length > 0 && (
            <ul className="rows mt-2">
              {scores.map(({ game, score }) => (
                <li key={game!.id}>
                  <Link to={`/games/${game!.id}`} className="flex items-center gap-1.5 p-1 hover:bg-gold/30">
                    <GameArt game={game!} className="h-6 w-8 shrink-0 border border-[#999]" />
                    <span className="link flex-1 truncate font-bold">{game!.title}</span>
                    <span className="font-bold text-red">{score}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex flex-wrap gap-1">
            <button className="btn-arcade btn-cream btn-sm" disabled={!lib.recent.length} onClick={lib.clearRecent}>
              Clear recent
            </button>
            <button className="btn-arcade btn-cream btn-sm" disabled={!lib.favorites.length} onClick={lib.clearFavorites}>
              Clear favorites
            </button>
            <button className="btn-arcade btn-cream btn-sm" disabled={!scores.length} onClick={() => confirm('Erase all high scores?') && lib.clearScores()}>
              Reset scores
            </button>
          </div>
        </Card>

        <Card title="Back up your stuff" icon={<FloppyDiskIcon weight="fill" />} tone="blue">
          <p>Favorites, scores, bookmarks, proxy settings and options live in this browser. Save a backup file or move them to another computer.</p>
          <div className="mt-2 flex flex-wrap gap-1">
            <button className="btn-arcade btn-blue btn-sm" onClick={exportData}>
              <DownloadSimpleIcon weight="bold" /> Export
            </button>
            <button className="btn-arcade btn-gold btn-sm" onClick={() => fileRef.current?.click()}>
              <UploadSimpleIcon weight="bold" /> Import
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && void importData(e.target.files[0])} />
            <button className="btn-arcade btn-cream btn-sm" onClick={() => (s.reset(), setKeyDraft(''), setMsg('Options reset to defaults.'))}>
              <ArrowCounterClockwiseIcon weight="bold" /> Reset options
            </button>
            <button
              className="btn-arcade btn-red btn-sm"
              onClick={() => {
                if (!confirm('Erase ALL REDLINE data on this computer? This can’t be undone.')) return
                Object.keys(localStorage)
                  .filter((k) => k.startsWith('redline.'))
                  .forEach((k) => localStorage.removeItem(k))
                location.reload()
              }}
            >
              <TrashIcon weight="bold" /> Erase everything
            </button>
          </div>
        </Card>
      </div>
    </>
  )
}
