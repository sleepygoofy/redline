// Builds REDLINE's hand-inked icon set: node scripts/icons/build-icons.mjs
// Each icon is a few shapes on a 32×32 grid, drawn through Rough.js once (fixed seed per icon) so the
// lines wobble like pen on paper. Output: src/components/art/icons.gen.ts (static path data, no runtime cost).
import rough from 'roughjs'
import { writeFileSync } from 'node:fs'

const C = {
  red: '#e3262e', gold: '#ffc21a', blue: '#2a7be4', green: '#3ccf8e', pink: '#ff7eb6', cream: '#fff3d6', navy: '#14204a',
  purple: '#a78bfa', gray: '#c3cad3', sky: '#8fd3ff', orange: '#ff8a2a', brown: '#a0642a', white: '#ffffff', dark: '#3a3540', tan: '#e9c48a',
}

// Shape helpers. o = extra options: fill, w (stroke width), main (fill swaps to paper when the icon is "hollow"), tf (transform), onlyFill.
const rect = (x, y, w, h, o = {}) => ({ k: 'rect', a: [x, y, w, h], ...o })
const circle = (cx, cy, r, o = {}) => ({ k: 'circle', a: [cx, cy, r * 2], ...o })
const ellipse = (cx, cy, rx, ry, o = {}) => ({ k: 'ellipse', a: [cx, cy, rx * 2, ry * 2], ...o })
const poly = (pts, o = {}) => ({ k: 'poly', a: [pts], ...o })
const path = (d, o = {}) => ({ k: 'path', a: [d], ...o })
const line = (x1, y1, x2, y2, o = {}) => ({ k: 'line', a: [x1, y1, x2, y2], ...o })
/** Not roughened: tiny details (dots, stripes) that would turn to mush. */
const raw = (d, o = {}) => ({ k: 'raw', d, ...o })
/** A thick colored stroke with an ink outline (arrow shafts, handles). */
const tube = (d, color, w = 3) => [raw(d, { stroke: '#1a1614', w: w + 2.6 }), raw(d, { stroke: color, w })]

const star = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5
  const rr = i % 2 ? r : R
  return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]
})
const gear = (cx, cy, R, r, teeth) => Array.from({ length: teeth * 4 }, (_, i) => {
  const a = (i / (teeth * 4)) * Math.PI * 2
  const rr = i % 4 < 2 ? R : r
  return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]
})
const arrowRight = [[4, 12.5], [16, 12.5], [16, 6], [28, 16], [16, 26], [16, 19.5], [4, 19.5]]
const rot = (deg) => `rotate(${deg} 16 16)`

