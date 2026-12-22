import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import WALL_RAW from './wall.gen.json'

export type GameCategory = 'Racing' | 'Sports' | 'Action' | 'Skill' | 'Adventure' | 'Puzzle' | 'Arcade' | 'Brain' | 'Classic'
export const GAME_CATEGORIES: GameCategory[] = ['Racing', 'Sports', 'Action', 'Skill', 'Adventure', 'Puzzle', 'Arcade', 'Brain', 'Classic']

export interface GameProps {
  /** Called whenever the player finishes a run, with the final score. */
  onFinish: (score: number) => void
  /** The player's best score so far. */
  best: number
}

interface BaseGame {
  id: string
  title: string
  tagline: string
  description: string
  category: GameCategory
  controls: string[]
  /** ISO date the game joined REDLINE. */
  added: string
  /** Base popularity, combined with local play counts for ranking. */
  hype: number
}

/** Built by REDLINE: runs in-page and reports scores. */
export interface OriginalGame extends BaseGame {
  kind: 'original'
  color: string
  scoreLabel: string
  component: LazyExoticComponent<ComponentType<GameProps>>
}

/**
 * An HTML5 game shown in a frame: either embedded from a distribution network that licenses
 * games for embedding, or self-hosted from /public/hosted/<id>/ (open-source games we can redistribute).
 */
export interface EmbedGame extends BaseGame {
  kind: 'embed'
  provider: 'GameDistribution' | 'Self-hosted'
  /**
   * For self-hosted games: who made it, under which license, where the source lives, and the license file
   * shipped next to the game (with REDLINE-NOTICE.txt listing every change REDLINE made).
   */
  credit?: { author: string; license: string; source: string; licenseFile?: string; notes?: string }
  embed: string
  thumb: string
  /** Width / height of the game's canvas. */
  ratio: number
}

export type GameInfo = OriginalGame | EmbedGame

const gd = (
  id: string,
  md5: string,
  thumbFile: string,
  title: string,
  category: GameCategory,
  hype: number,
  tagline: string,
  description: string,
  controls: string[],
  ratio = 16 / 10,
): EmbedGame => ({
  kind: 'embed',
  provider: 'GameDistribution',
  id,
  title,
  category,
  hype,
  tagline,
  description,
  controls,
  ratio,
  added: '2026-12-17',
  embed: `https://html5.gamedistribution.com/${md5}/`,
  thumb: `https://img.gamedistribution.com/${thumbFile}`,
})

