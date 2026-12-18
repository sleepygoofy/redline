import type { Video } from '../lib/youtube'

/** Every id below was checked against YouTube's oEmbed endpoint when this list was made. */
export const POPULAR_VIDEOS: Video[] = [
  { id: 'h6fcK_fRYaI', title: 'The Egg - A Short Story', channel: 'Kurzgesagt – In a Nutshell' },
  { id: 'xoxhDk-hwuo', title: 'Glitter Bomb 1.0 vs Porch Pirates', channel: 'Mark Rober' },
  { id: 'jNQXAC9IVRw', title: 'Me at the zoo', channel: 'jawed' },
  { id: 'dQw4w9WgXcQ', title: 'Never Gonna Give You Up (Official Video)', channel: 'Rick Astley' },
  { id: 'fJ9rUzIMcZQ', title: 'Bohemian Rhapsody (Official Video Remastered)', channel: 'Queen Official' },
  { id: 'OPf0YbXqDm0', title: 'Uptown Funk (Official Video) ft. Bruno Mars', channel: 'Mark Ronson' },
  { id: 'y6120QOlsfU', title: 'Sandstorm', channel: 'Darude' },
  { id: 'ZZ5LpwO-An4', title: 'HEYYEYAAEYAAAEYAEYAA', channel: 'ProtoOfSnagem' },
  { id: 'kJQP7kiw5Fk', title: 'Despacito ft. Daddy Yankee', channel: 'Luis Fonsi' },
  { id: 'JGwWNGJdvx8', title: 'Shape of You (Official Music Video)', channel: 'Ed Sheeran' },
  { id: 'hTWKbfoikeg', title: 'Smells Like Teen Spirit (Official Music Video)', channel: 'Nirvana' },
  { id: 'XqZsoesa55w', title: 'Baby Shark Dance', channel: 'Pinkfong' },
]

export interface Channel {
  handle: string
  name: string
  blurb: string
  color: string
}

export const FEATURED_CHANNELS: Channel[] = [
  { handle: 'kurzgesagt', name: 'Kurzgesagt', blurb: 'Science explained with gorgeous animation', color: '#2a7be4' },
  { handle: 'MarkRober', name: 'Mark Rober', blurb: 'Engineering experiments & big builds', color: '#ffc21a' },
  { handle: 'veritasium', name: 'Veritasium', blurb: 'Mind-bending science stories', color: '#e8202a' },
  { handle: 'CartoonNetwork', name: 'Cartoon Network', blurb: 'Official clips & full episodes', color: '#111111' },
  { handle: 'Nickelodeon', name: 'Nickelodeon', blurb: 'Official Nick clips & classics', color: '#ff7a00' },
  { handle: 'NintendoAmerica', name: 'Nintendo of America', blurb: 'Trailers, Directs & game news', color: '#e60012' },
  { handle: 'TEDEd', name: 'TED-Ed', blurb: 'Animated lessons worth sharing', color: '#3ccf8e' },
  { handle: 'smartereveryday', name: 'SmarterEveryDay', blurb: 'Slow-motion science adventures', color: '#8b5cf6' },
]

export const QUICK_LINKS = [
  { label: 'YouTube Home', url: 'https://www.youtube.com/' },
  { label: 'Music', url: 'https://music.youtube.com/' },
  { label: 'Gaming', url: 'https://www.youtube.com/gaming' },
  { label: 'Shorts', url: 'https://www.youtube.com/shorts' },
  { label: 'YouTube Kids', url: 'https://www.youtubekids.com/' },
]
