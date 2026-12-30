import { callout, label, part, path, type Point } from '../src/drawing-ink'
import { annotation, at, staticSheet } from '../src/plate-views'

// The underside and the enlargement share geometry. The handle points down.
// Proportions are based on the U1852 photographs in Humphries' kettle teardown.
const ink = '#172531'
const well = '#111d27'
const graphite = '#34424d'
const edge = '#88979f'
const shine = '#fafcf9'
const steel = 'url(#kbu-steel)'
const nickel = 'url(#kbu-nickel)'
const brass = 'url(#kbu-brass)'
const resin = 'url(#kbu-resin)'

function metal(id: string, angle: number, colors: string[]) {
  const stops = colors
    .map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`)
    .join('')
  return `<linearGradient id="kbu-${id}" gradientTransform="rotate(${angle} .5 .5)">${stops}</linearGradient>`
}

const materials = `<defs>
  ${metal('steel', 32, ['#8c9ba3', '#f3f5f1', '#c6ced0', '#e3e7e6', '#99a7ad', '#eff1ee', '#bac2c8'])}
  ${metal('nickel', 62, ['#4a5b66', '#d1dbde', '#f6f6f2', '#9fa8ad', '#7b8990', '#dde2e0'])}
  ${metal('brass', 56, ['#aa6633', '#edc48a', '#ffedc3', '#c08748', '#f5d29c', '#ae6e39'])}
  ${metal('resin', 83, ['#65727b', '#364652', '#24333e', '#3c4b56', '#1c2833'])}
  <radialGradient id="kbu-tube" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="74">
    <stop offset=".78" stop-color="#667079"/>
    <stop offset=".814" stop-color="#b7c0c3"/>
    <stop offset=".86" stop-color="#fafbf7"/>
    <stop offset=".91" stop-color="#dfe3e4"/>
    <stop offset=".96" stop-color="#9ba6aa"/>
    <stop offset=".99" stop-color="#66737d"/>
  </radialGradient>
</defs>`

const face = (shape: string, fill: string, width = 0.52, stroke = ink) =>
  path(shape, fill, stroke, width)
const line = (shape: string, stroke = ink, width = 0.36) => path(shape, 'none', stroke, width)
function ring(x: number, y: number, r: number, fill: string, stroke = ink, width = 0.46) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
}
function sides(body: string) {
  return body + `<g transform="scale(-1 1)">${body}</g>`
}

function screw(x: number, y: number, angle: number) {
  return (
    `<g transform="translate(${x} ${y}) rotate(${angle})">` +
    ring(0, 0, 4.85, nickel) +
    ring(0, 0, 3.9, well) +
    ring(0, 0, 3.22, steel) +
    face(
      'M-.53-2.32H.53L.7-.7L2.32-.53V.53L.7.7L.53 2.32H-.53L-.7.7L-2.32.53V-.53L-.7-.7Z',
      well,
      0.23,
    ) +
    line('M-3 0Q-2.3-3 0-3M-.5 1.1V2M-1.1.5H-2', shine, 0.3) +
    '</g>'
  )
}

function heaterPlate() {
  const pan =
    ring(0, 0, 99, resin) +
    ring(0, 0, 98.1, 'none', '#cad5d9', 0.5) +
    ring(0, 0, 94.6, well) +
    ring(0, 0, 92.7, steel) +
    ring(0, 0, 90.4, 'none', '#75848b', 0.36) +
    ring(0, 0, 88.9, 'none', shine, 0.75) +
    ring(0, 0, 78.3, 'none', '#98a6ac', 0.4) +
    ring(0, 0, 75.9, 'none', shine, 0.85) +
    ring(0, 0, 56.5, 'none', '#727e85', 0.35) +
    ring(0, 0, 55.6, 'none', shine, 0.7)
  return part(6, pan)
}

function bracket() {
  const mountingPlate =
    sides(
      face('M-6-41C-19-41-36-30-43-15Q-53 9-38 28L-36 34H-27L-22 29H-4V-29H-6Z', nickel, 0.38) +
        ring(-40.7, 17.9, 1.7, '#738088') +
        ring(-40.7, 17.9, 0.8, steel, 'none') +
        line('M-39.1 24L-36.1 30.7H-29M-43 15L-42 11', shine, 0.62),
    ) + face('M-8-32V-37Q-8-42-4-43H4Q8-42 8-37V-32Z', steel, 0.4)
  return part(11, mountingPlate)
}

function heater() {
  const bend = 'M-34.6-64.83A73.5 73.5 0 1 0 34.6-64.83L27.47-51.64A58.5 58.5 0 1 1-27.47-51.64Z'
  const terminals = sides(
    face('M-24-61L-18-67Q-14-73-10-73H-7V-69H-10Q-13-69-15-66L-21-60Z', nickel) +
      face('M-32-63L-23-68L-18-61L-27-55Z', '#f4f0e6') +
      line('M-29-63L-25-59M-22-65L-20-61', '#abb4b4', 1) +
      face('M-46.1-36L-56.2-45Q-49.4-55-35-64L-31-65L-22-54L-23-50Q-38-42-46.1-36Z', steel, 0.45) +
      line('M-55-45Q-49-46-46-36M-34-63L-24-51M-37-61L-26-49', '#7c8a92', 0.42) +
      line('M-39-60L-27-46M-50-43L-38-53', shine, 0.64),
  )
  return part(
    7,
    face(bend, 'url(#kbu-tube)', 0.52, '#58646b') +
      line('M-34.8-65.8A74.45 74.45 0 1 0 34.8-65.8', shine, 0.62) +
      terminals,
  )
}

function sleevedWire(shape: string, fill: string, highlight: string, size: number) {
  return (
    line(shape, ink, size + 0.92) +
    line(shape, fill, size) +
    `<g transform="translate(-.36 -.44)">${line(shape, highlight, size * 0.22)}</g>`
  )
}

const wiring = part(
  7,
  sides(
    face('M-23-21L-12-45L-8-43L-17-18Z', brass) +
      face('M-17.7-37L-13.2-47.4L-9.3-45.5L-13.8-35Z', nickel) +
      line('M-17-38L-13-36M-16.6-39L-12.6-37M-14.5-45L-10.5-43'),
  ) +
    sleevedWire('M-10-71C-27-70-7-54-12-47', '#27343e', '#899195', 2.1) +
    sleevedWire('M10-71C28-75 5-55 12-47', '#ad5433', '#f2b593', 2.1) +
    sleevedWire('M-11-59L-11-51M11-59L11-51', '#dfe5e3', '#fff', 3.05),
)

// Shoulder brackets and the crimp terminals flank the circular inlet.
function socketCarrier() {
  const shoulder =
    face(
      'M-6-33H-13L-16-26L-28-30L-36-15L-45-14Q-50-13-50-9V7Q-50 12-45 12H-37L-25 23L-25 35H-21V49H-8L-5 31V21H-1V-28H-6Z',
      resin,
    ) +
    face('M-44-12H-34L-28-7V7H-41L-46 4V-9Z', well) +
    line('M-29 9H-42Q-47 9-47 6V-9L-44-12H-37M-25 22L-37 11H-45', edge, 0.64) +
    face('M-42-3Q-44-3-44-1V.5Q-44 2-42 2H-33V-3Z', brass) +
    ring(-40.6, -0.5, 1.25, nickel, '#6b4f35', 0.32) +
    face('M-34-4H-32V6H-34Z', nickel, 0.35) +
    face('M-33-4L-26-6V-3H-30V4H-33Z', brass, 0.28) +
    face('M-17-24L-28-29L-34-17L-23-12Z', graphite) +
    face('M-22-22L-27-24L-29-20L-24-18Z', well) +
    line('M-33-17L-28-27L-19-23M-35-14H-29L-24-12M-48-9V-3', edge, 0.52) +
    ring(-31, -26, 4.95, nickel) +
    ring(-31, -26, 3.9, graphite) +
    ring(-31, -26, 2.85, well, '#839098', 0.42) +
    face('M-12-29V-35H-8V-29Z', nickel, 0.4) +
    face('M-48-4H-51V1H-48Z', nickel, 0.28) +
    face('M-38 12H-29L-25 19V22Z', well, 0.4) +
    line('M-35 13H-29L-26 19', '#74858d', 0.51)
  return part(
    11,
    sides(shoulder) +
      face('M-8-30H8V-20H-8Z', nickel, 0.3) +
      screw(-29.2, 28, 14) +
      screw(29.2, 28, -23) +
      screw(0, -37, -11),
  )
}

function socket() {
  return part(
    11,
    ring(0, 0, 26.5, resin) +
      ring(0, 0, 25.65, 'none', '#8ea3ad', 0.5) +
      ring(0, 0, 24, well) +
      ring(0, 0, 21.7, brass) +
      ring(0, 0, 20.85, '#141d25') +
      ring(0, 0.8, 18.7, resin) +
      ring(0, 0.8, 17.6, 'none', '#768991', 0.35) +
      ring(0, 0.7, 11.5, well) +
      ring(0, 0.7, 10.1, nickel) +
      ring(0, 0.7, 9.2, well) +
      ring(0, 0.7, 6.2, '#293642') +
      ring(0, 0.7, 4.3, well) +
      ring(0, 0.7, 2.2, brass) +
      ring(0, 0.2, 1.25, shine, '#bea276', 0.24) +
      sides(
        ring(-14.3, 1.8, 1.8, '#28323a', edge, 0.45) +
          line('M-15.35 1.8H-13.25M-26-3A26 26 0 0 1-8-24.7', '#d1ddde', 0.36),
      ) +
      line('M-17 19.44A25.9 25.9 0 0 0 17 19.44', '#a2bdc6', 0.9) +
      line('M-7.5-15A17.5 17.5 0 0 1 8-14.9M-9.1 5A10.2 10.2 0 0 0 9 5', '#d8e1e4', 0.52) +
      face('M2.8 10.5L4.4 15L8 13.7L6.4 9.1Z', brass, 0.28) +
      line('M4 10.5L5.3 14.2', shine, 0.5),
  )
}

function steamSwitch() {
  const holder =
    face('M-22 13H22V32L18 54H15V85H-15V54H-18L-22 32Z', resin) +
    sides(
      face('M-18 15H-12V42H-9V56H-14L-18 34Z', well) +
        face('M-14 23V46H-12V23Z', graphite, 0.33) +
        line(
          'M-20 21V31L-16 50H-11M-14 28V45M-18 33H-12M-17 39H-12M-20 47H-11M-12 51V56',
          edge,
          0.51,
        ) +
        face('M-27 62H-19L-18 58H-14V89H-19Q-22 89-24 85L-30 72V69H-27Z', resin) +
        ring(-21, 80, 2.2, '#384852', edge, 0.3) +
        face('M-23 55H-18V62H-23Z', well) +
        face('M-26 55H-22V61H-26Z', nickel, 0.4) +
        line('M-27 63H-20V69M-28 72L-22 85Q-21 87-18 87H-16', '#7a8994', 0.52),
    ) +
    face('M-6 22H6V44H-6Z', well) +
    ring(0, 37, 4.4, '#17212a', edge) +
    ring(0, 37, 2.6, nickel) +
    ring(0, 37, 1.5, well) +
    face('M-19 46H19V49H-19ZM-22 57H22V60H-22Z', resin) +
    line('M-18 46H17M-21 57H21M-7 49V57M7 49V57M0 49V57', edge, 0.6) +
    face('M-15 60H15V89H-15Z', well) +
    ring(0, 73, 13.8, graphite) +
    ring(0, 73, 12.6, '#8a643c') +
    ring(0, 72.5, 12.18, brass) +
    face(
      'M-5.7 76C-11 68-6 62 0 62C6 62 11 68 5.7 76L3.5 76L2.5 68Q0 63-2.5 68L-3.5 76Z',
      well,
      0.42,
    ) +
    line('M-4.9 77H-3L-2 69C-1.5 65 1.5 65 2 69L3 77H5M-8.5 80A12 12 0 0 0 5.5 83', shine, 0.33) +
    sides(face('M-17 69H-10V73H-17Z', graphite) + line('M-16 69H-10V72', edge, 0.48)) +
    line('M-15 62V88H15V62M-13 60H13', '#819098', 0.49)
  return part(8, holder)
}

const lever = part(
  9,
  face('M-13 84H13L10 91V104Q10 107 7 107H-7Q-10 107-10 104V91Z', resin) +
    face('M-7 92H7V104H-7Z', well) +
    face('M-4 91H4V102H-4Z', graphite, 0.42) +
    line('M-8 103V92H8V103M-6 106H6M-4 97H4M-4 99H4', '#97a7af', 0.5),
)
const mechanism = bracket() + socketCarrier() + steamSwitch() + socket()
const plate =
  lever + heaterPlate() + heater() + bracket() + wiring + socketCarrier() + steamSwitch() + socket()

export const undersideSheet = staticSheet((tall) => {
  const x = tall ? 150 : 124,
    y = tall ? 92 : 106,
    k = tall ? 0.84 : 0.98
  const bx = tall ? 150 : 376,
    by = tall ? 282 : 78,
    bk = tall ? 1.35 : 1.48
  const left = tall ? 10 : 8,
    right = tall ? 290 : 241,
    l = tall ? 10 : 260,
    r = tall ? 290 : 492
  // Sub-features have no independent item number in the parts list.
  const feature = (id: number, point: Point, tx: number, ty: number, text: string, right = false) =>
    `<g class="part-tag" data-part="${id}">${callout(point, tx, ty, text, right ? 'end' : 'start', false, { clearance: 11 })}</g>`
  return (
    materials +
    at(x, y, k, plate) +
    annotation(6, [x - 57 * k, y - 59 * k], left, 13, '导热底板') +
    annotation(7, [x + 56 * k, y - 36 * k], right, 13, '环形发热管', true) +
    annotation(8, [x - 21 * k, y + 70 * k], left, tall ? 171 : 197, '蒸汽温控器') +
    annotation(9, [x + 3 * k, y + 101 * k], right, tall ? 178 : 206, '开关拨杆', true) +
    at(bx, by, bk, mechanism) +
    annotation(11, [bx - 17 * bk, by - 12 * bk], l, tall ? 228 : 13, '上耦合器') +
    feature(11, [bx + 40 * bk, by], r, tall ? 239 : 27, '接线片', true) +
    feature(11, [bx - 29.2 * bk, by + 28 * bk], l, tall ? 363 : 178, '固定螺钉') +
    feature(8, [bx + 8 * bk, by + 76 * bk], r, tall ? 394 : 193, '双金属片', true) +
    label(x, tall ? 199 : 228, '壶底仰视 · 手柄朝下') +
    label(bx, tall ? 420 : 228, '耦合器与蒸汽温控器 · 放大')
  )
})