const ORIGINALS: OriginalGame[] = [
  {
    id: 'noodle-dash',
    title: 'Noodle Dash',
    tagline: 'Slurp the meatballs. Don’t bite your tail!',
    description: 'A hungry noodle zooms around the plate gobbling meatballs. Every bite makes it longer and faster. Classic snake, served hot.',
    kind: 'original',
    category: 'Arcade',
    controls: ['Arrow keys / WASD to steer', 'Swipe or use the on-screen pad on touch screens', 'P or Space to pause'],
    added: '2026-09-02',
    hype: 96,
    color: '#3ccf8e',
    scoreLabel: 'Meatballs',
    component: lazy(() => import('../games/NoodleDash')),
  },
  {
    id: 'brick-bonanza',
    title: 'Brick Bonanza',
    tagline: 'Smash the wall. Save the ball.',
    description: 'Bounce the bouncy ball off your paddle and bust through rows of candy-colored bricks. Clear the wall to go up a level.',
    kind: 'original',
    category: 'Arcade',
    controls: ['Move the mouse or drag to steer the paddle', 'Arrow keys also work', 'Click / Space to launch'],
    added: '2026-09-02',
    hype: 91,
    color: '#2a7be4',
    scoreLabel: 'Points',
    component: lazy(() => import('../games/BrickBonanza')),
  },
  {
    id: 'stack-2048',
    title: 'Stack 2048',
    tagline: 'Slide, squish, and stack to 2048.',
    description: 'Slide the tiles and squish matching numbers together. Can you build a 2048 tile before the board jams up?',
    kind: 'original',
    category: 'Puzzle',
    controls: ['Arrow keys / WASD to slide', 'Swipe on touch screens'],
    added: '2026-09-10',
    hype: 88,
    color: '#ffc21a',
    scoreLabel: 'Points',
    component: lazy(() => import('../games/Stack2048')),
  },
  {
    id: 'flap-jack',
    title: 'Flap Jack',
    tagline: 'A pancake with wings. Don’t ask.',
    description: 'Flap a flying flapjack between the syrup smokestacks. One tap to flap, and every gap counts.',
    kind: 'original',
    category: 'Action',
    controls: ['Click, tap, Space or Up to flap'],
    added: '2026-10-01',
    hype: 94,
    color: '#ff7eb6',
    scoreLabel: 'Gaps',
    component: lazy(() => import('../games/FlapJack')),
  },
  {
    id: 'paddle-panic',
    title: 'Paddle Panic',
    tagline: 'First to 7 against the robo-goalie.',
    description: 'Old-school table tennis against a robot that gets sneakier every rally. First to seven wins the match.',
    kind: 'original',
    category: 'Classic',
    controls: ['Mouse / drag or W/S or Up/Down to move', 'Space to serve'],
    added: '2026-10-01',
    hype: 79,
    color: '#8b5cf6',
    scoreLabel: 'Point margin',
    component: lazy(() => import('../games/PaddlePanic')),
  },
  {
    id: 'toon-match',
    title: 'Toon Match',
    tagline: 'Flip ’em. Match ’em. Remember ’em.',
    description: 'Twelve pairs of cartoon cards are hiding face-down. Find every pair in as few moves as you can.',
    kind: 'original',
    category: 'Brain',
    controls: ['Click or tap a card to flip it'],
    added: '2026-10-20',
    hype: 74,
    color: '#ff7eb6',
    scoreLabel: 'Points',
    component: lazy(() => import('../games/ToonMatch')),
  },
  {
    id: 'kaboom-field',
    title: 'Kaboom Field',
    tagline: 'Find the dynamite before it finds you.',
    description: 'Mine-sweeping, cartoon style. Uncover every safe square and flag the hidden dynamite. Numbers tell you how many are next door.',
    kind: 'original',
    category: 'Puzzle',
    controls: ['Click to dig, right-click to flag', 'On touch screens, switch Flag mode on to place flags'],
    added: '2026-11-05',
    hype: 82,
    color: '#e8202a',
    scoreLabel: 'Points',
    component: lazy(() => import('../games/KaboomField')),
  },
  {
    id: 'tic-tac-toon',
    title: 'Tic-Tac-Toon',
    tagline: 'Three in a row vs. a very smug robot.',
    description: 'Tic-tac-toe against the CPU. Easy mode is a pushover; Hard mode never loses. Can you force a draw?',
    kind: 'original',
    category: 'Classic',
    controls: ['Click or tap a square'],
    added: '2026-11-05',
    hype: 68,
    color: '#2a7be4',
    scoreLabel: 'Win streak',
    component: lazy(() => import('../games/TicTacToon')),
  },
  {
    id: 'bonk-a-bot',
    title: 'Bonk-a-Bot',
    tagline: '30 seconds. Too many robots.',
    description: 'Mischievous wind-up robots keep popping out of the floor. Bonk as many as you can in 30 seconds, but leave the kittens alone!',
    kind: 'original',
    category: 'Action',
    controls: ['Click or tap the robots', 'Keys 1–9 bonk holes (numpad layout)'],
    added: '2026-11-22',
    hype: 85,
    color: '#ffc21a',
    scoreLabel: 'Bonks',
    component: lazy(() => import('../games/BonkABot')),
  },
  {
    id: 'star-catcher',
    title: 'Star Catcher',
    tagline: 'Catch the stars, dodge the bombs.',
    description: 'Stars are falling out of the cartoon sky! Slide your basket to catch them, and watch out for the fizzing bombs. Powered by PixiJS.',
    kind: 'original',
    category: 'Arcade',
    controls: ['Move the mouse or drag to slide the basket', 'Arrow keys / A and D also work'],
    added: '2026-12-08',
    hype: 90,
    color: '#14204a',
    scoreLabel: 'Stars',
    component: lazy(() => import('../games/StarCatcher')),
  },
  {
    id: 'simon-zap',
    title: 'Simon Zap',
    tagline: 'Watch. Listen. Repeat. Panic.',
    description: 'Four buzzing buttons flash a pattern. Repeat it back, and the pattern grows by one every round.',
    kind: 'original',
    category: 'Brain',
    controls: ['Click or tap the buttons', 'Keys Q W A S also work'],
    added: '2026-12-08',
    hype: 71,
    color: '#3ccf8e',
    scoreLabel: 'Rounds',
    component: lazy(() => import('../games/SimonZap')),
  },
  {
    id: 'asteroid-alley',
    title: 'Asteroid Alley',
    tagline: 'Thread the space rocks. Grab the fuel.',
    description: 'Pilot a tiny rocket through a storm of tumbling space rocks. Grab fuel cans for bonus points and survive as long as you can.',
    kind: 'original',
    category: 'Action',
    controls: ['Arrow keys / WASD to fly', 'Drag on touch screens'],
    added: '2026-12-15',
    hype: 87,
    color: '#2a7be4',
    scoreLabel: 'Points',
    component: lazy(() => import('../games/AsteroidAlley')),
  },
]