const ICONS = {
  GameController: [
    path('M6 12C6 9 8.5 8 11 8H21C23.5 8 26 9 26 12L28 22C28.5 25.5 24.5 26.5 22.5 23.5L20.5 21H11.5L9.5 23.5C7.5 26.5 3.5 25.5 4 22Z', { fill: C.green }),
    raw('M10 12.5v5M7.5 15h5', { stroke: '#1a1614', w: 2.2 }),
    raw('M21 13.4a1.4 1.4 0 1 0 .01 0Z', { fill: C.red }),
    raw('M23.8 16.2a1.4 1.4 0 1 0 .01 0Z', { fill: C.blue }),
  ],
  Heart: [
    path('M16 27C10 22.5 4 18.5 4 11.5C4 7.5 7 5 10.2 5C13 5 15 7 16 9.2C17 7 19 5 21.8 5C25 5 28 7.5 28 11.5C28 18.5 22 22.5 16 27Z', { fill: C.red, main: true }),
    raw('M8 9.5q1.5-2.5 4-2', { stroke: '#fff', w: 1.8, onlyFill: true }),
  ],
  ArrowSquareOut: [rect(4, 9, 18, 18, { fill: C.cream }), ...tube('M13 18L26 5', C.blue, 2.6), raw('M18.5 4.5H27V13', { stroke: '#1a1614', w: 3 })],
  MagnifyingGlass: [...tube('M19.5 19.5L27 27', C.brown, 3.4), circle(13, 13, 8.5, { fill: C.sky }), raw('M8.5 11.5q1-3.5 4.5-3.8', { stroke: '#fff', w: 1.8 })],
  List: [
    rect(4.5, 6.5, 4.5, 4.5, { fill: C.red }), rect(4.5, 13.8, 4.5, 4.5, { fill: C.gold }), rect(4.5, 21, 4.5, 4.5, { fill: C.blue }),
    raw('M12.5 8.8H27M12.5 16H27M12.5 23.3H27', { stroke: '#1a1614', w: 2.6 }),
  ],
  YoutubeLogo: [rect(3, 7, 26, 18, { fill: C.red }), poly([[13, 11], [21.5, 16], [13, 21]], { fill: C.white, w: 1.6 })],
  Trophy: [
    raw('M9.5 8H6C5 12.5 7 14.5 10 14.5M22.5 8H26C27 12.5 25 14.5 22 14.5', { stroke: '#1a1614', w: 2.2 }),
    path('M9 5H23V11C23 16 20 19 16 19C12 19 9 16 9 11Z', { fill: C.gold }),
    rect(14, 19, 4, 4, { fill: C.gold }), rect(10, 23, 12, 5, { fill: C.brown }),
    raw('M12 7.5v4', { stroke: '#fff', w: 1.6 }),
  ],
  Info: [circle(16, 16, 12.5, { fill: C.blue }), raw('M16 14.5v9', { stroke: '#fff', w: 3.4 }), raw('M16 8.3a1.9 1.9 0 1 0 .01 0Z', { fill: '#fff' })],
  Star: [poly(star(16, 17, 13, 5.6), { fill: C.gold, main: true })],
  FilmSlate: [
    rect(4, 13, 24, 15, { fill: C.pink }),
    poly([[4, 8], [26.5, 3.5], [27.5, 8.5], [5, 13]], { fill: C.white }),
    raw('M9 7l2 4.6M14.5 5.9l2 4.6M20 4.8l2 4.6', { stroke: '#1a1614', w: 2.2 }),
    raw('M8 18h16M8 22.5h10', { stroke: '#1a1614', w: 1.6 }),
  ],
  ArrowClockwise: [...tube('M25.5 17A9.5 9.5 0 1 1 21 8.5', C.green, 3), poly([[17.5, 3.5], [26.5, 6], [21.5, 13]], { fill: C.green, w: 1.8 })],
  ArrowCounterClockwise: [...tube('M6.5 17A9.5 9.5 0 1 0 11 8.5', C.green, 3), poly([[14.5, 3.5], [5.5, 6], [10.5, 13]], { fill: C.green, w: 1.8 })],
  ShieldCheck: [
    path('M16 3L27 7V15C27 22 22 26.5 16 29C10 26.5 5 22 5 15V7Z', { fill: C.purple }),
    raw('M10.5 15.5L14.5 19.8L22 11.5', { stroke: '#1a1614', w: 3.2 }),
  ],
  Warning: [poly([[16, 3.5], [29.5, 27.5], [2.5, 27.5]], { fill: C.gold }), raw('M16 11v8', { stroke: '#1a1614', w: 3.2 }), raw('M16 21.6a1.8 1.8 0 1 0 .01 0Z', { fill: '#1a1614' })],
  Trash: [
    raw('M13 6V3.5h6V6', { stroke: '#1a1614', w: 2 }),
    path('M7.5 10H24.5L22.5 28.5H9.5Z', { fill: C.gray }),
    rect(4.5, 6, 23, 4.5, { fill: C.gray }),
    raw('M13 14v10.5M16 14v10.5M19 14v10.5', { stroke: '#1a1614', w: 1.6 }),
  ],
  House: [
    rect(7, 14, 18, 14, { fill: C.gold }),
    poly([[2.5, 15.5], [16, 4], [29.5, 15.5]], { fill: C.red }),
    rect(14, 19.5, 5, 8.5, { fill: C.brown, w: 1.6 }), rect(8.8, 17.5, 3.6, 3.6, { fill: C.sky, w: 1.4 }),
  ],
  ClockCounterClockwise: [
    circle(17, 17, 11.5, { fill: C.cream }),
    raw('M17 11V17L21.5 20', { stroke: '#1a1614', w: 2.4 }),
    raw('M3.5 8.5l1.2 5.2 5.2-1.4', { stroke: C.blue, w: 2.4 }),
  ],
  ArrowRight: [poly(arrowRight, { fill: C.green })],
  ArrowLeft: [poly(arrowRight, { fill: C.green, tf: rot(180) })],
  ArrowUp: [poly(arrowRight, { fill: C.green, tf: rot(-90) })],
  ArrowDown: [poly(arrowRight, { fill: C.green, tf: rot(90) })],
  ArrowsOut: [
    rect(10.5, 10.5, 11, 11, { fill: C.sky, w: 1.6 }),
    raw('M4.5 12V4.5H12M27.5 12V4.5H20M4.5 20V27.5H12M27.5 20V27.5H20', { stroke: '#1a1614', w: 3 }),
    raw('M5 5L10 10M27 5L22 10M5 27L10 22M27 27L22 22', { stroke: '#1a1614', w: 2.4 }),
  ],
  BookOpen: [
    path('M16 8C12 5 7 5 3 6.5V26C7 24.5 12 24.5 16 27Z', { fill: C.cream }),
    path('M16 8C20 5 25 5 29 6.5V26C25 24.5 20 24.5 16 27Z', { fill: C.white }),
    raw('M6.5 11h6M6.5 15h6M6.5 19h4.5M19.5 11h6M19.5 15h6M19.5 19h4.5', { stroke: '#8a8a8a', w: 1.4 }),
  ],
  BookmarkSimple: [path('M8 3H24V29L16 22L8 29Z', { fill: C.red, main: true })],
  CheckCircle: [circle(16, 16, 12.5, { fill: C.green }), raw('M10 16.5l4.2 4.2 8-9', { stroke: '#1a1614', w: 3.2 })],
  Confetti: [
    poly([[4, 28.5], [11, 11], [21, 21]], { fill: C.gold }),
    raw('M8.2 18.5l5.5 5.4M6 24l3.5 3.4', { stroke: C.red, w: 2 }),
    raw('M20.5 4.5a1.8 1.8 0 1 0 .01 0ZM26.5 10a1.8 1.8 0 1 0 .01 0Z', { fill: C.pink }),
    raw('M24 3.3h3v3h-3Z', { fill: C.blue }),
    raw('M15.5 8q2-3 4 0t4 0M21 15q2.5-1 3.5 1.5t3.5 1', { stroke: C.green, w: 2 }),
  ],
  DownloadSimple: [raw('M4 20V26.5H28V20', { stroke: '#1a1614', w: 3 }), poly([[12, 3.5], [20, 3.5], [20, 11.5], [25, 11.5], [16, 21], [7, 11.5], [12, 11.5]], { fill: C.blue })],
  UploadSimple: [raw('M4 20V26.5H28V20', { stroke: '#1a1614', w: 3 }), poly([[12, 21], [20, 21], [20, 13], [25, 13], [16, 3.5], [7, 13], [12, 13]], { fill: C.green })],
  Face: [
    circle(16, 16, 12.5, { fill: C.gold }),
    raw('M12 11.3a1.9 1.9 0 1 0 .01 0ZM20 11.3a1.9 1.9 0 1 0 .01 0Z', { fill: '#1a1614' }),
    raw('M10.5 18.5q5.5 5.5 11 0', { stroke: '#1a1614', w: 2.2 }),
  ],
  FilmStrip: [
    rect(6, 3, 20, 26, { fill: C.dark }),
    raw('M7.5 5.5h2v2h-2ZM7.5 10h2v2h-2ZM7.5 14.5h2v2h-2ZM7.5 19h2v2h-2ZM7.5 23.5h2v2h-2ZM22.5 5.5h2v2h-2ZM22.5 10h2v2h-2ZM22.5 14.5h2v2h-2ZM22.5 19h2v2h-2ZM22.5 23.5h2v2h-2Z', { fill: '#fff' }),
    rect(11, 5.5, 10, 9, { fill: C.sky, w: 1.4 }), rect(11, 17.5, 10, 9, { fill: C.pink, w: 1.4 }),
  ],
  Fire: [
    path('M16 29C9 29 6 24.5 6 19.5C6 14 11 12 11 5.5C15 8 17 11 17 14C18 12 19 10 19 7.5C24 11 26 16 26 20C26 25 22 29 16 29Z', { fill: C.orange }),
    path('M16 28C12.5 28 11 25.5 11 23C11 20 14 19 14 16C17 18 21 20 21 23.5C21 26 19 28 16 28Z', { fill: C.gold, w: 1.6 }),
  ],
  Flag: [...tube('M7 3.5V29', C.brown, 2.4), path('M8.5 5C12 3 16 8 20 6C23 5 25 4.5 27.5 5V17C24.5 16 22 18 18 18.5C14 19 12 15.5 8.5 17Z', { fill: C.red })],
  FloppyDisk: [
    path('M4 4H23L28 9V28H4Z', { fill: C.blue }),
    rect(8.5, 4, 12.5, 8, { fill: '#dfe6ee', w: 1.6 }),
    raw('M17 5.6h2.4v4.6H17Z', { fill: C.dark }),
    rect(9, 17.5, 14, 10.5, { fill: C.white, w: 1.6 }),
    raw('M11.5 20.5h9M11.5 23.5h6', { stroke: C.red, w: 1.4 }),
  ],
  GearSix: [poly(gear(16, 16, 13, 9.5, 6), { fill: C.gray }), circle(16, 16, 4, { fill: C.cream, w: 1.8 })],
  Ghost: [
    path('M7 28V14C7 8 11 4 16 4C21 4 25 8 25 14V28L22 25.5L19 28L16 25.5L13 28L10 25.5Z', { fill: C.white }),
    raw('M12.5 12.3a1.7 2.3 0 1 0 .01 0ZM19.5 12.3a1.7 2.3 0 1 0 .01 0Z', { fill: '#1a1614' }),
    raw('M14 19.5q2 1.6 4 0', { stroke: '#1a1614', w: 1.8 }),
  ],
  Globe: [
    circle(16, 16, 12.5, { fill: C.sky }),
    raw('M16 3.5C10 8.5 10 23.5 16 28.5M16 3.5C22 8.5 22 23.5 16 28.5M3.8 16H28.2M5.8 9.8Q16 12.5 26.2 9.8M5.8 22.2Q16 19.5 26.2 22.2', { stroke: '#1a1614', w: 1.5 }),
  ],
  GlobeHemisphereWest: [
    circle(16, 16, 12.5, { fill: C.sky }),
    path('M8 8.5C11 7 14.5 7.5 15 10.5C15.5 13 12.5 13.5 13 16.5C13.5 19.5 10.5 20.5 9 18C7.5 15.5 5.5 14 6 11.5Z', { fill: C.green, w: 1.5 }),
    path('M18.5 17.5C21.5 17 24.5 18.5 23.5 22C22.5 25 19 26 18 23.5C17 21 16.5 18 18.5 17.5Z', { fill: C.green, w: 1.5 }),
    path('M19 6C21 5.5 23 6.5 22.5 8.5C22 10 19.5 10 19 8.5Z', { fill: C.green, w: 1.4 }),
  ],
  Joystick: [
    rect(5, 21.5, 22, 7, { fill: C.navy }),
    ...tube('M16 21.5V11', '#5b5b66', 2.4),
    circle(16, 8.5, 5, { fill: C.red }),
    raw('M14 6.5q1-1.6 3-1.4', { stroke: '#fff', w: 1.4 }),
    raw('M23 25a1.6 1.6 0 1 0 .01 0Z', { fill: C.gold }),
  ],
  Keyboard: [
    rect(2.5, 8.5, 27, 16, { fill: C.cream }),
    raw('M6 12.5h2.5M10.5 12.5H13M15 12.5h2.5M19.5 12.5H22M24 12.5h2M7 16.5h2.5M11.5 16.5H14M16 16.5h2.5M20.5 16.5H23M10 20.5h12', { stroke: '#1a1614', w: 2 }),
  ],
  Layout: [rect(4, 5, 24, 22, { fill: C.white }), rect(4, 5, 24, 5.5, { fill: C.red, w: 1.6 }), rect(4, 10.5, 7.5, 16.5, { fill: C.sky, w: 1.6 })],
  Lightning: [poly([[18.5, 2.5], [6, 18], [14, 18], [11, 29.5], [26, 12.5], [17.5, 12.5], [21.5, 2.5]], { fill: C.gold })],
  Link: [
    ellipse(11.5, 20.5, 8.5, 4.6, { fill: 'none', tf: 'rotate(-45 11.5 20.5)', w: 2.8 }),
    ellipse(20.5, 11.5, 8.5, 4.6, { fill: 'none', tf: 'rotate(-45 20.5 11.5)', w: 2.8 }),
    raw('M13 19L19 13', { stroke: C.blue, w: 2.4 }),
  ],
  Monitor: [
    poly([[13, 22], [19, 22], [20.5, 26.5], [11.5, 26.5]], { fill: C.gray, w: 1.6 }),
    rect(8.5, 26, 15, 3, { fill: C.gray, w: 1.6 }),
    rect(3, 4.5, 26, 18, { fill: C.navy }),
    rect(5.8, 7.3, 20.4, 12.4, { fill: C.sky, w: 1.4 }),
  ],
  Newspaper: [
    rect(4, 5, 24, 22, { fill: C.white }),
    raw('M7.5 8.5h17v3.5h-17Z', { fill: C.dark }),
    rect(7.5, 15, 7, 8.5, { fill: C.gray, w: 1.4 }),
    raw('M17.5 15.5h7M17.5 19h7M17.5 22.5h5', { stroke: '#555', w: 1.5 }),
  ],
  Palette: [
    path('M16 4C23 4 29 9 29 15C29 19 26 20 23 19.5C20.5 19 19.5 21 20.5 23C21.5 25.5 20 28 16 28C9 28 3 22.5 3 16C3 9 9 4 16 4Z', { fill: C.tan }),
    circle(10, 11.5, 2.3, { fill: C.red, w: 1.3 }), circle(16, 8.5, 2.3, { fill: C.gold, w: 1.3 }),
    circle(22, 11, 2.3, { fill: C.blue, w: 1.3 }), circle(8.8, 18.5, 2.3, { fill: C.green, w: 1.3 }),
  ],
  PencilSimple: [
    rect(4, 12.5, 17.5, 7, { fill: C.gold, tf: rot(-45) }),
    poly([[21.5, 12.5], [28.5, 16], [21.5, 19.5]], { fill: C.cream, tf: rot(-45) }),
    raw('M26 14.8L28.5 16L26 17.2Z', { fill: '#1a1614', tf: rot(-45) }),
    rect(1.5, 12.5, 3, 7, { fill: C.pink, tf: rot(-45), w: 1.6 }),
  ],
  Planet: [
    raw('M3.5 20.5C2 17 9 12 16 10.5C23 9 29.5 9.5 28.5 13', { stroke: C.gold, w: 2.4 }),
    circle(16, 16, 8.5, { fill: C.purple }),
    raw('M12 12.5q1.5-2 4-2', { stroke: '#fff', w: 1.5 }),
    ...tube('M28.5 13C30 17 22.5 21 16 22.5C9 24 3 24 3.5 20.5', C.gold, 2),
  ],
  Play: [poly([[8, 4], [27.5, 16], [8, 28]], { fill: C.green })],
  Plug: [
    raw('M12.5 12V5M19.5 12V5', { stroke: '#1a1614', w: 3 }),
    path('M8.5 11.5H23.5V17C23.5 21 20.5 23.5 16 23.5C11.5 23.5 8.5 21 8.5 17Z', { fill: C.gray }),
    raw('M16 23.5V26.5C16 29 19.5 29 22 29', { stroke: '#1a1614', w: 2.6 }),
  ],
  PlugsConnected: [
    rect(3, 11.5, 10, 9, { fill: C.gray, tf: rot(-45) }),
    raw('M13 14H17M13 18H17', { stroke: '#1a1614', w: 2.4, tf: rot(-45) }),
    rect(17, 11.5, 10, 9, { fill: C.green, tf: rot(-45) }),
    raw('M8 3l1.5 3M3 8l3 1.5M24 29l-1.5-3M29 24l-3-1.5', { stroke: C.gold, w: 2 }),
  ],
  Plus: [poly([[12, 4], [20, 4], [20, 12], [28, 12], [28, 20], [20, 20], [20, 28], [12, 28], [12, 20], [4, 20], [4, 12], [12, 12]], { fill: C.green })],
  Popcorn: [
    circle(10, 12.5, 3.6, { fill: C.cream, w: 1.6 }), circle(15, 9, 4, { fill: C.cream, w: 1.6 }), circle(21, 10, 3.8, { fill: C.cream, w: 1.6 }),
    circle(24.5, 13.5, 3, { fill: C.cream, w: 1.6 }), circle(16.5, 13, 3, { fill: C.cream, w: 1.6 }),
    poly([[6.5, 14], [25.5, 14], [22.5, 29], [9.5, 29]], { fill: C.white }),
    raw('M11 15.5l1.6 12M16 15.5v12M21 15.5l-1.6 12', { stroke: C.red, w: 2.2 }),
  ],
  Prohibit: [circle(16, 16, 12.5, { fill: C.red }), circle(16, 16, 8, { fill: C.white, w: 1.8 }), ...tube('M10.5 21.5L21.5 10.5', C.red, 3)],
  Question: [
    circle(16, 16, 12.5, { fill: C.gold }),
    raw('M12 12.5C12 9 14.5 7.8 16.3 7.8C18.8 7.8 20.5 9.6 20.5 11.8C20.5 15 16.3 15.3 16.3 18.5', { stroke: '#1a1614', w: 3 }),
    raw('M16.3 21.7a1.8 1.8 0 1 0 .01 0Z', { fill: '#1a1614' }),
  ],
  Rocket: [
    path('M12.5 21.5C13 26 16 29.5 16 29.5C16 29.5 19 26 19.5 21.5Z', { fill: C.orange, tf: rot(35) }),
    poly([[10.5, 15.5], [6, 24], [10.5, 22]], { fill: C.red, tf: rot(35) }),
    poly([[21.5, 15.5], [26, 24], [21.5, 22]], { fill: C.red, tf: rot(35) }),
    path('M16 2.5C21 6.5 22.5 13 21.5 21.5H10.5C9.5 13 11 6.5 16 2.5Z', { fill: C.white, tf: rot(35) }),
    circle(16, 12, 2.8, { fill: C.sky, w: 1.6, tf: rot(35) }),
  ],
  Shuffle: [
    ...tube('M3 9H9C15 9 17 23 23 23H25', C.gold, 2.4),
    ...tube('M3 23H9C15 23 17 9 23 9H25', C.gold, 2.4),
    poly([[23.5, 4.5], [29.5, 9], [23.5, 13.5]], { fill: C.gold, w: 1.6 }),
    poly([[23.5, 18.5], [29.5, 23], [23.5, 27.5]], { fill: C.gold, w: 1.6 }),
  ],
  SpeakerHigh: [poly([[3.5, 12], [10, 12], [17, 5], [17, 27], [10, 20], [3.5, 20]], { fill: '#5b6b82' }), raw('M21 11.5q3 4.5 0 9M24.5 7.5q6 8.5 0 17', { stroke: '#1a1614', w: 2.4 })],
  Television: [
    raw('M11 3L16 8L21 3', { stroke: '#1a1614', w: 2 }),
    rect(3, 8, 26, 18.5, { fill: C.brown }),
    rect(6, 11, 15.5, 12.5, { fill: C.sky, w: 1.6 }),
    raw('M24.8 12.6a1.5 1.5 0 1 0 .01 0ZM24.8 18a1.5 1.5 0 1 0 .01 0Z', { fill: C.gold }),
    raw('M6 28.5h4M22 28.5h4', { stroke: '#1a1614', w: 2 }),
  ],
  User: [circle(16, 10, 5.8, { fill: C.cream }), path('M5 28.5C5 21.5 10 17.5 16 17.5C22 17.5 27 21.5 27 28.5Z', { fill: C.blue })],
  Users: [
    circle(22.5, 9, 4.6, { fill: C.cream }),
    path('M16 22C17 17.5 19.5 15.5 22.5 15.5C26.5 15.5 29.5 18.5 29.5 24.5H17Z', { fill: C.green }),
    circle(11.5, 11, 5.2, { fill: C.cream }),
    path('M2.5 28.5C2.5 22 7 18.5 11.5 18.5C16.5 18.5 21 22 21 28.5Z', { fill: C.blue }),
  ],
  X: [...tube('M7 7L25 25', C.red, 3.4), ...tube('M25 7L7 25', C.red, 3.4)],
}

