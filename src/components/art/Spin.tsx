import { useId, type CSSProperties } from 'react'

// Spin -- the redline kid. globe for a head, backwards cap, hoodie, cans round his neck.
// everything is hand-placed svg, numbers were nudged until it looked right. no generator.

export type SpinMood = 'grin' | 'sly' | 'wow' | 'dizzy' | 'sad' | 'wink'
export type SpinPose = 'head' | 'stand' | 'wave'

const INK = '#090c0c'
const SEA = '#2fa69b'
const LAND = '#18605a'
const BONE = '#ece5dc'
const GREY = '#b4a79c'
const HOOD = '#2a3130'
const ink = { stroke: INK, strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

// head sits around 0,0 with radius ~56
function Head({ mood, look = 0.3 }: { mood: SpinMood; look?: number }) {
  const id = useId().replace(/:/g, '')

  const eye = (cx: number, side: -1 | 1) => {
    const cy = -2
    if (mood === 'dizzy')
      return <path d={`M${cx - 8} ${cy}c1-10 15-10 15 0s-12 9-13 1c0-6 7-7 8-2`} fill="none" {...ink} strokeWidth={3.5} />
    if (mood === 'wink' && side === 1) return <path d={`M${cx - 11} ${cy + 2}q11-11 22 1`} fill="none" {...ink} strokeWidth={4.5} />
    // lids: sly drops them low, grin a bit, sad tilts them the other way
    const drop = mood === 'sly' ? 13 : mood === 'grin' || mood === 'wink' ? 7 : mood === 'sad' ? 8 : 0
    const tilt = mood === 'sad' ? -5 * side : mood === 'wow' ? 0 : 4 * side
    const px = cx + look * 4
    return (
      <g>
        <clipPath id={`${id}e${side}`}>
          <ellipse cx={cx} cy={cy} rx="11" ry="15" />
        </clipPath>
        <ellipse cx={cx} cy={cy} rx="11" ry="15" fill={BONE} />
        <ellipse cx={px} cy={cy + 3} rx={mood === 'wow' ? 4 : 5.5} ry={mood === 'wow' ? 5 : 7.5} fill={INK} />
        <circle cx={px + 2} cy={cy} r="1.9" fill="#fff" />
        {drop > 0 && (
          <path clipPath={`url(#${id}e${side})`} d={`M${cx - 14} ${cy - 18}H${cx + 14}V${cy - 15 + drop + tilt}Q${cx} ${cy - 12 + drop} ${cx - 14} ${cy - 15 + drop - tilt}Z`} fill={LAND} stroke={INK} strokeWidth="3" />
        )}
        <ellipse cx={cx} cy={cy} rx="11" ry="15" fill="none" {...ink} strokeWidth={3.5} />
      </g>
    )
  }

  const mouth = () => {
    if (mood === 'wow') return <ellipse cx="4" cy="30" rx="8" ry="10" fill="#3b1114" {...ink} strokeWidth={3.5} />
    if (mood === 'sad') return <path d="M-10 34q13-11 27 1" fill="none" {...ink} />
    if (mood === 'dizzy') return <path d="M-11 31q5-6 10 0t10 0t9 0" fill="none" {...ink} strokeWidth={3.5} />
    // the grin: lopsided, higher on his left, one tooth
    return (
      <g>
        <path d="M-17 22C-10 40 16 42 24 18C14 25-4 27-17 22Z" fill="#3b1114" {...ink} strokeWidth={3.5} />
        <path d="M2 25.5l1.5 7 6-.6-.8-7z" fill={BONE} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <path d="M-21 19q2 4 5 4M24 15q3 1 4 5" fill="none" {...ink} strokeWidth={2.5} />
      </g>
    )
  }

  return (
    <g>
      {/* cap brim, poking out the back */}
      <path d="M-50-30C-70-40-86-38-92-30C-88-22-70-20-46-18Z" fill={GREY} {...ink} />
      <clipPath id={`${id}g`}>
        <circle r="56" />
      </clipPath>
      <circle r="56" fill={SEA} />
      <g clipPath={`url(#${id}g)`}>
        {/* land. rough on purpose */}
        <path d="M-60 10c8-6 14-2 20-10s4-18 14-20 12 8 8 14-12 6-10 14 10 10 6 20-16 6-22 14-14 10-20 4z" fill={LAND} />
        <path d="M18-58c6 8 0 14 8 18s16-6 24 0 4 18 12 22l6 10V-60z" fill={LAND} />
        <path d="M30 40c6-4 14-2 16 4s-4 12 2 18H22c4-8 2-18 8-22z" fill={LAND} />
        <path d="M-40-46c6 2 10-2 14 2s-2 8-8 8-12-6-6-10z" fill={LAND} />
        {/* a couple of grid lines so it reads as a globe */}
        <path d="M-56 0Q0 14 56 0M-48-28Q0-16 48-28M-48 28Q0 42 48 28" fill="none" stroke="#ffffff" strokeOpacity=".16" strokeWidth="2" />
        <path d="M0-56Q-22 0 0 56M30-48Q14 0 30 48" fill="none" stroke="#ffffff" strokeOpacity=".16" strokeWidth="2" />
        {/* shading on the right side */}
        <path d="M20-60A56 56 0 0 1 20 60C44 30 44-30 20-60Z" fill={INK} opacity=".22" />
      </g>
      {/* cap dome */}
      <path d="M-50-28C-44-56-8-70 20-62C40-56 52-44 54-30C30-38-24-40-50-28Z" fill={GREY} {...ink} />
      <path d="M-30-37q20-6 50-1" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M2-64v9" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="4" cy="-64" r="3.5" fill={GREY} {...ink} strokeWidth={2.5} />
      <circle r="56" fill="none" {...ink} strokeWidth={4.5} />
      {/* brows */}
      {mood !== 'dizzy' && (
        <g fill="none" {...ink} strokeWidth={4.5}>
          {mood === 'sad' ? <path d="M-30-24l14-6M14-30l14 6" /> : mood === 'wow' ? <path d="M-30-27q8-6 15-2M15-29q8-4 15 2" /> : <path d="M-31-22q8-8 17-4M14-26q9-6 17 1" />}
        </g>
      )}
      {eye(-20, -1)}
      {eye(20, 1)}
      {/* cheeks */}
      <ellipse cx="-36" cy="16" rx="7" ry="4" fill="#e8806f" opacity=".35" />
      <ellipse cx="38" cy="14" rx="6" ry="4" fill="#e8806f" opacity=".3" />
      {mouth()}
    </g>
  )
}

function Shoe({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1.3 : 1.3} 1.3)`}>
      <path d="M-14-14C-16-2-18 4-18 8H30C32 0 22-4 10-8L4-16Z" fill={BONE} {...ink} />
      <path d="M-19 8H31C32 13 28 15 22 15H-14C-19 15-21 12-19 8Z" fill={INK} />
      <path d="M-6-2q10 4 22 2" fill="none" stroke={SEA} strokeWidth="4" strokeLinecap="round" />
      <path d="M2-12l4 4M7-14l4 4" stroke={INK} strokeWidth="2" strokeLinecap="round" />
    </g>
  )
}

function Hand({ x, y, r = 0 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(1.55)`}>
      <path d="M-9-6C-12 4-6 12 2 11 10 10 12 2 9-6 6-11-6-12-9-6Z" fill={BONE} {...ink} strokeWidth={3.5} />
      <path d="M8-2c6-2 9 2 6 5" fill={BONE} {...ink} strokeWidth={3} />
    </g>
  )
}

