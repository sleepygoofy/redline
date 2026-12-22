// site tiles for the wall. these open the real site inside redline, through the built-in connection.
// no logos, just the name in the site's colours (lettering done in css)

export interface SiteTile {
  id: string
  name: string
  url: string
  bg: string
  fg: string
  note?: string
}

export const SITES: SiteTile[] = [
  { id: 'tiktok', name: 'TikTok', url: 'https://www.tiktok.com/', bg: '#010101', fg: '#fe2c55', note: 'Videos can load slowly, and logging in may not work.' },
  { id: 'soundcloud', name: 'SoundCloud', url: 'https://soundcloud.com/', bg: '#ff5500', fg: '#fff' },
  { id: 'twitch', name: 'Twitch', url: 'https://www.twitch.tv/', bg: '#9146ff', fg: '#fff' },
  { id: 'discord', name: 'Discord', url: 'https://discord.com/app', bg: '#5865f2', fg: '#fff', note: 'Discord often blocks logging in from here.' },
  { id: 'reddit', name: 'Reddit', url: 'https://www.reddit.com/', bg: '#ff4500', fg: '#fff' },
  { id: 'spotify', name: 'Spotify', url: 'https://open.spotify.com/', bg: '#121212', fg: '#1ed760' },
  { id: 'google', name: 'Google', url: 'https://www.google.com/', bg: '#fff', fg: '#4285f4' },
  { id: 'wikipedia', name: 'Wikipedia', url: 'https://en.wikipedia.org/', bg: '#f8f9fa', fg: '#202122' },
]

export const siteById = (id: string) => SITES.find((s) => s.id === id)
