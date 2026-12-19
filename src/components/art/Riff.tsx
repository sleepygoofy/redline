import { useId, type CSSProperties } from 'react'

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

/**
 * Head drawn around a local origin; eyes look toward (lx, ly) in -1..1.
 * Drawn to match Riff's reference art (src/assets/riff/riff-point.webp): heavy paddle ears (one swept
 * back over his head, one flopped behind with a red lining), a spiky crown tuft, a cream face with
 * jagged cheek fluff, big scheming eyes under heavy lids, a small red nose and a lopsided open grin
 * with one buck tooth.
 */
function Head({ mood, lx = 0.4, ly = 0 }: { mood: RiffMood; lx?: number; ly?: number }) {
  const scheming = mood === 'grin' || mood === 'sly' || mood === 'wink'
  const uid = useId().replace(/:/g, '')
  const eye = (cx: number, cy: number, side: -1 | 1) => {
    if (mood === 'dizzy')
      return (
        <g>
          <ellipse cx={cx} cy={cy} rx="13" ry="18" fill="#fffaf0" {...line} strokeWidth={3.5} />
          <path d={`M${cx - 7} ${cy + 1}c2-9 13-8 13 0s-10 8-11 1c0-5 6-6 7-2`} fill="none" {...line} strokeWidth={3} />
        </g>
      )
    if (mood === 'wink' && side === 1) return <path d={`M${cx - 13} ${cy + 1}q13-12 26 2`} fill="none" {...line} strokeWidth={5} />
    // Heavy top lid: slants down toward the nose when he's up to something.
    const inner = side === -1 ? 1 : -1 // which way is the middle of the face
    const lidDepth = mood === 'sly' ? 15 : scheming ? 10 : mood === 'sad' ? 9 : 0
    const tilt = scheming ? 7 : mood === 'sad' ? -7 : 0
    const lidInner = cy - 19 + lidDepth + tilt
    const lidOuter = cy - 19 + lidDepth - tilt
    const xi = cx + 15 * inner
    const xo = cx - 15 * inner
    return (
      <g>
        <clipPath id={`e${uid}${side}`}>
          <ellipse cx={cx} cy={cy} rx="13" ry="18.5" />
        </clipPath>
        <ellipse cx={cx} cy={cy} rx="13" ry="18.5" fill="#fffaf0" />
        <ellipse cx={cx + lx * 5 + inner * 1.5} cy={cy + 4 + ly * 5} rx="6.5" ry="9" fill={INK} />
        <circle cx={cx + lx * 5 + inner * 1.5 + 2.2} cy={cy + ly * 5} r="2.3" fill="#fff" />
        {lidDepth > 0 && (
          <g clipPath={`url(#e${uid}${side})`}>
            <path d={`M${xo} ${cy - 22}L${xi} ${cy - 22}L${xi} ${lidInner}Q${cx} ${(lidInner + lidOuter) / 2 + 3} ${xo} ${lidOuter}Z`} fill={FUR} />
            <path d={`M${xi} ${lidInner}Q${cx} ${(lidInner + lidOuter) / 2 + 3} ${xo} ${lidOuter}`} fill="none" {...line} strokeWidth={3} />
          </g>
        )}
        <ellipse cx={cx} cy={cy} rx="13" ry="18.5" fill="none" {...line} strokeWidth={3.5} />
      </g>
    )
  }

  const mouth = () => {
    switch (mood) {
      case 'wow':
        return (
          <g>
            <ellipse cx="10" cy="40" rx="12" ry="14" fill="#5c0c10" {...line} strokeWidth={4} />
            <path d="M2 48q8-7 16 0q-8 6-16 0z" fill="#f07a86" />
          </g>
        )
      case 'sad':
      case 'dizzy':
        return <path d="M-6 46q16-13 32 2" fill="none" {...line} strokeWidth={4.5} />
      default:
        // big lopsided open grin, wider on his left (our right), one buck tooth hanging from the top lip
        return (
          <g>
            <path d="M-26 24C-20 48 0 58 18 56C38 54 50 40 52 16C30 30 0 32 -26 24Z" fill="#5c0c10" {...line} strokeWidth={4} />
            <path d="M-8 47C2 56 22 58 34 48C28 40 12 38 -8 47Z" fill="#f07a86" />
            <path d="M2 29.5h15v11c-5 2.5-10 2.5-15 0z" fill="#fffaf0" {...line} strokeWidth={3} />
            <path d="M9.5 30v10" stroke={INK} strokeWidth={2.2} />
            {/* smile creases */}
            <path d="M-30 18q2 6 6 7M54 10q0 6-4 8" fill="none" {...line} strokeWidth={3} />
          </g>
        )
    }
  }

  return (
    <g>
      {/* far ear: flopped back behind his head, red lining */}
      <path d="M18 -50C34 -84 84 -102 116 -86C142 -72 150 -36 138 -10C132 2 116 2 116 -12C118 -36 104 -60 82 -62C62 -64 46 -50 38 -36Z" fill={FUR} {...line} />
      <path d="M50 -58C66 -78 98 -84 118 -68C132 -54 134 -32 128 -18C124 -38 110 -58 88 -62C74 -64 60 -62 50 -58Z" fill={RED} />
      {/* near ear: a heavy paddle swept up and back over his head */}
      <path d="M-26 -50C-38 -100 -8 -146 42 -160C78 -170 110 -166 120 -150C126 -138 110 -132 92 -133C56 -132 22 -112 4 -58Z" fill={FUR} {...line} />
      <path d="M-6 -110C12 -134 44 -150 84 -152" fill="none" stroke="#4a3f3f" strokeWidth={5} strokeLinecap="round" />
      {/* skull, a touch wider at the cheeks */}
      <path d="M-60 2C-64 -40 -32 -66 2 -66C40 -66 66 -38 62 2C60 32 34 56 0 56C-34 56 -58 34 -60 2Z" fill={FUR} {...line} />
      {/* spiky crown tuft */}
      <path d="M-24 -58L-38 -84L-14 -70L-12 -98L4 -70L20 -92L22 -64L40 -74L28 -54Z" fill={FUR} {...line} strokeWidth={4} />
      {/* black cheek fur sticking out past the mask */}
      <path d="M-56 -4L-78 -2L-62 8L-80 16L-58 20L-70 32L-48 28Z" fill={FUR} {...line} strokeWidth={4} />
      <path d="M58 -8L80 -8L64 4L82 12L60 16L72 28L50 24Z" fill={FUR} {...line} strokeWidth={4} />
      {/* cream face: two lobes around the eyes, spiky cheek fluff, full muzzle */}
      <path
        d="M-44 -6C-50 -32 -30 -46 -12 -38C-4 -50 24 -50 32 -36C50 -44 66 -28 58 -6L72 2L58 8L68 18L50 20C46 46 22 60 -2 58C-28 56 -42 42 -46 22L-64 20L-50 12L-66 4L-48 0Z"
        fill={CREAM}
        {...line}
      />
      {eye(-14, -14, -1)}
      {eye(17, -14, 1)}
      {/* brows: thick wedges */}
      {mood !== 'dizzy' && (
        <path
          d={
            mood === 'sad'
              ? 'M-30 -42Q-18 -46 -4 -38L-6 -34Q-18 -40 -30 -38ZM34 -42Q22 -46 8 -38L10 -34Q22 -40 34 -38Z'
              : mood === 'wow'
                ? 'M-30 -44Q-16 -58 -2 -46L-4 -42Q-16 -52 -28 -40ZM4 -46Q18 -58 32 -44L30 -40Q18 -52 6 -42Z'
                : 'M-32 -46L-2 -32L-4 -28L-32 -40ZM34 -48L6 -32L8 -28L34 -42Z'
          }
          fill={INK}
          {...line}
          strokeWidth={2}
        />
      )}
      {/* nose */}
      <ellipse cx="9" cy="12" rx="8.5" ry="6.5" fill={RED} {...line} strokeWidth={3.5} />
      <ellipse cx="6" cy="9.5" rx="2.8" ry="1.8" fill="#fff" opacity={0.85} />
      {/* whisker dots */}
      <g fill={INK}>
        <circle cx="-20" cy="16" r="1.7" />
        <circle cx="-14" cy="21" r="1.7" />
        <circle cx="34" cy="16" r="1.7" />
        <circle cx="40" cy="12" r="1.7" />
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
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -1.25 : 1.25} 1.25) translate(0 -3)`}>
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
      <svg viewBox="-86 -182 240 246" {...common}>
        <Head mood={mood} />
      </svg>
    )

  if (pose === 'peek')
    // Head and both gloves gripping an edge on the left of the drawing; place this so the right edge overlaps a card.
    return (
      <svg viewBox="-96 -186 250 262" {...common}>
        <g transform="rotate(-12)">
          <Head mood={mood} lx={-0.8} ly={0.1} />
        </g>
        <Glove x={-66} y={40} rot={-80} />
        <Glove x={-60} y={-6} rot={-100} scale={0.9} />
      </svg>
    )

  if (pose === 'run')
    return (
      <svg viewBox="-40 -96 372 436" {...common}>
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
      <svg viewBox="-20 -58 330 378" {...common}>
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
    <svg viewBox="-60 -72 392 432" {...common}>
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
