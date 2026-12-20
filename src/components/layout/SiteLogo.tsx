import { LOGO_BOTTOM, LOGO_SWASH, LOGO_TOP, LOGO_VIEWBOX } from './logo.gen'

// stacked script wordmark. paths come from scripts/logo/build-logo.mjs
export function SiteLogo({ className = '', color = 'var(--logo, #b4a79c)' }: { className?: string; color?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} className={className} role="img" aria-label="Redline">
      <g fill={color}>
        <path d={LOGO_TOP} />
        <path d={LOGO_BOTTOM} />
        <path d={LOGO_SWASH} />
      </g>
    </svg>
  )
}
