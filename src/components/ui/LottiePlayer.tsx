import { LottieLight } from 'lottie-react'

/** Split out so the Lottie runtime is only downloaded when an animation is actually shown. */
export default function LottiePlayer({ data, loop = true, className }: { data: object; loop?: boolean; className?: string }) {
  return <LottieLight src={data} autoplay loop={loop} className={className} aria-hidden />
}
