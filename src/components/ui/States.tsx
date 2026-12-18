import type { ReactNode } from 'react'
import { ArrowClockwiseIcon, WarningIcon } from '@phosphor-icons/react'
import { Riff, type RiffMood, type RiffPose } from '../art/Riff'

export function ErrorState({ title = 'Oops! Something went wrong.', message, onRetry, children }: { title?: string; message?: string; onRetry?: () => void; children?: ReactNode }) {
  return (
    <div role="alert" className="mx-auto flex max-w-lg items-start gap-3 border border-[#d9a400] bg-[#fff8d6] p-3 text-[#3a2a00]">
      <Riff pose="head" mood="dizzy" className="riff-opt h-16 w-16 shrink-0" />
      <div className="min-w-0">
        <h3 className="flex items-center gap-1.5 text-[1rem] font-bold text-red">
          <WarningIcon weight="fill" /> {title}
        </h3>
        {message && <p className="mt-1 text-[0.92rem]">{message}</p>}
        {children}
        {onRetry && (
          <button className="btn-arcade btn-gold btn-sm mt-2" onClick={onRetry}>
            <ArrowClockwiseIcon weight="bold" /> Try again
          </button>
        )}
      </div>
    </div>
  )
}

export function EmptyState({ title, message, mood = 'sly', pose = 'head', action }: { title: string; message?: string; mood?: RiffMood; pose?: RiffPose; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border border-dashed border-line p-3">
      <Riff pose={pose} mood={mood} className="riff-opt h-14 w-14 shrink-0" />
      <div className="min-w-0">
        <p className="font-bold">{title}</p>
        {message && <p className="text-[0.88rem] text-muted">{message}</p>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  )
}
