import { Link } from 'react-router-dom'
import { HouseIcon, GameControllerIcon, WarningIcon } from '../components/art/icons'
import { Spin } from '../components/art/Spin'
import { Box, Crumbs } from '../components/ui/Box'
import { Sketch } from '../components/ui/Sketch'
import { GameGrid } from '../components/ui/GameCard'
import { GAMES } from '../data/games'

export default function NotFound() {
  const picks = GAMES.filter((g) => g.kind === 'embed').slice(0, 6)
  return (
    <div className="space-y-2.5">
      <Crumbs trail={[['Home', '/'], ['Page not found']]} />
      <Box title="Error 404: Page Not Found" h="h1" icon={<WarningIcon weight="fill" />} tone="red">
        <div className="flex flex-col items-center gap-4 py-3 sm:flex-row sm:items-center sm:justify-center">
          <div className="relative grid h-[120px] w-[220px] shrink-0 place-items-center">
            <Sketch
              width={220}
              height={120}
              className="absolute inset-0 h-full w-full"
              shapes={[
                { kind: 'rect', x: 8, y: 8, w: 204, h: 96, o: { stroke: '#1a1614', fill: '#ffc21a', fillStyle: 'hachure', hachureGap: 7, fillWeight: 1.5 } },
                { kind: 'line', x1: 60, y1: 104, x2: 56, y2: 118, o: { stroke: '#1a1614' } },
                { kind: 'line', x1: 160, y1: 104, x2: 164, y2: 118, o: { stroke: '#1a1614' } },
              ]}
            />
            <span className="relative font-display text-[3rem] leading-none text-red [text-shadow:2px_2px_0_#fff]">404</span>
          </div>
          <Spin pose="head" mood="dizzy" className="riff-opt h-24 w-24 shrink-0" />
          <div className="max-w-sm text-center sm:text-left">
            <p className="text-[1.1rem] font-bold">Whoops! This page doesn’t exist.</p>
            <p className="mt-1 text-[0.92rem] text-muted">Spin looked all over the globe. The link may be old or mistyped.</p>
            <div className="mt-2.5 flex flex-wrap justify-center gap-1.5 sm:justify-start">
              <Link to="/" className="btn-arcade btn-gold">
                <HouseIcon weight="fill" /> Home page
              </Link>
              <Link to="/games" className="btn-arcade">
                <GameControllerIcon weight="fill" /> All games
              </Link>
            </div>
          </div>
        </div>
      </Box>
      <Box title="Play one of these instead" icon={<GameControllerIcon weight="fill" />} tone="navy">
        <GameGrid games={picks} size="sm" />
      </Box>
    </div>
  )
}