/* Verified Dec 17 2026: every embed below loads, allows framing, and has a thumbnail. */
const EMBEDS: EmbedGame[] = [
  gd('moto-x3m-pool-party', 'f804d079d19f44d3b951ead4588e974a', 'f804d079d19f44d3b951ead4588e974a-512x384.jpeg', 'Moto X3M Pool Party', 'Racing', 99, 'Flips, loops and a splash of summer.', 'The legendary stunt-bike series heads to the water park. Pull off flips, dodge traps and race the clock through wild pool-party tracks.', ['Arrow keys to ride, lean and brake']),
  gd('moto-x3m-spooky-land', 'b8a342904608470a9f3382337aca3558', 'b8a342904608470a9f3382337aca3558-512x384.jpeg', 'Moto X3M Spooky Land', 'Racing', 95, 'Haunted tracks, crazy stunts.', 'Pumpkins, saw blades and graveyards: Moto X3M goes Halloween. Nail the landings and beat every spooky level.', ['Arrow keys to ride, lean and brake']),
  gd('fireboy-and-watergirl', 'a55c9cc9c21e4fc683c8c6857f3d0c75', 'a55c9cc9c21e4fc683c8c6857f3d0c75-512x384.jpeg', 'Fireboy and Watergirl: Forest Temple', 'Adventure', 98, 'Two heroes, one temple. Teamwork!', 'Guide Fireboy and Watergirl through the Forest Temple. Each can only survive their own element, so work together (or with a friend on the same keyboard).', ['Fireboy: arrow keys', 'Watergirl: W A D']),
  gd('drift-boss', '0a8b51e5eaee42e7b4db83ca00afc92e', '0a8b51e5eaee42e7b4db83ca00afc92e-512x384.jpg', 'Drift Boss', 'Racing', 93, 'One button. Endless corners.', 'Hold to drift around the corners of an endless floating road. Simple to learn, very hard to stop playing.', ['Hold click / tap / any key to turn']),
  gd('basketball-stars', '69d78d071f704fa183d75b4114ae40ec', '69d78d071f704fa183d75b4114ae40ec-512x384.jpg', 'Basketball Stars', 'Sports', 96, 'Crossovers, dunks and trash talk.', 'One-on-one street basketball against the CPU or a friend. Pick a legend, juke your defender and slam it home.', ['Arrows to move/jump', 'X to steal/shoot, Z for super shot']),
  gd('rooftop-snipers', 'c3a70ae98547407a92ebedca8b79fdfa', 'c3a70ae98547407a92ebedca8b79fdfa-512x384.jpeg', 'Rooftop Snipers', 'Action', 94, 'Two buttons. Total chaos.', 'Wobbly pixel duels on the rooftops. Jump, aim and knock your opponent off the edge, solo or against a friend.', ['Player 1: W to jump, E to shoot', 'Player 2: I to jump, O to shoot']),
  gd('vex-7', '0c454c9562d249d28ba3a2b50564042c', '0c454c9562d249d28ba3a2b50564042c-512x384.jpg', 'Vex 7', 'Skill', 86, 'Spikes. Saws. Stickman.', 'The stickman platforming series continues with brand-new acts full of traps, swings and wall-jumps.', ['Arrow keys / WASD to move and jump']),
  gd('vex-8', '949009d40a2846f89f887de2285d6c28', '949009d40a2846f89f887de2285d6c28-512x384.jpg', 'Vex 8', 'Skill', 88, 'Even more ways to not die.', 'More acts, more obstacles and new movement tricks for the toughest stickman parkour around.', ['WASD to move', 'The game shows extra controls as you go']),
  gd('vex-9', '8d034584a63642dcb89fa3d24ed6e1b1', '8d034584a63642dcb89fa3d24ed6e1b1-512x384.jpg', 'Vex 9', 'Skill', 87, 'Parkour perfection required.', 'Run, slide and swing through lethal new acts. Every death teaches you something.', ['Arrow keys / WASD to move, jump and crouch']),
  gd('vex-10', '57820e917cff42488d174341b8866760', '57820e917cff42488d174341b8866760-512x384.jpg', 'Vex 10', 'Skill', 90, 'The newest Vex. The meanest traps.', 'The latest chapter of the Vex series, packed with new acts and fresh ways to keep you on your toes.', ['Arrow keys / WASD to move, jump and crouch']),
  gd('bowmasters', 'f1f71329bb6e4fbb97bfdc0ad14edafe', 'f1f71329bb6e4fbb97bfdc0ad14edafe-512x384.jpg', 'Bowmasters', 'Action', 92, 'Aim. Fire. Bonk.', 'Turn-based archery duels with a ridiculous cast of characters and wonderfully over-the-top hits.', ['Click and drag to aim, release to shoot']),
  gd('stack-ball', '5e3ad8d8da854ba5985ac78212520238', '5e3ad8d8da854ba5985ac78212520238-512x384.jpeg', 'Stack Ball', 'Skill', 80, 'Smash down. Avoid the black.', 'Smash your bouncy ball through spinning helix platforms, but never land on the black ones.', ['Hold the mouse / finger down to smash']),
  gd('fruit-ninja', '2da1f019d9954a2c94ab30f6646e043d', '2da1f019d9954a2c94ab30f6646e043d-512x384.jpeg', 'Fruit Ninja', 'Action', 91, 'Slice it. Don\'t touch the bombs.', 'The classic juicy slicer. Swipe through flying fruit, chain combos and steer clear of the bombs.', ['Swipe / drag to slice']),
  gd('bubble-shooter-hd', '79a7db22af5f420eb9d56e28fffca87b', '79a7db22af5f420eb9d56e28fffca87b-512x384.jpeg', 'Bubble Shooter HD', 'Puzzle', 78, 'Match three. Pop \'em all.', 'Aim and fire bubbles to match three or more colors and clear the board.', ['Click / tap to shoot']),
  gd('mahjong-classic', '4217e93d74ed42bd83017463d167de47', '4217e93d74ed42bd83017463d167de47-512x384.jpeg', 'Mahjong Classic', 'Puzzle', 72, 'The calm one. Pair the tiles.', 'Classic mahjong solitaire. Remove matching pairs of free tiles until the board is clear.', ['Click two matching free tiles']),
  gd('chess', '23ada7a4947d45da80d471400396bc41', '23ada7a4947d45da80d471400396bc41-512x384.jpeg', 'Chess', 'Puzzle', 76, 'The original strategy game.', 'Play chess against the computer. Click a piece and the game shows where it can move.', ['Click a piece, then click where to move it']),
  gd('basket-random', 'bf1268dccb5d43e7970bb3edaa54afc8', 'bf1268dccb5d43e7970bb3edaa54afc8-512x384.jpeg', 'Basket Random', 'Sports', 93, 'Floppy players. Random everything.', 'One-button basketball where the court, ball and players change every point. Great with a friend.', ['Player 1: W', 'Player 2: Up arrow']),
  gd('soccer-random', '308d826f20034d7b972f25258c8d0a44', '308d826f20034d7b972f25258c8d0a44-512x384.jpeg', 'Soccer Random', 'Sports', 88, 'Goals by pure chaos.', 'The Random series takes on soccer: one button, wobbly physics and a new twist every round.', ['Player 1: W', 'Player 2: Up arrow']),
  gd('boxing-random', 'e8c02771085e4c8b9de3deda5e087e0e', 'e8c02771085e4c8b9de3deda5e087e0e-512x384.jpeg', 'Boxing Random', 'Sports', 84, 'Wobbly punches, random rings.', 'Ragdoll boxing with one button. Weapons, rings and rules change every round.', ['Player 1: W', 'Player 2: Up arrow']),
  gd('volley-random', 'b6f03bdc505e4d78a17379a5a83e206b', 'b6f03bdc505e4d78a17379a5a83e206b-512x384.jpeg', 'Volley Random', 'Sports', 83, 'Spike it. Somehow.', 'Volleyball, Random-style: one button, silly physics, and a different court every point.', ['Player 1: W', 'Player 2: Up arrow']),
  gd('penalty-shooters-2', '571b9df027e449f78e3869ba19658754', '571b9df027e449f78e3869ba19658754-512x384.jpeg', 'Penalty Shooters 2', 'Sports', 82, 'Pick a team. Win the shootout.', 'Choose your nation and take it through a penalty tournament, both shooting and saving.', ['Mouse / touch to aim shots and dive']),
  gd('uphill-rush-10', '5d174234c8984f6e902e8945126217ba', '5d174234c8984f6e902e8945126217ba-512x384.jpeg', 'Uphill Rush 10', 'Racing', 81, 'Water-park racing madness.', 'Race down giant water slides and stunt ramps, flip for boosts and buy wild new rides.', ['Arrow keys (or the on-screen buttons on mobile)']),
  gd('bob-the-robber-2', '34d6aae0257d4e4c8068cbdfc11a8758', '34d6aae0257d4e4c8068cbdfc11a8758-512x384.jpeg', 'Bob the Robber 2', 'Adventure', 85, 'Sneak. Crack. Escape.', 'Sneak past guards and cameras, crack safes and solve little puzzles in this stealthy adventure.', ['Arrow keys to move', 'Follow the in-game prompts']),
  gd('parking-fury-3', '67f5943d779b41b2bc6a67ce132b7c68', '67f5943d779b41b2bc6a67ce132b7c68-512x384.jpeg', 'Parking Fury 3', 'Racing', 77, 'Park it perfectly. No scratches.', 'Navigate tight lots and squeeze into the marked spot without bumping anything.', ['Arrow keys to drive', 'Space to brake']),
  gd('zombie-derby-pixel-survival', 'ab88e7cfa7054978ba3586c22a3c80fd', 'ab88e7cfa7054978ba3586c22a3c80fd-512x384.jpg', 'Zombie Derby: Pixel Survival', 'Racing', 79, 'Drive through the horde.', 'Upgrade your car and plow through pixel-art zombies to reach the end of each road.', ['Arrow keys to drive and tilt']),
  gd('bomb-it-7', 'db1820b13aaf424f89230c60b221e711', 'db1820b13aaf424f89230c60b221e711-512x512.jpeg', 'Bomb It 7', 'Arcade', 84, 'Blast your way to the top.', 'Classic bomb-maze battles: trap your rivals, collect power-ups and be the last one standing.', ['Arrow keys to move', 'Space to drop a bomb']),
  /* ---- Added from the GameDistribution catalog: official publisher listings only ---- */
  gd('moto-x3m', '5b0abd4c0faa4f5eb190a9a16d5a1b4c', '5b0abd4c0faa4f5eb190a9a16d5a1b4c-512x384.jpeg', 'Moto X3M', 'Racing', 96, 'The original stunt-bike legend.', 'Where it all started: 25 levels of loops, ramps, explosions and crazy airtime from MadPuffers. Beat the clock to earn all three stars.', ['Arrow keys to ride and balance', 'Space to restart from the last checkpoint'], 720 / 480),
  gd('moto-x3m-4-winter', 'bcacf81441bd4c7799a622171116ea9d', 'bcacf81441bd4c7799a622171116ea9d-512x384.jpeg', 'Moto X3M 4: Winter', 'Racing', 90, 'Stunts on ice. Brrr.', 'Moto X3M’s winter special: snowy jumps, frozen loops and icy traps between you and the finish flag.', ['Arrow keys to ride and balance'], 720 / 480),
  gd('vex-3', '762c932b4db74c6da0c1d101b2da8be6', '762c932b4db74c6da0c1d101b2da8be6-512x384.jpg', 'Vex 3', 'Skill', 88, 'Run, jump, slide, survive.', 'The third Vex adventure: sprint through acts packed with spikes, saws and tricky jumps. Quick fingers required.', ['Arrow keys or WASD to move'], 900 / 510),
  gd('vex-4', '80e6a5ae477f4d4fbcd1ea293d10087d', '80e6a5ae477f4d4fbcd1ea293d10087d-512x384.jpeg', 'Vex 4', 'Skill', 87, 'More acts. More traps.', 'Vex 4 adds swimming, wall-jumps and brand-new hazards to the stickman parkour series.', ['Arrow keys or WASD to move', 'R to restart the level'], 900 / 510),
  gd('vex-5', 'f120262ab72743039fbce88c1f370df8', 'f120262ab72743039fbce88c1f370df8-512x384.jpg', 'Vex 5', 'Skill', 87, 'New levels, new achievements.', 'Fresh acts, achievements and traps in the fifth Vex game. Some of them are mean. Very mean.', ['Arrow keys or WASD to move', 'R to restart the level'], 900 / 510),
  gd('vex-6', '4925e12574364121a48c61c35f649c36', '4925e12574364121a48c61c35f649c36-512x384.jpeg', 'Vex 6', 'Skill', 86, '9 acts + 9 hard acts.', 'The sixth Vex brings nine new acts, plus hard versions of each for players who think they’ve seen it all.', ['Arrow keys or WASD to move'], 800 / 600),
  gd('vex-3-xmas', '63137d6d920145f68f3efddfe0f45675', '63137d6d920145f68f3efddfe0f45675-512x384.png', 'Vex 3 Xmas', 'Skill', 80, 'Parkour, but make it festive.', 'Vex 3 goes holiday: jump between candy canes, snowy hills and Christmas trees to reach every finish.', ['Arrow keys or WASD to move'], 800 / 600),
  gd('vex-x3m', '0a3c55fe33ba415f9b761b5831e75b27', '0a3c55fe33ba415f9b761b5831e75b27-512x384.jpg', 'Vex X3M', 'Racing', 85, 'Vex traps, X3M bikes.', 'The Vex crew meets Moto X3M: ride a stunt bike through Vex-style hazards and obstacle courses.', ['Up / W to accelerate', 'Left-Right / A-D to tilt', 'Down / S to brake'], 800 / 600),
  gd('vex-x3m-2', 'faf4cfc80f8049f78e1ade958e5332a4', 'faf4cfc80f8049f78e1ade958e5332a4-512x384.jpg', 'Vex X3M 2', 'Racing', 84, 'Kite gliders and worse traps.', 'The bike sequel adds kite gliding and new hazards to the Vex X3M formula.', ['Up / W to accelerate', 'Left-Right / A-D to tilt', 'Down / S to brake'], 800 / 600),
  gd('vex-challenges', 'b657d0d7da2e46919d24862aa1f3e758', 'b657d0d7da2e46919d24862aa1f3e758-512x384.jpeg', 'Vex Challenges', 'Skill', 79, 'Beat the countdown.', 'Short Vex courses with a timer counting down instead of up. Reach the finish before it hits zero.', ['Arrow keys or WASD to move'], 800 / 600),
  gd('fireboy-and-watergirl-2', '383ad09b92c7446b9113cccc29630517', '383ad09b92c7446b9113cccc29630517-512x384.jpeg', 'Fireboy and Watergirl 2: Light Temple', 'Adventure', 90, 'Bounce light to open the way.', 'Oslo Albet’s duo explore the Light Temple, aiming beams of light to open doors. Play alone or with a friend on one keyboard.', ['Fireboy: arrow keys', 'Watergirl: W A D'], 900 / 510),
  gd('fireboy-and-watergirl-3', 'f3a6e1ac0a77412289cbac47658b2b68', 'f3a6e1ac0a77412289cbac47658b2b68-512x384.jpeg', 'Fireboy and Watergirl 3: Ice Temple', 'Adventure', 88, 'Slippery puzzles for two.', 'Ice changes everything: Fireboy melts it, Watergirl freezes on it. Work together to escape the Ice Temple.', ['Fireboy: arrow keys', 'Watergirl: W A D'], 900 / 510),
  gd('fireboy-and-watergirl-4', '3790681b69584409b7f681a8e400102d', '3790681b69584409b7f681a8e400102d-512x384.jpeg', 'Fireboy and Watergirl 4: Crystal Temple', 'Adventure', 87, 'Teleport through the crystals.', 'Portals and crystals send the pair from one side of the temple to the other. Grab every gem on the way.', ['Fireboy: arrow keys', 'Watergirl: W A D'], 900 / 510),
  gd('fireboy-and-watergirl-5', '03f124074b0049f89fdace0cacf8ead5', '03f124074b0049f89fdace0cacf8ead5-512x384.jpeg', 'Fireboy and Watergirl 5: Elements', 'Adventure', 86, 'Every element, every temple.', 'The Elemental Temples combine fire, water, air and earth puzzles. Collect the diamonds and beat the clock.', ['Fireboy: arrow keys', 'Watergirl: W A D'], 900 / 600),
  gd('bob-the-robber', '18d28481ea514f3c838f9a5a355fb0f7', '18d28481ea514f3c838f9a5a355fb0f7-512x384.jpeg', 'Bob the Robber', 'Adventure', 80, 'Where Bob’s career began.', 'The first Bob the Robber: dodge cameras, take out guards and grab the treasure in this stealth puzzle platformer.', ['Arrow keys to move', 'Mouse for prompts'], 800 / 600),
  gd('bob-the-robber-3', '16eb5eb6f9b841688478eb635fde78b5', '16eb5eb6f9b841688478eb635fde78b5.jpg', 'Bob the Robber 3', 'Adventure', 79, 'Bob joins the good guys.', 'Hide, seek and strike at the right moment with gadgets as Bob takes on a crooked company.', ['Arrow keys to move', 'Follow the in-game prompts'], 700 / 530),
  gd('bob-the-robber-4', 'f7f522cafad845d68fcddadbcb581087', 'f7f522cafad845d68fcddadbcb581087.jpg', 'Bob the Robber 4: France', 'Adventure', 78, 'A heist in Paris.', 'Bob heads to Paris for another round of sneaking, safe-cracking and dodging the guards.', ['Arrow keys to move', 'Follow the in-game prompts'], 800 / 500),
  gd('parking-fury-2', '1b05720348e145ccbe69a28a062d0220', '1b05720348e145ccbe69a28a062d0220.jpg', 'Parking Fury 2', 'Racing', 74, 'Tighter spots. Steadier hands.', 'Park new cars in tricky spots without touching anything. Easier said than done.', ['Arrow keys to drive', 'Space to brake'], 853 / 480),
  gd('bomb-it', 'bf359863a59f41c7b7e06ab637d009e4', 'bf359863a59f41c7b7e06ab637d009e4.jpg', 'Bomb It', 'Arcade', 76, 'The original bomb-maze brawl.', 'Drop bombs, trap rivals and be the last one standing on randomly built maps.', ['Arrow keys to move', 'Space to drop a bomb'], 550 / 400),
  gd('bomb-it-8', '71efafa4f70e4db784ef046453e147f3', '71efafa4f70e4db784ef046453e147f3-512x384.jpeg', 'Bomb It 8', 'Arcade', 82, 'New heroes, new bombs.', 'The newest Bomb It adds characters, maps and power-ups. Outlast everyone on the board.', ['Arrow keys to move', 'Space to drop a bomb'], 800 / 600),
  gd('penalty-shooters-3', 'ac793d41fb5845e59afaad6292e141e1', 'ac793d41fb5845e59afaad6292e141e1-512x384.jpg', 'Penalty Shooters 3', 'Sports', 80, 'Climb the tiers, win the cup.', 'Shoot and save penalties through six tiers, or play a full tournament. Timing is everything.', ['Click (or tap) when the power meter is right', 'Click to dive when saving'], 800 / 450),
  gd('uphill-rush-11', '4705e37793174bcc82972bd2871e08a4', '4705e37793174bcc82972bd2871e08a4-512x384.jpeg', 'Uphill Rush 11', 'Racing', 74, 'Wild waterslides.', 'Balance your ride down a series of wacky waterslides without capsizing.', ['Arrow keys to balance', 'Space for boost when charged'], 800 / 450),
  gd('uphill-rush-12', 'de2f43b289f249409289c17d938c515f', 'de2f43b289f249409289c17d938c515f-512x384.jpeg', 'Uphill Rush 12', 'Racing', 75, 'Drive fast, flip faster.', 'The twelfth Uphill Rush: race to the finish, pull stunts and upgrade your ride.', ['Up to drive', 'Left / Right to tilt'], 800 / 450),
  gd('backflip-dive-3d', 'a9d7229d3be14c0284d5281d125f27f3', 'a9d7229d3be14c0284d5281d125f27f3-512x384.jpeg', 'Backflip Dive 3D', 'Skill', 72, 'Flip. Flip. Splash?', 'Jump from dizzying heights, spin as many flips as you dare and stick the landing in the water.', ['Hold the mouse (or touch) to flip', 'Let go to straighten out'], 900 / 600),
  gd('8-ball-pool', 'd02120780e594158ab61869028223cf1', 'd02120780e594158ab61869028223cf1-512x384.jpg', '8 Ball Pool', 'Classic', 78, 'Classic billiards by Arkadium.', 'Arkadium’s free 8 ball pool: two game modes against a computer opponent and plenty of trick-shot practice.', ['Mouse to aim', 'Drag the cue to set power'], 640 / 480),
  gd('two-ball-3d', 'a3a9ba96f58c45728d56ea8d0014de14', 'a3a9ba96f58c45728d56ea8d0014de14-512x384.jpeg', 'Two Ball 3D', 'Skill', 70, 'Roll it as far as you can.', 'Steer a ball along a floating road of cubes. Play solo or race a friend in two-player mode.', ['A / D or Left / Right to steer'], 900 / 506),
]

