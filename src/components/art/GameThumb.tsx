import { useId, type ReactNode } from 'react'

const INK = '#111'
const S = { stroke: INK, strokeWidth: 5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

function Frame({ bg, dots = 'rgba(0,0,0,.12)', children, rays }: { bg: string; dots?: string; children: ReactNode; rays?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id={`d${id}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="5" r="1.8" fill={dots} />
        </pattern>
      </defs>
      <rect width="320" height="200" fill={bg} />
      {rays && (
        <g fill={rays}>
          {Array.from({ length: 12 }).map((_, i) => (
            <path key={i} d="M160 100 L520 80 L520 120Z" transform={`rotate(${i * 30} 160 100)`} />
          ))}
        </g>
      )}
      <rect width="320" height="200" fill={`url(#d${id})`} />
      {children}
    </svg>
  )
}

const Eyes = ({ x, y, r = 7 }: { x: number; y: number; r?: number }) => (
  <g>
    <ellipse cx={x} cy={y} rx={r} ry={r * 1.3} fill="#fff" stroke={INK} strokeWidth="3" />
    <ellipse cx={x + r * 2.2} cy={y} rx={r} ry={r * 1.3} fill="#fff" stroke={INK} strokeWidth="3" />
    <circle cx={x + 2} cy={y + 2} r={r * 0.45} fill={INK} />
    <circle cx={x + r * 2.2 + 2} cy={y + 2} r={r * 0.45} fill={INK} />
  </g>
)

const ART: Record<string, () => ReactNode> = {
  'noodle-dash': () => (
    <Frame bg="#3ccf8e" rays="rgba(255,255,255,.18)">
      <ellipse cx="160" cy="118" rx="140" ry="62" fill="#fff3d6" {...S} />
      <ellipse cx="160" cy="118" rx="110" ry="44" fill="none" stroke="#e8d3a3" strokeWidth="4" />
      <path d="M58 132 C90 80 130 160 170 110 S230 80 250 104" fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round" />
      <path d="M58 132 C90 80 130 160 170 110 S230 80 250 104" fill="none" stroke="#ffc21a" strokeWidth="17" strokeLinecap="round" />
      <circle cx="252" cy="102" r="20" fill="#ffc21a" {...S} />
      <Eyes x={244} y={96} r={6} />
      <circle cx="92" cy="152" r="13" fill="#b3121b" {...S} />
      <circle cx="210" cy="150" r="13" fill="#b3121b" {...S} />
      <circle cx="120" cy="86" r="11" fill="#b3121b" {...S} />
      <path d="M86 146l4-4M204 144l4-4" stroke="#fff" strokeWidth="3" />
    </Frame>
  ),
  'brick-bonanza': () => (
    <Frame bg="#2a7be4" dots="rgba(255,255,255,.15)">
      {[0, 1, 2].map((row) =>
        [0, 1, 2, 3, 4, 5].map((c) => (
          <rect key={`${row}-${c}`} x={14 + c * 50} y={18 + row * 26} width="44" height="20" rx="4" fill={['#e8202a', '#ffc21a', '#ff7eb6'][row]} {...S} strokeWidth={4} opacity={row === 2 && (c === 2 || c === 3) ? 0 : 1} />
        )),
      )}
      <g stroke={INK} strokeWidth="4" strokeLinecap="round">
        <path d="M150 74l-10-10M170 74l10-12M160 70v-14" />
      </g>
      <circle cx="160" cy="112" r="14" fill="#fff" {...S} />
      <path d="M140 128l-20 22M150 132l-12 26" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <rect x="110" y="168" width="100" height="18" rx="9" fill="#fff3d6" {...S} />
    </Frame>
  ),
  'stack-2048': () => (
    <Frame bg="#ffc21a" rays="rgba(255,255,255,.25)">
      <rect x="70" y="20" width="180" height="164" rx="14" fill="#14204a" {...S} />
      {[
        ['2', '#fff3d6', 0, 0],
        ['4', '#ffe08a', 1, 0],
        ['8', '#ff9f43', 2, 0],
        ['16', '#ff7eb6', 0, 1],
        ['32', '#e8202a', 1, 1],
        ['64', '#8b5cf6', 2, 1],
        ['128', '#2a7be4', 0, 2],
        ['2048', '#3ccf8e', 1, 2],
      ].map(([n, c, x, y]) => (
        <g key={String(n)} transform={`translate(${82 + Number(x) * 54} ${32 + Number(y) * 50}) ${n === '2048' ? 'rotate(-6 50 21)' : ''}`}>
          <rect width={n === '2048' ? 102 : 46} height="42" rx="8" fill={String(c)} {...S} strokeWidth={4} />
          <text x={n === '2048' ? 51 : 23} y="30" textAnchor="middle" fontFamily="Luckiest Guy" fontSize={n === '2048' ? 26 : String(n).length > 2 ? 16 : 22} fill={INK}>
            {n}
          </text>
        </g>
      ))}
    </Frame>
  ),
  'flap-jack': () => (
    <Frame bg="#8fd3ff" dots="rgba(255,255,255,.4)">
      <rect x="210" y="-10" width="50" height="70" fill="#e8202a" {...S} />
      <rect x="202" y="50" width="66" height="18" fill="#e8202a" {...S} />
      <rect x="210" y="140" width="50" height="70" fill="#e8202a" {...S} />
      <rect x="202" y="132" width="66" height="18" fill="#e8202a" {...S} />
      <path d="M216 68v14c0 6 6 6 6 0v-10" fill="#b3121b" stroke={INK} strokeWidth="3" />
      <g transform="rotate(-12 120 100)">
        <path d="M84 92c-30-30-50-6-40 8 10-8 26-10 40 2z" fill="#fff" {...S} />
        <ellipse cx="120" cy="104" rx="44" ry="20" fill="#e09a00" {...S} />
        <ellipse cx="120" cy="96" rx="44" ry="20" fill="#ffc21a" {...S} />
        <rect x="108" y="84" width="22" height="12" rx="3" fill="#fff3d6" stroke={INK} strokeWidth="3" />
        <path d="M150 104c6 14 4 22 0 28" stroke="#b3121b" strokeWidth="6" strokeLinecap="round" fill="none" />
        <Eyes x={126} y={102} r={5} />
      </g>
      <path d="M20 160h40M30 176h30" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </Frame>
  ),
  'paddle-panic': () => (
    <Frame bg="#8b5cf6" dots="rgba(255,255,255,.12)">
      <rect x="20" y="20" width="280" height="160" rx="10" fill="#14204a" {...S} />
      <path d="M160 26v148" stroke="#fff3d6" strokeWidth="5" strokeDasharray="12 10" />
      <rect x="40" y="70" width="16" height="60" rx="5" fill="#ffc21a" {...S} strokeWidth={4} />
      <rect x="264" y="56" width="16" height="60" rx="5" fill="#e8202a" {...S} strokeWidth={4} />
      <circle cx="190" cy="120" r="11" fill="#fff" {...S} strokeWidth={4} />
      <path d="M150 140h20M140 130h18M146 150h18" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <text x="120" y="64" fontFamily="Luckiest Guy" fontSize="34" fill="#fff3d6" textAnchor="middle">3</text>
      <text x="200" y="64" fontFamily="Luckiest Guy" fontSize="34" fill="#fff3d6" textAnchor="middle">2</text>
    </Frame>
  ),
  'toon-match': () => (
    <Frame bg="#ff7eb6" rays="rgba(255,255,255,.2)">
      {[
        [40, 40, -10, '#2a7be4', false],
        [118, 30, 4, '#fff3d6', true],
        [196, 42, 12, '#fff3d6', true],
      ].map(([x, y, r, c, face], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r} 40 56)`}>
          <rect width="80" height="112" rx="10" fill={String(c)} {...S} />
          {face ? (
            <g>
              <polygon points="40,24 47,44 68,44 51,57 58,78 40,65 22,78 29,57 12,44 33,44" fill="#ffc21a" {...S} strokeWidth={4} />
            </g>
          ) : (
            <g>
              <rect x="10" y="10" width="60" height="92" rx="6" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="6 6" />
              <text x="40" y="70" textAnchor="middle" fontFamily="Luckiest Guy" fontSize="40" fill="#fff" stroke={INK} strokeWidth="2">?</text>
            </g>
          )}
        </g>
      ))}
    </Frame>
  ),
  'kaboom-field': () => (
    <Frame bg="#9be37a" dots="rgba(0,0,0,.1)">
      {Array.from({ length: 5 }).map((_, r) =>
        Array.from({ length: 8 }).map((_, c) => (
          <rect key={`${r}${c}`} x={10 + c * 38} y={8 + r * 38} width="34" height="34" rx="5" fill={(r + c) % 3 === 0 ? '#fff3d6' : '#3ccf8e'} stroke={INK} strokeWidth="3" />
        )),
      )}
      <text x="27" y="36" textAnchor="middle" fontFamily="Luckiest Guy" fontSize="22" fill="#2a7be4">1</text>
      <text x="141" y="74" textAnchor="middle" fontFamily="Luckiest Guy" fontSize="22" fill="#e8202a">2</text>
      <g transform="translate(176 92) rotate(-18)">
        <rect x="-14" y="-30" width="28" height="64" rx="6" fill="#e8202a" {...S} />
        <rect x="-14" y="-12" width="28" height="8" fill="#ffc21a" stroke={INK} strokeWidth="3" />
        <path d="M0 -30 C 4 -44 14 -46 20 -52" fill="none" stroke={INK} strokeWidth="4" />
        <polygon points="22,-64 26,-54 36,-54 28,-48 31,-38 22,-44 13,-38 16,-48 8,-54 18,-54" fill="#ffc21a" stroke={INK} strokeWidth="3" />
      </g>
      <g transform="translate(250 130)">
        <path d="M0 40V0" stroke={INK} strokeWidth="5" />
        <path d="M0 0l30 10-30 12z" fill="#e8202a" {...S} strokeWidth={4} />
      </g>
    </Frame>
  ),
  'tic-tac-toon': () => (
    <Frame bg="#2a7be4" rays="rgba(255,255,255,.1)">
      <rect x="80" y="14" width="160" height="172" rx="14" fill="#fff3d6" {...S} />
      <path d="M134 28v144M186 28v144M94 72h132M94 126h132" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M100 34l24 26M124 34l-24 26" stroke="#e8202a" strokeWidth="9" strokeLinecap="round" />
      <path d="M150 88l24 26M174 88l-24 26" stroke="#e8202a" strokeWidth="9" strokeLinecap="round" />
      <circle cx="210" cy="48" r="15" fill="none" stroke="#2a7be4" strokeWidth="9" />
      <circle cx="112" cy="150" r="15" fill="none" stroke="#2a7be4" strokeWidth="9" />
      <path d="M100 34l112 120" stroke="#ffc21a" strokeWidth="8" strokeLinecap="round" opacity="0.9" />
    </Frame>
  ),
  'bonk-a-bot': () => (
    <Frame bg="#ffc21a" rays="rgba(255,255,255,.25)">
      <ellipse cx="160" cy="168" rx="80" ry="22" fill="#14204a" {...S} />
      <rect x="126" y="70" width="68" height="88" rx="12" fill="#c0c7d8" {...S} />
      <rect x="138" y="90" width="44" height="22" rx="6" fill="#14204a" stroke={INK} strokeWidth="3" />
      <circle cx="150" cy="101" r="5" fill="#3ccf8e" />
      <circle cx="170" cy="101" r="5" fill="#3ccf8e" />
      <path d="M160 70V50" stroke={INK} strokeWidth="5" />
      <circle cx="160" cy="46" r="7" fill="#e8202a" {...S} strokeWidth={4} />
      <path d="M144 132h32" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <g transform="rotate(-30 230 60)">
        <rect x="222" y="40" width="14" height="90" rx="5" fill="#b37a3c" {...S} />
        <rect x="196" y="20" width="66" height="36" rx="10" fill="#e8202a" {...S} />
      </g>
      <g stroke={INK} strokeWidth="5" strokeLinecap="round">
        <path d="M110 60l10 10M104 84h14M206 106l12-4" />
      </g>
    </Frame>
  ),
  'star-catcher': () => (
    <Frame bg="#14204a" dots="rgba(255,255,255,.1)">
      {[
        [60, 40, 18],
        [150, 24, 13],
        [250, 50, 20],
        [200, 96, 12],
        [96, 100, 14],
      ].map(([x, y, r], i) => (
        <polygon
          key={i}
          points={Array.from({ length: 10 })
            .map((_, k) => {
              const rr = k % 2 ? r * 0.45 : r
              const a = -Math.PI / 2 + (k * Math.PI) / 5
              return `${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`
            })
            .join(' ')}
          fill="#ffc21a"
          {...S}
          strokeWidth={4}
        />
      ))}
      <circle cx="280" cy="120" r="15" fill="#222" {...S} strokeWidth={4} />
      <path d="M284 106c4-8 10-10 14-12" stroke={INK} strokeWidth="4" fill="none" />
      <circle cx="299" cy="93" r="5" fill="#ff9f43" />
      <path d="M110 150h100l-12 40h-76z" fill="#e8202a" {...S} />
      <path d="M116 160h88M122 172h76" stroke="#ffc21a" strokeWidth="5" />
      <path d="M108 150c10-20 94-20 104 0" fill="none" stroke={INK} strokeWidth="6" />
    </Frame>
  ),
  'simon-zap': () => (
    <Frame bg="#3ccf8e" rays="rgba(255,255,255,.18)">
      <circle cx="160" cy="100" r="88" fill={INK} />
      <path d="M160 100V18a82 82 0 0 0-82 82z" fill="#e8202a" {...S} />
      <path d="M160 100V18a82 82 0 0 1 82 82z" fill="#ffc21a" {...S} />
      <path d="M160 100h-82a82 82 0 0 0 82 82z" fill="#2a7be4" {...S} />
      <path d="M160 100h82a82 82 0 0 1-82 82z" fill="#fff" {...S} />
      <circle cx="160" cy="100" r="28" fill="#14204a" {...S} />
      <path d="M164 80l-14 22h12l-6 18 16-24h-12z" fill="#ffc21a" stroke={INK} strokeWidth="2" />
      <g stroke="#fff" strokeWidth="5" strokeLinecap="round">
        <path d="M200 50l12-12M222 64l16-6" />
      </g>
    </Frame>
  ),
  'asteroid-alley': () => (
    <Frame bg="#1d2c60" dots="rgba(255,255,255,.12)">
      <path d="M20 60l230-40M0 140l200-30M90 196l230-50" stroke="rgba(255,255,255,.25)" strokeWidth="3" />
      <path d="M210 40c20-10 44 0 46 22s-14 38-36 34-36-16-34-30 10-20 24-26z" fill="#a0785a" {...S} />
      <circle cx="226" cy="60" r="7" fill="#7a5a40" />
      <path d="M40 130c14-10 34-4 36 12s-10 26-26 24-22-24-10-36z" fill="#a0785a" {...S} />
      <g transform="rotate(-30 150 120)">
        <path d="M150 80c16 14 18 50 8 70h-16c-10-20-8-56 8-70z" fill="#fff3d6" {...S} />
        <circle cx="150" cy="110" r="8" fill="#8fd3ff" stroke={INK} strokeWidth="4" />
        <path d="M142 140l-14 14 16-2M158 140l14 14-16-2" fill="#e8202a" {...S} strokeWidth={4} />
        <path d="M144 152c0 16 6 22 6 22s6-6 6-22" fill="#ffc21a" {...S} strokeWidth={4} />
      </g>
      <rect x="250" y="140" width="24" height="30" rx="4" fill="#3ccf8e" {...S} strokeWidth={4} />
      <text x="262" y="162" textAnchor="middle" fontFamily="Luckiest Guy" fontSize="16" fill={INK}>F</text>
    </Frame>
  ),
}

export function GameThumb({ id, className }: { id: string; className?: string }) {
  const Art = ART[id]
  return <div className={className}>{Art ? <Art /> : <Frame bg="#e8202a"><text x="160" y="110" textAnchor="middle" fontFamily="Luckiest Guy" fontSize="40" fill="#fff">?</text></Frame>}</div>
}
