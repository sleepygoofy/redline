import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export type BoxTone = 'red' | 'gold' | 'blue' | 'navy' | 'gray' | 'green'

/** A content module with a glossy title bar: the basic building block of every page. */
export function Box({
  title,
  icon,
  tone = 'red',
  action,
  children,
  className = '',
  bodyClass = 'box-body',
  id,
  as: Tag = 'section',
  h = 'h2',
}: {
  title: ReactNode
  icon?: ReactNode
  tone?: BoxTone
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClass?: string
  id?: string
  as?: 'section' | 'aside' | 'div'
  /** Use h1 for the page's main box. */
  h?: 'h1' | 'h2'
}) {
  const Heading = h
  const headId = id ? `${id}-title` : undefined
  return (
    <Tag id={id} className={`box min-w-0 ${className}`} aria-labelledby={headId}>
      <div className={`box-head gloss-${tone}`}>
        {icon && <span className="flex shrink-0 items-center">{icon}</span>}
        <Heading id={headId} className="min-w-0 flex-1 truncate">
          {title}
        </Heading>
        {action && <span className="shrink-0">{action}</span>}
      </div>
      <div className={bodyClass}>{children}</div>
    </Tag>
  )
}

/** "You are here" trail. */
export function Crumbs({ trail }: { trail: Array<[string, string?]> }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-2 text-[0.85rem] text-muted">
      You are here:{' '}
      {trail.map(([label, to], i) => (
        <span key={label + i}>
          {i > 0 && <span className="mx-1">»</span>}
          {to ? (
            <Link to={to} className="link">
              {label}
            </Link>
          ) : (
            <b className="text-text">{label}</b>
          )}
        </span>
      ))}
    </nav>
  )
}

/** Three-column portal layout that stacks on small screens (main content first). */
export function Columns({ left, right, children, leftWidth = 190, rightWidth = 200 }: { left?: ReactNode; right?: ReactNode; children: ReactNode; leftWidth?: number; rightWidth?: number }) {
  const cols = [left ? `${leftWidth}px` : null, 'minmax(0,1fr)', right ? `${rightWidth}px` : null].filter(Boolean).join(' ')
  return (
    <div className="grid gap-2.5 lg:[grid-template-columns:var(--cols)]" style={{ ['--cols' as string]: cols }}>
      {left && <div className="order-2 min-w-0 space-y-2.5 lg:order-none">{left}</div>}
      <div className="order-1 min-w-0 space-y-2.5 lg:order-none">{children}</div>
      {right && <div className="order-3 min-w-0 space-y-2.5 lg:order-none">{right}</div>}
    </div>
  )
}