/*
 * Self-hosted HTML5 games. To add one: copy its static files to public/hosted/<id>/ (index.html at the top),
 * make sure its license allows redistribution, and add an entry here. They run in a locked-down sandbox
 * (scripts only, no access to REDLINE's storage, cookies or page).
 */
const hosted = (
  id: string,
  title: string,
  category: GameCategory,
  hype: number,
  tagline: string,
  description: string,
  controls: string[],
  credit: NonNullable<EmbedGame['credit']>,
  ratio = 4 / 5,
  extra: { thumb?: string; added?: string } = {},
): EmbedGame => ({
  kind: 'embed',
  provider: 'Self-hosted',
  id,
  title,
  category,
  hype,
  tagline,
  description,
  controls,
  ratio,
  added: extra.added ?? '2026-12-18',
  embed: `/hosted/${id}/index.html`,
  thumb: `/hosted/${id}/${extra.thumb ?? 'thumb.webp'}`,
  credit: { licenseFile: `/hosted/${id}/LICENSE.txt`, ...credit },
})

/*
 * Open-source games, checked Dec 18 2026: each license allows redistribution, every bundled font/sound/art
 * file is covered (or was replaced), ads and analytics were stripped, and each one was played in the
 * sandboxed player before it was listed. Thumbnails are real gameplay screenshots.
 */
