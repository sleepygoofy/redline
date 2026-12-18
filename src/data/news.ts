export interface NewsItem {
  date: string
  title: string
  body: string
  tag: 'NEW GAME' | 'UPDATE' | 'MOVIES' | 'HEADS UP'
  ticker: string
  link?: string
}

export const NEWS: NewsItem[] = [
  {
    date: '2026-12-17',
    tag: 'NEW GAME',
    title: '26 big-name games just rolled in!',
    body: 'Moto X3M, Fireboy & Watergirl, Basketball Stars, Vex, Bowmasters, Drift Boss and more now play right here, plus a live Discover feed with thousands more.',
    ticker: 'Moto X3M, Fireboy & Watergirl, Vex and more are here!',
    link: '/games',
  },
  {
    date: '2026-12-15',
    tag: 'NEW GAME',
    title: 'Asteroid Alley blasts off!',
    body: 'Our newest arcade game drops you in a tiny rocket in the middle of a space-rock storm. Grab fuel cans for bonus points.',
    ticker: 'NEW: Asteroid Alley just landed in the arcade!',
    link: '/games/asteroid-alley',
  },
  {
    date: '2026-12-08',
    tag: 'NEW GAME',
    title: 'Double feature: Star Catcher + Simon Zap',
    body: 'Star Catcher runs on PixiJS for buttery-smooth falling stars, and Simon Zap will test that memory of yours.',
    ticker: 'Star Catcher & Simon Zap are now playable',
    link: '/games/star-catcher',
  },
  {
    date: '2026-12-01',
    tag: 'MOVIES',
    title: 'Saturday Morning Cartoons, any day',
    body: 'The Movies section now streams classic cartoons, silent comedies and B-movies straight from the Internet Archive’s public-domain vaults.',
    ticker: 'Classic cartoons now streaming in Movies',
    link: '/movies',
  },
  {
    date: '2026-11-22',
    tag: 'UPDATE',
    title: 'Favorites, high scores & Night mode',
    body: 'Heart any game to pin it to your Favorites. Your best scores are saved on this device, and Settings now has a Night Arcade theme.',
    ticker: 'Heart your favorite games to pin them',
    link: '/settings',
  },
  {
    date: '2026-11-05',
    tag: 'HEADS UP',
    title: 'Your data stays on your device',
    body: 'Favorites, scores, bookmarks and proxy settings are stored in your browser only. Export or wipe them anytime in Settings.',
    ticker: 'Your saves stay on your device. Back them up in Settings.',
    link: '/settings',
  },
]
