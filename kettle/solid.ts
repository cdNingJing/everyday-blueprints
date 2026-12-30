import cover from './cover.svg?raw'
import { lineArt as d } from '../src/plate-views'
import { fmt } from '../src/drawing-ink'

// Mounted coordinates, in the same projection as the outside drawing.
// The visible parts have one source of geometry on the cover and both sheets.
const drawing = new DOMParser().parseFromString(cover, 'image/svg+xml')
export const finishes = drawing.querySelector('defs')!.outerHTML
function outside(id: number) {
  const piece = drawing.querySelector('[data-part="' + id + '"]')!.cloneNode(true) as SVGGElement
  piece.removeAttribute('data-part')
  return piece.outerHTML
}
const metal = 'url(#kt-skin)',
  flat = 'url(#kt-cap)',
  resin = 'url(#kt-grip)',
  brass = 'url(#kt-brass)'
const fine = (s: string, color = '#354756', w = 0.43) => d(s, 'none', w, color)
const ring = (
  x: number,
  y: number,
  r: number,
  fill: string,
  w = 0.5,
  color = '#243643',
  h = 0.32 * r,
) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${fmt(h)}" fill="${fill}" stroke="${color}" stroke-width="${w}"/>`
function socket(x: number, y: number, r: number, depth: number, skin = metal, face = flat) {
  const h = fmt(r * 0.32)
  return (
    d(`M${x - r} ${y}v${depth}a${r} ${h} 0 0 0 ${2 * r} 0v-${depth}`, skin, 0.55) +
    ring(x, y, r, face)
  )
}
function screw(x: number, y: number) {
  return socket(x, y, 2.6, 1.4) + fine(`M${x - 1.6} ${y}h3.2m-1.6 -.64v1.28`, '#31414c', 0.5)
}
const filter =
  d('M-57-52L-47-60L-41-59L-39-55L-42-34L-52-27L-56-29Z', resin, 0.66) +
  d('M-56-52L-43-58L-46-35L-55-30Z', flat, 0.5) +
  '<path d="M-55-51L-44-56L-47-36L-54-32Z" fill="url(#kt-mesh)" stroke="#65717c" stroke-width=".5"/>' +
  d('M-58-54L-45-61L-40-59L-56-51Z', flat, 0.56) +
  fine('M-42-55L-44-35L-52-30', '#a0acb2') +
  '<defs><pattern id="kt-mesh" patternUnits="userSpaceOnUse" width="1.7" height="1.7"><path d="M0 0L1.7 1.7M0 1.7L1.7 0" stroke="#354656" stroke-width=".32"/></pattern></defs>'
const tube =
  d('M38 46V-43Q38-46 36-45L30-43V-50L36-52Q45-54 45-43V46Z', metal, 0.66) +
  d('M30-50C26-50 26-42 30-43C34-43 34-51 30-50Z', flat, 0.48) +
  d('M30-49C27.5-49 27.5-43.4 30-44C32.6-44 32.6-49.5 30-49Z', '#243643', 0.38) +
  fine('M33-49Q42-54 41-41V33', '#f6fafa', 0.6) +
  socket(41.5, 45, 4.1, 4) +
  socket(41.5, 38, 6, 5, resin, '#667986') +
  ring(41.5, 38, 3.45, metal) +
  fine('M38 38V31M45 38V31', '#405361', 0.63)
const plate =
  socket(0, 41.5, 52, 3) +
  socket(0, 39, 57, 2.5) +
  ring(0, 39, 55, '#617381', 0.5) +
  socket(0, 37, 53.4, 2.5, metal, flat) +
  ring(0, 37, 49.5, 'none', 0.39, '#89959d') +
  ring(0, 37, 47.9, 'none', 0.36, '#f6f7f6') +
  ring(0, 37, 32, 'none', 0.32, '#9da7ac') +
  ring(0, 37, 31, 'none', 0.31, '#f8fafb') +
  ring(41.5, 37, 5.8, metal) +
  ring(41.5, 37, 4, '#344552') +
  [-1, 1].map((x) => socket(x * 17, 49, 2, 6) + fine(`M${x * 17 - 2} 54q2 1 4 0`)).join('')
