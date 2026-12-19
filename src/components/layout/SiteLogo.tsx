/**
 * The REDLINE wordmark, hand-lettered: chunky block letters drawn as paths (no font), each one leaning and
 * bobbing a little differently like a logo cut out and pasted by hand. Chrome-gold fill, ink outline,
 * drop shadow and a wobbly speed stripe. Pure SVG, no images.
 */
const LETTERS: Array<{ w: number; d: string; rot: number; dy: number }> = [
  // R
  { w: 35, rot: -3, dy: 1, d: 'M0 0.5H22.5C30 0 34.5 5 34 12C33.8 17.5 31 21 26.5 22.2L35 40H23L17 24.5H11.2V40H0.4ZM11 9.2V16.2H20C22.2 16.4 23.2 15 23.1 12.6C23 10.2 22 9 19.8 9.1Z' },
  // E
  { w: 31, rot: 2, dy: -1, d: 'M0.3 0H30.5L30 9.2H11V15.5H27.5V24H11.2V31H31V40.2H0Z' },
  // D
  { w: 36, rot: -1, dy: 0.5, d: 'M0 0.2H17C29.5 0 36.3 8 36 20.3C35.8 32 29 40.4 16.5 40H0.3ZM11 9.2V31H16C22 31.2 25.2 27 25 20C24.9 13 22 9 16.2 9.1Z' },
  // L
  { w: 29, rot: 3, dy: -1.5, d: 'M0.2 0H11.2V31H29.4L29 40.2H0Z' },
  // I
  { w: 11, rot: -2, dy: 0.5, d: 'M0 0.3H11.3L11 40H0.2Z' },
  // N
  { w: 35, rot: 1.5, dy: -0.5, d: 'M0 0H11L25 22.5V0.3H35.3L35 40H24L10.2 18V40.2H0.2Z' },
  // E
  { w: 31, rot: -2.5, dy: 1, d: 'M0 0.4H30.2L30.6 9H11.2V15.6H27.2V24.2H11V31.2H31.2L30.8 40H0.3Z' },
]

export function SiteLogo({ className = '' }: { className?: string }) {
  let x = 0
  const placed = LETTERS.map((l) => {
    const at = x
    x += l.w + 3.2
    return { ...l, at }
  })
  const letters = (fill: string, extra: Record<string, string | number> = {}) =>
    placed.map((l, i) => <path key={i} d={l.d} transform={`translate(${l.at} ${l.dy}) rotate(${l.rot} ${l.w / 2} 20)`} fill={fill} {...extra} />)

  return (
    <svg viewBox="0 0 300 62" className={className} role="img" aria-label="REDLINE">
      <defs>
        <linearGradient id="rl-chrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".42" stopColor="#ffe27a" />
          <stop offset=".5" stopColor="#ffb400" />
          <stop offset="1" stopColor="#ff8a00" />
        </linearGradient>
      </defs>
      {/* speed stripe, painted with a slightly shaky hand */}
      <path d="M8 50.5C70 49.6 170 50.4 258 49.8L252.5 57.2C170 56.6 80 57.4 2 56.8Z" fill="#1a0306" opacity=".55" />
      <path d="M14 46.2C90 45.6 190 46.6 276 45.8L271.2 51.2C190 50.6 90 51.4 9 50.9Z" fill="#ffc21a" />
      <g transform="translate(18 3) skewX(-12)">
        <g transform="translate(3 3)">{letters('#1a0306', { opacity: 0.6 })}</g>
        {letters('url(#rl-chrome)', { stroke: '#5a0408', strokeWidth: 2.6, strokeLinejoin: 'round', paintOrder: 'stroke' })}
        {/* hand-drawn shine on each letter */}
        {placed.map((l, i) => (
          <path key={i} d={`M3 4.5q${l.w * 0.3} -1.6 ${Math.min(l.w - 6, l.w * 0.55)} -0.4`} transform={`translate(${l.at} ${l.dy}) rotate(${l.rot} ${l.w / 2} 20)`} stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity=".9" />
        ))}
      </g>
    </svg>
  )
}