const HOSTED: EmbedGame[] = [
  hosted('2048', '2048', 'Brain', 83, 'Join the numbers, reach 2048.', 'The original 2048 by Gabriele Cirulli, served straight from REDLINE. Slide the tiles; matching numbers merge. Can you build the 2048 tile?', ['Arrow keys to slide the tiles', 'Swipe on touch screens'], {
    author: 'Gabriele Cirulli',
    license: 'MIT',
    source: 'https://github.com/gabrielecirulli/2048',
  }, 3 / 4, { thumb: 'thumb.svg', added: '2026-12-17' }),
  hosted('hextris', 'Hextris', 'Puzzle', 88, 'Spin the hexagon. Match three.', 'Blocks rain in from every side of a spinning hexagon. Rotate it so falling blocks land on matching colors; three or more in a row clear. Don’t let the stacks reach the edge.', ['Left / Right arrows (or A / D) to rotate', 'Click or tap the sides on touch screens', 'P or Space to pause'], {
    author: 'Logan Engstrom, Garrett Finucane, Noah Moroze and Michael Yang',
    license: 'GPL-3.0',
    source: 'https://github.com/hextris/hextris',
  }, 4 / 3),
  hosted('a-dark-room', 'A Dark Room', 'Adventure', 90, 'The fire is dead. The room is freezing.', 'A minimalist text adventure that keeps growing. Light the fire, gather wood, build a village, then head out into the world to find out what really happened. Your progress saves on this computer.', ['Click the buttons to act', 'Switch between places with the tabs at the top'], {
    author: 'Doublespeak Games',
    license: 'MPL-2.0',
    source: 'https://github.com/doublespeakgames/adarkroom',
  }, 3 / 2),
  hosted('astray', 'Astray', 'Skill', 74, 'Roll the ball out of the 3D maze.', 'A ball rolls through a dark, torch-lit 3D maze. Find the exit, and each new level makes the maze bigger.', ['Arrow keys to roll the ball', 'Hold I for instructions'], {
    author: 'Rye Terrell (wwwtyro)',
    license: 'Public domain (Unlicense)',
    source: 'https://github.com/wwwtyro/Astray',
    notes: 'Uses Three.js (MIT) and Box2DWeb (zlib).',
  }, 3 / 2),
  hosted('tower-blocks', 'Tower Blocks', 'Skill', 82, 'Drop it perfectly. Build it tall.', 'A crane swings each new floor over your tower. Drop it at the right moment to stack it; perfect drops score bonus points, and three misses end the game. The title screen is in Chinese, but the game needs no reading.', ['Click or tap to drop the block'], {
    author: 'BMQB, Inc.',
    license: 'MIT',
    source: 'https://github.com/iamkun/tower_game',
  }, 9 / 14),
  hosted('space-huggers', 'Space Huggers', 'Action', 89, 'Blow up the alien bases. Almost everything breaks.', 'A run-and-gun roguelike in fully destructible worlds. Blast, burn and roll through randomly built planets and wipe out every enemy to clear the level. Made for the js13k contest by Frank Force.', ['WASD or arrows to move, jump and climb', 'Z or left click to shoot', 'X to roll, C to throw a grenade', 'Gamepads work too, up to 4 players'], {
    author: 'Frank Force',
    license: 'GPL-3.0',
    source: 'https://github.com/KilledByAPixel/SpaceHuggers',
  }, 16 / 10),
  hosted('radius-raid', 'Radius Raid', 'Action', 86, 'Thirteen enemy types. One tiny ship.', 'A space shoot ’em up in 13 KB: blast waves of enemies with the mouse, grab power-ups and climb the levels. Your best scores save on this computer.', ['WASD or arrows to move', 'Mouse to aim and fire', 'F for autofire, P to pause, M to mute'], {
    author: 'Jack Rugile',
    license: 'MIT',
    source: 'https://github.com/jackrugile/radius-raid-js13k',
    notes: 'Sound effects made with JSFXR.',
  }, 4 / 3),
  hosted('spacepi', 'SpacePi', 'Arcade', 70, 'Guard the core. Mind your aim.', 'A mouse-accuracy game about defending a core in the middle of the screen. Clear levels, earn money and buy upgrades between rounds.', ['Mouse to aim and act', 'Follow the overview screen for each level'], {
    author: 'Jack Rugile',
    license: 'MIT',
    source: 'https://github.com/jackrugile/spacepi-js13k',
  }, 3 / 2),
  hosted('elematter', 'Elematter', 'Brain', 72, 'Elemental tower defense.', 'Build and upgrade elemental towers along a winding maze to stop waves of enemies before they get through. Plan your fragments carefully.', ['Click an empty tile to build a tower', 'Click a tower to upgrade it', 'Press Play to send the next wave'], {
    author: 'Jack Rugile',
    license: 'MIT',
    source: 'https://github.com/jackrugile/elematter-js13k',
  }, 3 / 2),
  hosted('particle-clicker', 'Particle Clicker', 'Brain', 76, 'Run your own particle physics lab.', 'Click the detector to collect data, hire students and researchers, fund research and make Nobel-worthy discoveries. Made at the CERN Webfest. Progress saves on this computer.', ['Click the detector to collect data', 'Spend data and funding on research, staff and upgrades'], {
    author: 'Igor Babuschkin, Kevin Dungs, Tadej Novak and Gabor Biro',
    license: 'MIT',
    source: 'https://github.com/particle-clicker/particle-clicker',
  }, 3 / 2),
  hosted('trimps', 'Trimps', 'Brain', 80, 'Breed an army of tiny creatures.', 'A deep idle strategy game. Gather food, wood and metal, house and breed Trimps, then send them to fight through endless zones and maps. Progress saves on this computer; the game’s optional online save is not used here.', ['Click to gather and build', 'Read the message log for hints as new features unlock'], {
    author: 'Greensatellite',
    license: 'GPL-2.0',
    source: 'https://github.com/Trimps/Trimps.github.io',
  }, 3 / 2),
  hosted('black-hole-square', 'Black Hole Square', 'Puzzle', 73, 'Tap a square. Watch what happens.', 'A tidy space puzzle: clean up all the squares in the universe. Each tap sets off a chain reaction, so plan the order.', ['Click or tap squares', 'Swipe or drag right to reset or go back, left to skip a puzzle', 'Arrow keys work too'], {
    author: 'Quinten Clause',
    license: 'MIT',
    source: 'https://github.com/Quinten/black-hole-square',
  }, 4 / 3),
  hosted('island-not-found', 'Island Not Found', 'Adventure', 84, 'You woke up in a cell on a strange island.', 'A first-person 3D puzzle adventure that fits in 13 KB. Escape the cell, explore the island and work out how to leave. Needs a keyboard and mouse and a reasonably modern graphics card.', ['WASD or arrows to move, Shift to run', 'Mouse to look around (click the game to capture the mouse)', 'E or Space to interact, F for the flashlight', 'Esc or M for the menu'], {
    author: 'Ben Clark and Salvatore Previti',
    license: 'MIT',
    source: 'https://github.com/SalvatorePreviti/js13k-2020',
  }, 16 / 10),
  hosted('bullet-hell', 'Bullet Hell', 'Arcade', 75, 'Dodge the storm. Fire back.', 'A vertical shooter packed with bullet patterns, power-ups and bosses. Slow down for precise dodging, and save your bombs for emergencies.', ['Arrow keys or WASD to move', 'Z or B to fire, X or N to slow down', 'C or M to drop a bomb, P to pause', 'G toggles low graphics for slower computers'], {
    author: 'Amelia Clarke',
    license: 'MIT',
    source: 'https://github.com/selenebun/bullethell',
    notes: 'Uses p5.js (LGPL-2.1) and the Source Code Pro font (SIL OFL).',
  }, 3 / 2),
  hosted('wordpluck', 'Word Pluck', 'Skill', 71, 'When it rains, start typing.', 'Words fall from the sky; type them before they hit the ground. A relaxed typing game that gets faster as you level up.', ['Type the falling words', 'Space to pause'], {
    author: 'Kailash Nadh',
    license: 'MIT',
    source: 'https://github.com/knadh/wordpluck',
  }, 3 / 2),
  hosted('idle-rpg', 'Yet Another Idle RPG', 'Adventure', 78, 'Train, fight, trade and level up.', 'A text-based idle RPG: train your skills, take on fights in the wilds, talk to villagers, craft and trade. Progress saves on this computer; use the game’s Export button for a backup.', ['Click locations, actions and fights', 'Use the tabs to manage your inventory, equipment and skills'], {
    author: 'Miktaew',
    license: 'MIT',
    source: 'https://github.com/miktaew/yet-another-idle-rpg',
  }, 3 / 2),
  hosted('elemental-one', 'Elemental One', 'Adventure', 72, 'Collect the elements. Reach the exit.', 'A cheerful little platformer made for Ludum Dare: jump across grassy hills, pick up elemental powers and find each level’s exit.', ['Arrow keys to move and jump', 'Enter to start'], {
    author: 'Zaven Muradyan (voithos)',
    license: 'MIT',
    source: 'https://github.com/voithos/elemental-one',
    notes: 'Art by Kenney (CC0); sounds by rezoner, kurt and qubodup (CC-BY 3.0), remaxim (CC0) and p0ss (CC-BY-SA 3.0); font Silkscreen (SIL OFL). Full list in ATTRIBUTION.md.',
  }, 16 / 10),
]