// A gap on the spout side leaves space for insulated ends. The applied
// highlights run along the sheathed tube rather than tracing a second loop.
const bend = 'M-34 39C-13 27 41 34 41 46S-14 65-34 53'
const heater =
  fine(bend, '#2e3e48', 8.3) +
  fine(bend, '#7d8a92', 7) +
  '<g transform="translate(0 -1.2)">' +
  fine(bend, '#c5cdd0', 4.3) +
  fine(bend, '#f1f2ee', 1.2) +
  '</g>' +
  [-1, 1]
    .map(
      (sign) =>
        `<g transform="translate(-34 ${46 + 7 * sign}) scale(1 ${sign})">` +
        d('M1-4L-5-6Q-10-5-9 0L-4 3L1 4Q-2 0 1-4Z', flat, 0.57) +
        d('M-5-5L-10-7Q-14-5-13-1L-8 1Q-9-3-5-5Z', '#f3eee1', 0.5) +
        d('M-11-5L-18-7L-20-5L-13-2Z', brass, 0.57) +
        ring(-16, -5, 1, '#485763', 0.3) +
        fine('M-8-6Q-12-4-11 0') +
        '</g>',
    )
    .join('')
const coupling =
  socket(0, 59, 16, 8, resin) +
  socket(0, 56, 19, 5, resin, '#62707a') +
  [-1, 1]
    .map(
      (s) =>
        `<g transform="scale(${s} 1)">` +
        d('M13 51H25V59L16 61L12 58Z', resin, 0.54) +
        d('M12 51L20 49L25 51L17 54Z', flat, 0.5) +
        screw(20, 51) +
        d('M14 55H27L28 57H16Z', brass, 0.5) +
        fine('M17 58v2M20 58v1M23 58v1', '#98a2a7') +
        '</g>',
    )
    .join('') +
  socket(0, 52, 15, 5, resin, '#41505b') +
  ring(0, 52, 12, '#16212b', 0.5) +
  ring(0, 52, 10, 'none', 0.6, '#86949c') +
  socket(0, 50, 6, 2, resin) +
  ring(0, 50, 3.5, brass, 0.56) +
  fine('M-11 56v3M11 56v3M-9 57v3M9 57v3M-13 63q12 5 26 0', '#72818a')
const control =
  d('M15 51L38 47L54 49V60L42 65L16 63Z', resin, 0.7) +
  d('M16 50L37 46L54 49L43 55L16 54Z', '#67737d', 0.54) +
  d('M18 55L30 55L30 62L18 61Z', '#111e26', 0.45) +
  fine(
    'M19 55V61M22 55V61M25 55V61M28 55V61M33 56V63M36 56V63M39 56V63M46 55V62M50 53V60',
    '#84949f',
    0.56,
  ) +
  d('M15 57H24L25 59L16 60Z', brass, 0.4) +
  screw(27, 51) +
  socket(41.5, 48, 10.2, 4, resin, '#172731') +
  ring(41.5, 48, 8.4, brass, 0.53) +
  fine('M37 47Q35 50 41 50Q47 50 46 47M38 47L41 48L45 47', '#4f4a3e', 0.63) +
  ring(41.5, 48, 1.1, '#876542', 0.35) +
  d('M48 55L55 53V56L49 58Z', metal, 0.49) +
  screw(20, 52)
export const solid: Record<number, string> = {
  1: outside(1),
  2: outside(2),
  3: filter,
  4: outside(4),
  5: tube,
  6: plate,
  7: heater,
  8: control,
  9: outside(9),
  10: outside(10),
  11: coupling,
  12: outside(12),
}
