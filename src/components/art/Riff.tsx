import type { CSSProperties } from 'react'

/**
 * Riff — REDLINE's mischievous cartoon rabbit.
 * Drawn as SVG so he can change pose and expression anywhere on the site.
 * Outlines get a hand-inked wobble from the #rl-wobble filter (see WobbleDefs).
 */

export type RiffMood = 'grin' | 'sly' | 'wow' | 'dizzy' | 'sad' | 'wink'
export type RiffPose = 'stand' | 'peek' | 'run' | 'sit' | 'head'

const INK = '#1a1614'
const FUR = '#221d1d'
const CREAM = '#f6ead0'
const RED = '#e3262e'
const SW = 4.5
const line = { stroke: INK, strokeWidth: SW, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

/** Head drawn around a local origin; eyes look toward (lx, ly) in -1..1. */
function Head({ mood, lx = 0.4, ly = 0 }: { mood: RiffMood; lx?: number; ly?: number }) {
  const eye = (cx: number, cy: number, side: -1 | 1) => {
    if (mood === 'dizzy')
      return <path d={`M${cx - 8} ${cy - 2}c4-10 16-6 12 2s-14 6-12-4c2-8 10-6 10 0`} fill="none" {...line} strokeWidth={3.5} />
    if (mood === 'wink' && side === 1) return <path d={`M${cx - 11} ${cy + 2}q11-10 22 0`} fill="none" {...line} strokeWidth={4} />
    const lid = mood === 'sly' ? 7 : mood === 'sad' ? 4 : 0
    return (
      <g>
        <ellipse cx={cx} cy={cy} rx="12.5" ry="17" fill="#fffaf0" {...line} strokeWidth={3.5} />
        <ellipse cx={cx + lx * 5} cy={cy + 3 + ly * 5} rx="5.5" ry="8" fill={INK} />
        <circle cx={cx + lx * 5 + 2} cy={cy - 1 + ly * 5} r="2" fill="#fff" />
        {lid > 0 && (
          <path
            d={mood === 'sly' ? `M${cx - 14} ${cy - 18}L${cx + 14} ${cy - 18}L${cx + 14} ${cy - 18 + lid + (side === 1 ? 4 : 0)}Q${cx} ${cy - 6 + lid} ${cx - 14} ${cy - 18 + lid + (side === -1 ? 4 : 0)}Z` : `M${cx - 14} ${cy - 18}H${cx + 14}V${cy - 14 + lid}Q${cx} ${cy - 8} ${cx - 14} ${cy - 14 + lid}Z`}
            fill={FUR}
          />
        )}
      </g>
    )
  }

  const mouth = () => {
    switch (mood) {
      case 'wow':
        return (
          <g>
            <ellipse cx="14" cy="40" rx="12" ry="15" fill="#5c0c10" {...line} strokeWidth={4} />
            <ellipse cx="14" cy="48" rx="7" ry="5" fill="#f07a86" />
          </g>
        )
      case 'sad':
      case 'dizzy':
        return <path d="M-4 46q18-14 36 0" fill="none" {...line} />
      default:
        // big lopsided mischievous grin with buck teeth
        return (
          <g>
            <path d="M-22 26q10 38 44 32q18-4 22-30q-30 10-66-2z" fill="#5c0c10" {...line} strokeWidth={4} />
            <path d="M-8 48q12 12 30 4q-4-10-16-10q-10 0-14 6z" fill="#f07a86" />
            <path d="M4 30h14v10q-7 3-14 0z" fill="#fffaf0" {...line} strokeWidth={3} />
            <path d="M11 30v9" stroke={INK} strokeWidth={2.5} />
          </g>
        )
    }
  }

  return (
    <g>
      {/* ears: one tall and proud, one flopped over */}
      <path d="M-30 -40C-50 -90 -44 -150 -20 -160C0 -166 2 -120 -4 -52" fill={FUR} {...line} />
      <path d="M8 -46C14 -100 50 -138 84 -128C112 -120 122 -84 120 -40C119 -24 100 -22 100 -40C100 -70 92 -100 70 -104C50 -106 36 -80 28 -40" fill={FUR} {...line} />
      <path d="M52 -110C76 -118 100 -100 108 -60" fill="none" stroke={RED} strokeWidth={6} strokeLinecap="round" opacity={0.85} />
      {/* skull */}
      <path d="M-56 0C-60 -40 -30 -66 4 -64C40 -62 62 -36 58 2C56 30 34 52 2 52C-30 52 -54 32 -56 0Z" fill={FUR} {...line} />
      {/* mischievous forehead tuft */}
      <path d="M-20 -60L-30 -82L-8 -66L-4 -92L10 -64L26 -80L22 -56Z" fill={FUR} {...line} strokeWidth={4} />
      {/* cream face mask with spiky cheek tufts */}
      <path
        d="M-40 -6C-46 -30 -26 -40 -10 -34C-2 -46 22 -46 30 -32C46 -40 64 -26 56 -4L68 6L54 10L62 22L46 22C40 44 18 58 -4 56C-24 54 -38 40 -40 24L-56 22L-44 12L-58 2Z"
        fill={CREAM}
        {...line}
      />
      {eye(-14, -14, -1)}
      {eye(20, -14, 1)}
      {/* brows */}
      {mood !== 'dizzy' && (
        <path
          d={mood === 'sad' ? 'M-26 -32l20 4M32 -32l-20 4' : mood === 'wow' ? 'M-26 -36q10-8 22 -2M10 -38q12-6 22 2' : 'M-26 -33l22 8M8 -25l26 -9'}
          fill="none"
          {...line}
          strokeWidth={5}
        />
      )}
      {/* nose */}
      <ellipse cx="14" cy="16" rx="9" ry="7" fill={RED} {...line} strokeWidth={3.5} />
      <ellipse cx="11" cy="13" rx="3" ry="2" fill="#fff" opacity={0.8} />
      {/* whisker dots */}
      <g fill={INK}>
        <circle cx="-14" cy="24" r="1.6" />
        <circle cx="-8" cy="28" r="1.6" />
        <circle cx="40" cy="24" r="1.6" />
      </g>
      {mouth()}
    </g>
  )
}

function Glove({ x, y, rot = 0, point = false, scale = 1 }: { x: number; y: number; rot?: number; point?: boolean; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
      {point ? (
        <g>
          <path d="M-18 -10C-26 -2 -24 16 -10 20C4 24 16 18 18 8L48 2C58 0 58 -12 48 -12L14 -12C6 -20 -10 -18 -18 -10Z" fill="#fffaf0" {...line} strokeWidth={4} />
          <path d="M-6 -2h14M-4 8h12" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path d="M-20 -6C-24 -22 -8 -28 0 -22C6 -30 20 -26 20 -16C30 -16 32 -2 24 2C30 10 22 22 12 18C6 26 -10 24 -12 14C-24 14 -26 2 -20 -6Z" fill="#fffaf0" {...line} strokeWidth={4} />
          <path d="M2 -20v10M14 -14l-4 8M-12 -6l6 6" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
        </g>
      )}
      <path d="M-24 -14q-8 10 -2 22" fill="none" {...line} strokeWidth={4} transform="translate(-2 0)" />
    </g>
  )
}

function Sneaker({ x, y, flip = false, rot = 0 }: { x: number; y: number; flip?: boolean; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -1 : 1} 1)`}>
      <path d="M-30 4C-34 -16 -14 -26 6 -22C22 -20 40 -12 46 0C50 10 44 16 34 16H-22C-30 16 -32 10 -30 4Z" fill={RED} {...line} />
      <path d="M-30 6H48" {...line} strokeWidth={3.5} />
      <path d="M-29 8H46C46 14 40 16 34 16H-22C-28 16 -30 12 -29 8Z" fill="#fffaf0" />
      <path d="M22 -10q14 2 22 12" fill="none" stroke="#fffaf0" strokeWidth={5} strokeLinecap="round" />
      <path d="M-4 -18l6 8M6 -20l6 8" stroke="#fffaf0" strokeWidth={3} strokeLinecap="round" />
    </g>
  )
}

const limb = (d: string, w = 9) => <path d={d} fill="none" stroke={FUR} strokeWidth={w} strokeLinecap="round" />
const limbOutline = (d: string, w = 9) => <path d={d} fill="none" stroke={INK} strokeWidth={w + 4} strokeLinecap="round" />
const Limb = ({ d, w = 9 }: { d: string; w?: number }) => (
  <g>
    {limbOutline(d, w)}
    {limb(d, w)}
  </g>
)

export function Riff({ pose = 'stand', mood = 'grin', className, style, title = 'Riff the rabbit' }: { pose?: RiffPose; mood?: RiffMood; className?: string; style?: CSSProperties; title?: string }) {
  const common = { className: `wobble ${pose === 'peek' ? 'riff-peek ' : ''}${className ?? ''}`, style, role: 'img' as const, 'aria-label': title }

  if (pose === 'head')
    return (
      <svg viewBox="-80 -175 200 240" {...common}>
        <Head mood={mood} />
      </svg>
    )

  if (pose === 'peek')
    // Head and both gloves gripping an edge on the left of the drawing; place this so the right edge overlaps a card.
    return (
      <svg viewBox="-90 -175 190 250" {...common}>
        <g transform="rotate(-12)">
          <Head mood={mood} lx={-0.8} ly={0.1} />
        </g>
        <Glove x={-66} y={40} rot={-80} />
        <Glove x={-60} y={-6} rot={-100} scale={0.9} />
      </svg>
    )

  if (pose === 'run')
    return (
      <svg viewBox="-40 -40 330 380" {...common}>
        <g stroke={INK} strokeWidth="5" strokeLinecap="round" opacity="0.8">
          <path d="M-20 170h50M-30 200h44M-10 230h36" />
        </g>
        <Limb d="M150 230C130 250 100 260 80 250" />
        <Limb d="M160 230C180 260 210 270 230 300" />
        <Sneaker x={70} y={246} flip rot={-20} />
        <Sneaker x={236} y={304} rot={10} />
        <Limb d="M130 180C100 190 80 170 70 150" />
        <path d="M120 150C110 190 130 236 160 236C190 236 196 200 186 166C180 146 140 136 120 150Z" fill={FUR} {...line} />
        <Limb d="M180 172C210 170 230 160 246 140" />
        <Glove x={66} y={146} rot={-30} />
        <Glove x={250} y={134} rot={30} />
        <g transform="translate(168 90) rotate(14)">
          <Head mood={mood} lx={1} ly={-0.1} />
        </g>
      </svg>
    )

  if (pose === 'sit')
    return (
      <svg viewBox="-20 -40 300 360" {...common}>
        <Limb d="M110 250C96 270 76 276 60 280" />
        <Limb d="M170 250C190 266 210 276 228 280" />
        <Sneaker x={54} y={284} flip />
        <Sneaker x={236} y={284} />
        <path d="M100 190C90 230 110 262 140 262C172 262 190 232 180 192C172 168 112 166 100 190Z" fill={FUR} {...line} />
        <Limb d="M110 200C96 220 104 240 118 246" />
        <Limb d="M172 200C188 220 178 240 164 246" />
        <Glove x={122} y={246} rot={20} scale={0.85} />
        <Glove x={160} y={246} rot={-20} scale={0.85} />
        <g transform="translate(140 130) rotate(-8)">
          <Head mood={mood} lx={0.2} ly={0.3} />
        </g>
      </svg>
    )

  // stand: leaning in, pointing at the viewer
  return (
    <svg viewBox="-60 -40 360 400" {...common}>
      <ellipse cx="150" cy="350" rx="120" ry="12" fill={INK} opacity="0.85" />
      <Limb d="M136 250C120 280 100 300 84 326" />
      <Limb d="M168 250C186 280 200 300 214 326" />
      <Sneaker x={78} y={330} flip rot={-6} />
      <Sneaker x={226} y={330} rot={4} />
      <path d="M118 196C102 236 122 270 152 268C186 266 196 232 184 194C174 168 128 168 118 196Z" fill={FUR} {...line} />
      <Limb d="M178 204C206 214 222 232 226 252" />
      <Glove x={232} y={258} rot={20} />
      <Limb d="M126 196C96 186 70 168 54 150" />
      <Glove x={36} y={140} rot={200} point />
      <g transform="translate(160 120) rotate(-10)">
        <Head mood={mood} lx={-0.6} ly={0.2} />
      </g>
    </svg>
  )
}

/** SVG filters for the hand-inked look. Rendered once near the root. */
export function WobbleDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden focusable="false">
      {[
        ['rl-wobble', 3],
        ['rl-wobble-2', 11],
        ['rl-wobble-3', 23],
      ].map(([id, seed]) => (
        <filter key={id} id={String(id)} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      ))}
    </svg>
  )
}