export const GAMES: GameInfo[] = [...EMBEDS, ...HOSTED, ...ORIGINALS]

export const gameById = (id: string) => GAMES.find((g) => g.id === id)

export const FEATURED_GAME_IDS = ['moto-x3m-pool-party', 'fireboy-and-watergirl', 'basketball-stars', 'star-catcher', 'rooftop-snipers', 'drift-boss']

export function byNewest(list: GameInfo[] = GAMES): GameInfo[] {
  return [...list].sort((a, b) => b.added.localeCompare(a.added))
}

export function byPopularity(plays: Record<string, number>, list: GameInfo[] = GAMES): GameInfo[] {
  return [...list].sort((a, b) => b.hype + (plays[b.id] ?? 0) * 5 - (a.hype + (plays[a.id] ?? 0) * 5))
}

export function searchGames(q: string, list: GameInfo[] = GAMES): GameInfo[] {
  const t = q.trim().toLowerCase()
  if (!t) return list
  return list.filter((g) => `${g.title} ${g.tagline} ${g.category} ${g.description} ${g.kind === 'embed' ? (g.credit?.author ?? '') : ''}`.toLowerCase().includes(t))
}

/** Looks up a curated game, or one remembered from the live catalog. */
export function resolveGame(id: string, external: Record<string, EmbedGame>): GameInfo | undefined {
  return gameById(id) ?? external[id] ?? WALL_EXTRA.find((g) => g.id === id)
}

