import cover from './cover.svg?raw'
import { part } from '../src/drawing-ink'
import { lineArt as d, exteriorDrawing } from '../src/plate-views'

const ice = '#d7ebef',
  metal = '#c5d5dc',
  frame = '#f1f6f7',
  graphite = '#526975'
const fine = (s: string) => d(s, 'none', 0.5)
const feet = d('M-41 68H-31V72H-41ZM31 68H41V72H31Z', graphite)
const closed =
  part(1, d('M-45-72H45V68H-45Z', metal) + feet + fine('M-41 64H41M-40 66H40')) +
  part(
    2,
    d('M-45-68Q-45-71-42-71H42Q45-71 45-68V60Q45 63 42 63H-42Q-45 63-45 60Z', frame) +
      fine('M-42-68H42V60H-42ZM-38-70V-66M-40-70V-66') +
      d('M34-48H40V-12H34Z', graphite) +
      d('M35-46H39V-14H35Z', metal),
  )
const side =
  part(
    1,
    d('M-36-72H40V68H-36Z', frame) +
      feet +
      fine('M-32-68H36V62H-32ZM28 43H36V58H28Z') +
      Array.from({ length: 6 }, (_, i) => fine('M29 ' + (45 + 2 * i) + 'h6')).join(''),
  ) +
  part(9, d('M40-59H44V40H40Z', graphite) + fine('M40-54H44M40 35H44')) +
  part(3, d('M-39-70H-36V61H-39Z', graphite)) +
  part(2, d('M-46-70H-39V62H-46Z', metal) + d('M-51-48H-46V-12H-51Z', graphite))
const plan =
  part(1, d('M-45-43H45V33H-45Z', frame) + fine('M-42-40H42V30H-42Z')) +
  part(
    9,
    d('M-37-43V-47H37V-43Z', graphite) +
      Array.from({ length: 20 }, (_, i) => fine('M' + (-34 + 3.5 * i) + '-47v4')).join(''),
  ) +
  part(3, d('M-45 33H45V36H-45Z', graphite)) +
  part(
    2,
    d('M-45 36H45V43H-45Z', metal) +
      fine('M-43 38H43M-41 35V42H-35V35') +
      d('M34 43H40V48H34Z', graphite),
  )
export const exterior = exteriorDrawing({
  slug: 'fridge',
  cover,
  bounds: [90, 144, 95, 0],
  views: [closed, side, plan],
  marks: [
    [2, [-89, -44], '箱门', -99, false],
    [4, [-77, 10], '门架', 100, false],
    [1, [89, -18], '箱体', -93, true],
    [7, [24, 49], '抽屉', 100, true],
  ],
})
export const cabinet = cover
  .replace(/<svg[^>]*>/, '<g stroke="#203949" stroke-width="1.05">')
  .replace('</svg>', '</g>')

// A single bent tube travels from one side to the other, then returns one pitch lower.
export function coil(x: number, y: number, width: number, pitch: number, rows: number) {
  return 'M' + x + ' ' + y + turns(width, pitch, rows)
}
export function turns(width: number, pitch: number, rows: number) {
  let route = ''
  for (let i = 0; i < rows; i++) {
    const sign = i % 2 === 0 ? 1 : -1
    route += 'h' + sign * width
    if (i < rows - 1)
      route += `c${sign * pitch * 0.66} 0 ${sign * pitch * 0.66} ${pitch} 0 ${pitch}`
  }
  return route
}

export function pipe(route: string, color: string, w = 2.4) {
  return d(route, 'none', w + 0.86) + d(route, 'none', w, color)
}

export const compressor =
  d('M-21 13H21V15H-21Z', metal) +
  d('M-18 10h6v5h-6ZM12 10h6v5h-6Z', graphite) +
  d('M-17-2Q-17-13-7-13H7Q17-13 17-2V5Q17 12 8 12H-8Q-17 12-17 5Z', graphite) +
  d('M-18-1H18V2H-18Z', '#90a4ae', 0.65) +
  d('M-13-5Q-13-10-7-10H3M-14 5Q-14 9-9 9', 'none', 0.66, '#d3e1e5') +
  d('M-13-14H-8V-10H-13ZM8-14H13V-10H8Z', '#dc9965') +
  d('M-22 2H-15V10H-22Z', metal) +
  fine('M-20 4H-17M-20 6H-17')

const supports = Array.from({ length: 27 }, (_, i) =>
  d(`M${-32.5 + 2.5 * i}-34V33`, 'none', 0.46, '#6c8790'),
).join('')
export const back: Record<number, string> = {
  1:
    d('M-46-76H46V70H-46Z', frame) +
    d('M-42-72H42V36H-42Z', metal) +
    d('M-41 39H41V66H-41Z', '#dce6e7') +
    d('M-46 67H46V71H-46Z', metal) +
    feet +
    fine('M-39-69H39V-39H-39ZM-42 64H42M-39 41L-33 47V61H-39ZM39 41L33 47V61H39Z'),
  5:
    d('M-34-66H34V-43H-34Z', ice) +
    pipe(coil(-25, -62, 50, 5, 4), '#75bbc4', 1.28) +
    fine('M-31-65V-44M31-65V-44'),
  8: '<g transform="translate(0 51)">' + compressor + '</g>',
  9:
    supports +
    pipe(coil(-29, -31, 58, 6, 11), '#80949b', 1.72) +
    pipe('M10 37V35H-38V-31H-29', '#ce8560', 1.68) +
    pipe('M29 29H35V41', '#d5a16d', 1.6),
  10:
    d('M35 39V42L30 47L24 53L20 49L31 38Z', '#ebad6a') +
    fine('M24 49L32 41M26 51L34 43M22 47L26 51'),
  11: pipe('M22 51L21 52Q16 57 16 48V38H40V-57Q40-69 32-69H-25V-62', '#d69753', 0.94),
  12: pipe('M-25-47H-41V38H-10V37', '#60a8b6', 1.95),
}
export const rearOrder = [1, 5, 9, 10, 11, 12, 8]
