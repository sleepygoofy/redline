import { lazy, Suspense } from 'react'
import loaderData from '../../assets/lottie/loader.json'
import { useSettings, motionReduced } from '../../store/settings'
import { Spin } from '../art/Spin'

const LottiePlayer = lazy(() => import('./LottiePlayer'))

// spin + a sliding bar. we never know the real percent so we don't pretend to
export function Loader({ label = 'Loading…', className = '' }: { label?: string; className?: string }) {
  const reduced = motionReduced(useSettings((s) => s.motion))
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-2 py-8 ${className}`}>
      <Spin pose="wave" mood="grin" className={`riff-opt h-24 w-auto ${reduced ? '' : 'anim-bob'}`} title="Spin waving" />
      <div className="flex items-center gap-1.5">
        {!reduced && (
          <Suspense fallback={null}>
            <LottiePlayer data={loaderData} className="h-6 w-6" />
          </Suspense>
        )}
        <p className="pixel-16">{label}</p>
      </div>
      <div className="loadbar w-48" aria-hidden />
    </div>
  )
}
