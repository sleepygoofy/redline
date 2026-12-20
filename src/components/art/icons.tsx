import { memo, type ComponentType, type CSSProperties, type SVGProps } from 'react'
import { ICON_DATA, type IconLayer } from './icons.gen'

// our own hand-drawn icons (shapes live in scripts/icons/build-icons.mjs).
// same names + props as the phosphor ones they replaced so pages didnt have to change.
// weight="fill" is the default; heart/star/bookmark draw empty for any other weight.
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
  weight?: 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone'
  size?: number | string
  color?: string
  mirrored?: boolean
  className?: string
  style?: CSSProperties
}
export type Icon = ComponentType<IconProps>

const INK = '#1a1614'

// the icons were drawn in colour for the old site. on the dark site they're drawn in one colour
// (currentColor): ink lines stay solid, colour fills turn into a faint wash, the little white
// shine marks get dropped. same hand-drawn wobble either way.
function mono(l: IconLayer, hollow: boolean) {
  const white = l.stroke === '#fff' || l.stroke === '#ffffff'
  if (white && (l.w ?? 0) <= 1.8) return null
  const p: Record<string, string | number | undefined> = { d: l.d, transform: l.tf }
  if (l.fill) {
    const solid = l.fill === INK
    p.fill = hollow && l.main ? 'none' : 'currentColor'
    p.fillOpacity = solid ? 1 : l.main ? 0.9 : 0.28
  } else p.fill = 'none'
  if (l.stroke) {
    p.stroke = 'currentColor'
    p.strokeWidth = l.w
    if (l.stroke !== INK && !white) p.strokeOpacity = 0.35
  }
  // outline for filled shapes that had no stroke of their own
  if (l.fill && !l.stroke && !(p.fillOpacity === 1)) {
    p.stroke = 'currentColor'
    p.strokeWidth = 2
  }
  return p
}

function make(name: string): Icon {
  const layers: IconLayer[] = ICON_DATA[name] ?? []
  const C = memo(function HandIcon({ weight = 'fill', size = '1em', color, mirrored, className, style, ...rest }: IconProps) {
    const hollow = weight !== 'fill' && layers.some((l) => l.main)
    const shown = hollow ? layers.filter((l) => !l.onlyFill) : layers
    return (
      <svg
        viewBox="-2 -2 36 36"
        width={size}
        height={size}
        aria-hidden={rest['aria-label'] ? undefined : true}
        focusable="false"
        className={`hand-icon shrink-0 ${className ?? ''}`}
        style={{ verticalAlign: '-0.15em', overflow: 'visible', color, ...style }}
        {...rest}
      >
        <g transform={mirrored ? 'translate(32 0) scale(-1 1)' : undefined} strokeLinecap="round" strokeLinejoin="round">
          {shown.map((l, i) => {
            const p = mono(l, hollow)
            return p && <path key={i} {...p} />
          })}
        </g>
      </svg>
    )
  })
  C.displayName = `${name}Icon`
  return C
}

export const ArrowClockwiseIcon = make('ArrowClockwise')
export const ArrowCounterClockwiseIcon = make('ArrowCounterClockwise')
export const ArrowDownIcon = make('ArrowDown')
export const ArrowLeftIcon = make('ArrowLeft')
export const ArrowRightIcon = make('ArrowRight')
export const ArrowSquareOutIcon = make('ArrowSquareOut')
export const ArrowUpIcon = make('ArrowUp')
export const ArrowsOutIcon = make('ArrowsOut')
export const BookOpenIcon = make('BookOpen')
export const BookmarkSimpleIcon = make('BookmarkSimple')
export const CheckCircleIcon = make('CheckCircle')
export const ClockCounterClockwiseIcon = make('ClockCounterClockwise')
export const ConfettiIcon = make('Confetti')
export const DownloadSimpleIcon = make('DownloadSimple')
export const FaceIcon = make('Face')
export const FilmSlateIcon = make('FilmSlate')
export const FilmStripIcon = make('FilmStrip')
export const FireIcon = make('Fire')
export const FlagIcon = make('Flag')
export const FloppyDiskIcon = make('FloppyDisk')
export const GameControllerIcon = make('GameController')
export const GearSixIcon = make('GearSix')
export const GhostIcon = make('Ghost')
export const GlobeHemisphereWestIcon = make('GlobeHemisphereWest')
export const GlobeIcon = make('Globe')
export const HeartIcon = make('Heart')
export const HouseIcon = make('House')
export const InfoIcon = make('Info')
export const JoystickIcon = make('Joystick')
export const KeyboardIcon = make('Keyboard')
export const LayoutIcon = make('Layout')
export const LightningIcon = make('Lightning')
export const LinkIcon = make('Link')
export const ListIcon = make('List')
export const MagnifyingGlassIcon = make('MagnifyingGlass')
export const MonitorIcon = make('Monitor')
export const NewspaperIcon = make('Newspaper')
export const PaletteIcon = make('Palette')
export const PencilSimpleIcon = make('PencilSimple')
export const PlanetIcon = make('Planet')
export const PlayIcon = make('Play')
export const PlugIcon = make('Plug')
export const PlugsConnectedIcon = make('PlugsConnected')
export const PlusIcon = make('Plus')
export const PopcornIcon = make('Popcorn')
export const ProhibitIcon = make('Prohibit')
export const QuestionIcon = make('Question')
export const RocketIcon = make('Rocket')
export const ShieldCheckIcon = make('ShieldCheck')
export const ShuffleIcon = make('Shuffle')
export const SpeakerHighIcon = make('SpeakerHigh')
export const StarIcon = make('Star')
export const TelevisionIcon = make('Television')
export const TrashIcon = make('Trash')
export const TrophyIcon = make('Trophy')
export const UploadSimpleIcon = make('UploadSimple')
export const UserIcon = make('User')
export const UsersIcon = make('Users')
export const WarningIcon = make('Warning')
export const XIcon = make('X')
export const YoutubeLogoIcon = make('YoutubeLogo')