function Body({ wave }: { wave: boolean }) {
  return (
    <g>
      {/* legs */}
      <path d="M84 236L76 282M118 236L128 282" stroke={INK} strokeWidth="30" strokeLinecap="round" />
      <path d="M84 236L76 282M118 236L128 282" stroke="#161b1b" strokeWidth="22" strokeLinecap="round" />
      <Shoe x={70} y={290} flip />
      <Shoe x={134} y={290} />
      {/* back arm (in pocket) */}
      <path d="M132 168C150 182 154 206 140 220" fill="none" stroke={INK} strokeWidth="24" strokeLinecap="round" />
      <path d="M132 168C150 182 154 206 140 220" fill="none" stroke={HOOD} strokeWidth="16" strokeLinecap="round" />
      {/* hood, scrunched up behind his neck */}
      <path d="M60 160C54 136 76 122 102 124 130 124 150 138 144 162 128 150 76 150 60 160Z" fill="#1d2322" {...ink} />
      {/* hoodie */}
      <path d="M62 170C66 150 84 140 102 140 122 140 140 150 142 172L146 238C120 248 84 248 58 238Z" fill={HOOD} {...ink} />
      <path d="M74 206H130L134 230C114 236 90 236 70 230Z" fill="#232928" {...ink} strokeWidth={3} />
      <path d="M92 150l-3 30M112 150l3 30" stroke={BONE} strokeWidth="3" strokeLinecap="round" />
      {/* headphones round the neck */}
      <path d="M70 152C80 170 124 170 134 152" fill="none" stroke={GREY} strokeWidth="7" strokeLinecap="round" />
      <path d="M70 152C80 170 124 170 134 152" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity=".5" />
      <rect x="58" y="144" width="16" height="22" rx="7" fill={SEA} {...ink} strokeWidth={3.5} transform="rotate(-18 66 155)" />
      <rect x="130" y="144" width="16" height="22" rx="7" fill={SEA} {...ink} strokeWidth={3.5} transform="rotate(18 138 155)" />
      {/* front arm */}
      {wave ? (
        <>
          <path d="M66 172C46 160 36 136 40 110" fill="none" stroke={INK} strokeWidth="24" strokeLinecap="round" />
          <path d="M66 172C46 160 36 136 40 110" fill="none" stroke={HOOD} strokeWidth="16" strokeLinecap="round" />
          <Hand x={40} y={98} r={-100} />
        </>
      ) : (
        <>
          <path d="M66 172C52 192 50 210 62 222" fill="none" stroke={INK} strokeWidth="24" strokeLinecap="round" />
          <path d="M66 172C52 192 50 210 62 222" fill="none" stroke={HOOD} strokeWidth="16" strokeLinecap="round" />
          <Hand x={66} y={228} r={30} />
        </>
      )}
    </g>
  )
}