// --- the big wall ---
// wall.gen.json is made by scripts/wall/build-wall.mjs: GameDistribution games from studios we checked
// by hand (knockoffs using other people's game names are left out). rows are [md5, title, category, ratio]

const known = new Set(GAMES.map((g) => (g.kind === 'embed' ? g.embed : g.id)))
export const WALL_EXTRA: EmbedGame[] = (WALL_RAW as Array<[string, string, GameCategory, number]>)
  .filter(([m]) => !known.has(`https://html5.gamedistribution.com/${m}/`))
  .map(([m, title, category, ratio]) => ({
    kind: 'embed',
    provider: 'GameDistribution',
    id: `gd-${m}`,
    title,
    category,
    ratio,
    hype: 40,
    added: '2026-12-21',
    tagline: '',
    description: `${title}, from the GameDistribution catalog.`,
    controls: ['See the in-game instructions'],
    embed: `https://html5.gamedistribution.com/${m}/`,
    thumb: `https://img.gamedistribution.com/${m}-512x384.jpg`,
  }))

/** square art for wall tiles. gamedistribution makes a 512x512 of every game */
export function squareThumb(g: GameInfo): string | null {
  if (g.kind !== 'embed' || g.provider !== 'GameDistribution') return null
  const m = g.embed.match(/gamedistribution\.com\/([0-9a-f]{32})/)
  return m ? `https://img.gamedistribution.com/${m[1]}-512x512.jpg` : null
}
