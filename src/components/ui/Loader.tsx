import { lazy, Suspense } from 'react'
import loaderData from '../../assets/lottie/loader.json'
import { useSettings, motionReduced } from '../../store/settings'
import { Riff } from '../art/Riff'

const LottiePlayer = lazy(() => import('./LottiePlayer'))

/** Old-school preloader: Riff, a spinning star (Lottie) and a barber-pole bar, since we can't know the real percentage. */
export function Loader({ label = 'Loading…', className = '' }: { label?: string; className?: string }) {
  const reduced = motionReduced(useSettings((s) => s.motion))
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-2 py-8 ${className}`}>
      <Riff pose="run" mood="grin" className={`riff-opt h-20 w-20 ${reduced ? '' : 'anim-bob'}`} title="Riff running" />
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