const gen = rough.generator()
const r1 = (s) => s.replace(/-?\d+\.\d+/g, (n) => String(Math.round(parseFloat(n) * 10) / 10))
const out = {}
for (const [name, shapes] of Object.entries(ICONS)) {
  let seed = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) + 1
  const layers = []
  for (const s of shapes) {
    const extra = {}
    if (s.main) extra.main = 1
    if (s.onlyFill) extra.onlyFill = 1
    if (s.tf) extra.tf = s.tf
    if (s.k === 'raw') {
      layers.push({ d: s.d, ...(s.fill ? { fill: s.fill } : {}), ...(s.stroke ? { stroke: s.stroke, w: s.w ?? 2 } : {}), ...extra })
      continue
    }
    const fill = s.fill && s.fill !== 'none' ? s.fill : undefined
    const o = { seed: seed++, roughness: 0.75, bowing: 0.9, strokeWidth: s.w ?? 2.2, stroke: '#1a1614', fill, fillStyle: 'solid', disableMultiStroke: true, disableMultiStrokeFill: true, preserveVertices: true }
    const d =
      s.k === 'rect' ? gen.rectangle(...s.a, o) : s.k === 'circle' ? gen.circle(...s.a, o) : s.k === 'ellipse' ? gen.ellipse(...s.a, o) : s.k === 'poly' ? gen.polygon(...s.a, o) : s.k === 'line' ? gen.line(...s.a, o) : gen.path(...s.a, o)
    for (const p of gen.toPaths(d)) {
      if (p.fill && p.fill !== 'none') layers.push({ d: r1(p.d), fill: p.fill, ...extra })
      else layers.push({ d: r1(p.d), stroke: '#1a1614', w: s.w ?? 2.2, ...(s.tf ? { tf: s.tf } : {}) })
    }
  }
  out[name] = layers
}

writeFileSync(
  new URL('../../src/components/art/icons.gen.ts', import.meta.url),
  `// Generated by scripts/icons/build-icons.mjs — edit the shapes there and re-run, don't edit this file.\n/* eslint-disable */\nexport interface IconLayer { d: string; fill?: string; stroke?: string; w?: number; tf?: string; main?: 1; onlyFill?: 1 }\nexport const ICON_DATA: Record<string, IconLayer[]> = ${JSON.stringify(out)}\n`,
)
console.log(Object.keys(out).length, 'icons written')
