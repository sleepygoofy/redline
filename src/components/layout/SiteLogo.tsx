/** The REDLINE wordmark: italic Arial Black, chrome-gold fill, speed stripe. Pure SVG, no images. */
export function SiteLogo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 62" className={className} role="img" aria-label="REDLINE">
      <defs>
        <linearGradient id="rl-chrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".45" stopColor="#ffe27a" />
          <stop offset=".5" stopColor="#ffb400" />
          <stop offset="1" stopColor="#ff8a00" />
        </linearGradient>
      </defs>
      {/* speed stripe */}
      <path d="M8 50h250l-6 7H2z" fill="#1a0306" opacity=".55" />
      <path d="M14 46h262l-5 5H9z" fill="#ffc21a" />
      <g fontFamily="'Arial Black','Archivo Black',Impact,sans-serif" fontSize="44" fontStyle="italic" letterSpacing="-1">
        <text x="13" y="45" fill="#1a0306" opacity=".6">
          REDLINE
        </text>
        <text x="10" y="42" fill="url(#rl-chrome)" stroke="#5a0408" strokeWidth="2.5" paintOrder="stroke">
          REDLINE
        </text>
      </g>
    </svg>
  )
}
