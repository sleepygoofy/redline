import { FilmSlateIcon, GameControllerIcon, GearSixIcon, GlobeIcon, HouseIcon, ShieldCheckIcon, YoutubeLogoIcon, type Icon } from '@phosphor-icons/react'

export interface NavItem {
  to: string
  label: string
  icon: Icon
  color: string
  ink: string
}

export const NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: HouseIcon, color: '#ffc21a', ink: '#111' },
  { to: '/games', label: 'Games', icon: GameControllerIcon, color: '#3ccf8e', ink: '#111' },
  { to: '/movies', label: 'Movies', icon: FilmSlateIcon, color: '#ff7eb6', ink: '#111' },
  { to: '/youtube', label: 'YouTube', icon: YoutubeLogoIcon, color: '#fff3d6', ink: '#111' },
  { to: '/browser', label: 'Browser', icon: GlobeIcon, color: '#8fd3ff', ink: '#111' },
  { to: '/proxy', label: 'Proxy', icon: ShieldCheckIcon, color: '#c4b5fd', ink: '#111' },
  { to: '/settings', label: 'Settings', icon: GearSixIcon, color: '#ffffff', ink: '#111' },
]
