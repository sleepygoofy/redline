import type { ReactNode } from 'react'
import type { GameCategory } from '../../data/games'

const INK = '#1a1614'
const S = { stroke: INK, strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

/** Tiny hand-inked spot illustrations, one per game category. */
const ICONS: Record<GameCategory, ReactNode> = {
  Racing: (
    <g>
      <path d="M6 36h52M10 42h14" {...S} opacity=".5" />
      <path d="M12 34l6-12h24l10 8h6c3 0 4 2 4 4v2H12z" fill="#e3262e" {...S} />
      <path d="M22 24h8v6h-12z M34 24h6l6 6H34z" fill="#9fd0f0" {...S} strokeWidth={2.5} />
      <circle cx="22" cy="36" r="6" fill={INK} />
      <circle cx="48" cy="36" r="6" fill={INK} />
      <circle cx="22" cy="36" r="2" fill="#f6ead0" />
      <circle cx="48" cy="36" r="2" fill="#f6ead0" />
    </g>
  ),
  Sports: (
    <g>
      <circle cx="32" cy="30" r="17" fill="#f8bd2a" {...S} />
      <path d="M15 30h34M32 13v34M20 18c8 6 8 18 0 24M44 18c-8 6-8 18 0 24" fill="none" {...S} strokeWidth={2.5} />
      <path d="M50 12l4-4M52 18h6" {...S} />
    </g>
  ),
  Action: (
    <g>
      <circle cx="28" cy="34" r="14" fill="#2a2834" {...S} />
      <rect x="23" y="16" width="10" height="6" fill="#777" {...S} strokeWidth={2.5} />
      <path d="M28 16c2-6 8-8 12-6" fill="none" {...S} />
      <path d="M42 8l2 4 4-2-2 4 4 2-4 1 1 4-3-3-3 3 0-4-4-1 4-2z" fill="#f8bd2a" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <circle cx="23" cy="29" r="3" fill="#888" />
    </g>
  ),
  Skill: (
    <g>
      <circle cx="36" cy="12" r="5" fill="#f6ead0" {...S} />
      <path d="M34 18l-6 14 10 6-4 12M28 32l-10 2M34 22l12 4" fill="none" {...S} strokeWidth={3.5} />
      <path d="M6 50l8-8 8 8 8-8 8 8 8-8 8 8" fill="none" stroke="#e3262e" strokeWidth={3} strokeLinejoin="round" />
    </g>
  ),
  Adventure: (
    <g>
      <path d="M8 50l16-30 10 14 8-10 14 26z" fill="#4fbf8b" {...S} />
      <path d="M24 20l-4 8 4-2 4 4z" fill="#f6ead0" stroke={INK} strokeWidth={2} />
      <path d="M44 8v14M44 8l10 4-10 4" fill="#e3262e" {...S} strokeWidth={2.5} />
    </g>
  ),
  Puzzle: (
    <g>
      <path d="M12 16h12c0-6 10-6 10 0h12v12c6 0 6 10 0 10v12H34c0-6-10-6-10 0H12V38c6 0 6-10 0-10z" fill="#2f74c8" {...S} />
      <path d="M18 22l4-2" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
    </g>
  ),
  Arcade: (
    <g>
      <rect x="10" y="34" width="44" height="16" rx="5" fill="#e3262e" {...S} />
      <path d="M24 34V20" {...S} strokeWidth={4} />
      <circle cx="24" cy="16" r="7" fill="#f8bd2a" {...S} />
      <circle cx="40" cy="42" r="4" fill="#9fd0f0" {...S} strokeWidth={2.5} />
      <circle cx="49" cy="40" r="3" fill="#4fbf8b" {...S} strokeWidth={2.5} />
    </g>
  ),
  Brain: (
    <g>
      <path d="M32 50V42M26 42h12" {...S} />
      <path d="M32 8c-10 0-16 7-16 15 0 6 4 9 6 12 1 2 2 4 2 7h16c0-3 1-5 2-7 2-3 6-6 6-12 0-8-6-15-16-15z" fill="#f8bd2a" {...S} />
      <path d="M8 14l5 3M56 14l-5 3M32 1v3" {...S} />
    </g>
  ),
  Classic: (
    <g>
      <rect x="10" y="14" width="44" height="34" rx="6" fill="#c08a4e" {...S} />
      <rect x="16" y="20" width="26" height="22" rx="4" fill="#9fd0f0" {...S} strokeWidth={2.5} />
      <circle cx="48" cy="26" r="2.5" fill={INK} />
      <circle cx="48" cy="34" r="2.5" fill={INK} />
      <path d="M24 14l-6-8M36 14l6-8" {...S} />
    </g>
  ),
}

export function CategoryIcon({ category, className }: { category: GameCategory; className?: string }) {
  return (
    <svg viewBox="0 0 64 58" className={`wobble ${className ?? ''}`} aria-hidden>
      {ICONS[category]}
    </svg>
  )
}
