import { FilmSlateIcon, GameControllerIcon, GearSixIcon, GlobeIcon, HouseIcon, ShieldCheckIcon, YoutubeLogoIcon, type Icon } from '../art/icons'

export interface NavItem {
  to: string
  label: string
  icon: Icon
  // where the dot lands on the map when you hover it in the big menu. mostly just for fun,
  // except browser -> geneva, where the web started (CERN)
  pin?: [number, number]
}

export const NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: HouseIcon },
  { to: '/games', label: 'Games', icon: GameControllerIcon, pin: [139.7, 35.7] },
  { to: '/movies', label: 'Movies', icon: FilmSlateIcon, pin: [-118.3, 34.1] },
  { to: '/youtube', label: 'YouTube', icon: YoutubeLogoIcon, pin: [-46.6, -23.5] },
  { to: '/browser', label: 'Browser', icon: GlobeIcon, pin: [6.1, 46.2] },
  { to: '/proxy', label: 'Proxy', icon: ShieldCheckIcon, pin: [-21.9, 64.1] },
  { to: '/settings', label: 'Settings', icon: GearSixIcon, pin: [151.2, -33.9] },
]