export function Spin({ pose = 'stand', mood = 'grin', className = '', style, title }: { pose?: SpinPose | 'run' | 'sit' | 'peek'; mood?: SpinMood; className?: string; style?: CSSProperties; title?: string }) {
  const id = useId().replace(/:/g, '')
  const label = title ?? 'Spin, the Redline mascot'
  // thin bone-coloured rim round the whole drawing so the black ink still shows on the dark site
  const rim = (
    <filter id={`${id}r`} x="-10%" y="-10%" width="120%" height="120%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="2.5" result="fat" />
      <feFlood floodColor={GREY} floodOpacity=".55" />
      <feComposite in2="fat" operator="in" result="edge" />
      <feMerge>
        <feMergeNode in="edge" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  )

  if (pose === 'head')
    return (
      <svg viewBox="-98 -76 162 142" className={className} style={style} role="img" aria-label={label}>
        <defs>{rim}</defs>
        <g filter={`url(#${id}r)`}>
          <Head mood={mood} />
        </g>
      </svg>
    )

  const wave = pose === 'wave'
  return (
    <svg viewBox="-6 0 218 318" className={className} style={style} role="img" aria-label={label}>
      <defs>{rim}</defs>
      <ellipse cx="104" cy="308" rx="64" ry="7" fill="#000" opacity=".45" />
      <g filter={`url(#${id}r)`}>
        <Body wave={wave} />
        <g transform="translate(108 80) rotate(-6)">
          <Head mood={mood} look={wave ? -0.4 : 0.3} />
        </g>
      </g>
    </svg>
  )
}
