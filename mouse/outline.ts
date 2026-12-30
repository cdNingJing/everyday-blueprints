// Coordinates shared with the plan in cover.svg. The wheel faces the -y end.
// The inclination approximates the lid seen in side photographs.
type Point = [number, number]
const ink = '#1b3644'
const num = (v: number) => Math.round(v * 100) / 100
const xy = ([x, y]: Point) => num(x) + ' ' + num(y)
export const slope = 0.095
export const lidHeight = 19
export const heightScale = 0.792
export function mousePoint(x: number, y: number, h: number): Point {
  return [-0.72 * x + 0.694 * y, -0.61 * (0.694 * x + 0.72 * y) - heightScale * h]
}

export function mouseLayer(h: number, shape: string, tilted = false) {
  const [a, b] = mousePoint(1, 0, 0)
  const [c, d] = mousePoint(0, 1, tilted ? slope : 0)
  const [, dy] = mousePoint(0, 0, h)
  return `<g transform="matrix(${a} ${b} ${c} ${d} 0 ${dy})">${shape}</g>`
}

function pen(d: string, fill = 'none', width = 0.6, stroke = ink) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
}
function part(id: number, body: string) {
  return `<g data-part="${id}">${body}</g>`
}

const front = 'M0 -52C16 -52 29 -41 29 -23V0'
const back = 'V23C29 41 16 52 0 52S-29 41 -29 23V0'
const outline = front + back + 'V-23C-29 -41 -16 -52 0 -52Z'
const inset = (k: number, body: string) => `<g transform="scale(${k})">${body}</g>`

// No joint across the grip. The two cantilevers are regions of one skin.
// Their individual hit areas stop exactly at the end of the central slit.
export function lidPlan() {
  const arm = (sign: number) =>
    part(
      sign < 0 ? 22 : 23,
      `<g transform="scale(${sign} 1)">` +
        pen(front + 'H0V-16H2Q6.4 -16 6.4 -20V-32Q6.4 -36 2 -36H0Z', '#fbfcfb', 0, 'none') +
        pen(front + 'M0 0V-16H2Q6.4 -16 6.4 -20V-32Q6.4 -36 2 -36H0V-52', 'none', 0.65) +
        pen('M1.5 -50.7C16.5 -50.3 27.65 -40 27.65 -23V0', 'none', 0.31, '#78909a') +
        '</g>',
    )
  return (
    part(
      24,
      pen('M29 0' + back, '#fbfcfb', 0.65) +
        pen(
          'M27.65 0V23C27.65 40 15.5 50.65 0 50.65S-27.65 40 -27.65 23V0',
          'none',
          0.31,
          '#78909a',
        ),
    ) +
    arm(1) +
    arm(-1)
  )
}

export function lid() {
  const aperture = 'M-2-36Q-6.3-36-6.3-32V-20Q-6.3-16-2-16H2Q6.3-16 6.3-20V-32Q6.3-36 2-36Z'
  const skin = outline + aperture
  return (
    part(
      24,
      mouseLayer(17.5, pen(skin, '#c1ced1'), true) +
        mouseLayer(18.1, pen(skin, '#e1e9ea', 0.35), true),
    ) + mouseLayer(lidHeight, lidPlan(), true)
  )
}

// Near edge of the case, from the front tangent to the rear tangent.
// Each level uses the same plan, progressively inset towards the feet.
function rim(k: number, z: number, tilt: number, reverse = false) {
  const p = (x: number, y: number) => xy(mousePoint(k * x, k * y, z + tilt * k * y))
  const a = p(20.5, -43.8),
    b = p(-20.5, 43.8)
  return reverse
    ? 'L' +
        b +
        'C' +
        p(-25.7, 38.8) +
        ' ' +
        p(-29, 31.8) +
        ' ' +
        p(-29, 23) +
        'L' +
        p(-29, -23) +
        'C' +
        p(-29, -41) +
        ' ' +
        p(-16, -52) +
        ' ' +
        p(0, -52) +
        'C' +
        p(8, -52) +
        ' ' +
        p(15.3, -49.2) +
        ' ' +
        a +
        'Z'
    : 'M' +
        a +
        'C' +
        p(15.3, -49.2) +
        ' ' +
        p(8, -52) +
        ' ' +
        p(0, -52) +
        'C' +
        p(-16, -52) +
        ' ' +
        p(-29, -41) +
        ' ' +
        p(-29, -23) +
        'L' +
        p(-29, 23) +
        'C' +
        p(-29, 31.8) +
        ' ' +
        p(-25.7, 38.8) +
        ' ' +
        b
}

export function mouseBase() {
  return part(
    1,
    mouseLayer(1, inset(0.86, pen(outline, '#3b525b'))) +
      pen(rim(0.94, 2.2, 0) + rim(0.86, 1, 0, true), '#7e949a') +
      pen(rim(0.993, 5.5, 0) + rim(0.94, 2.2, 0, true), '#b8cbd0') +
      pen(rim(1, 16.2, slope) + rim(0.993, 5.5, 0, true), '#e2ebec') +
      pen(rim(0.99, 5, 0), 'none', 0.28, '#6f8a95') +
      pen(rim(1, 14.9, slope), 'none', 0.29, '#8198a1') +
      mouseLayer(16.2, pen(outline, '#354f57'), true),
  )
}

// Intersect the wheel circle with the inclined upper surface. Only the arc
// above that plane can occlude the near edge of the slot as the lid descends.
export function rubberWheel(lift = 0) {
  const rise = lidHeight - 26 * slope + lift - 11.75
  const radius = 10.5 * Math.hypot(1, slope)
  if (rise >= radius) return ''
  const half = Math.acos(rise / radius)
  const start = -Math.atan(slope) - half
  const end = start + 2 * half
  const p = (x: number, a: number) =>
    xy(mousePoint(x, -26 + 10.5 * Math.sin(a), 11.75 + 10.5 * Math.cos(a)))
  const arc = (x: number, a: number, b: number) =>
    Array.from({ length: 16 }, (_, i) => 'L' + p(x, a + ((b - a) * (i + 1)) / 16)).join('')
  const tread =
    'M' +
    p(-5.35, start) +
    'L' +
    p(5.35, start) +
    arc(5.35, start, end) +
    'L' +
    p(-5.35, end) +
    arc(-5.35, end, start) +
    'Z'
  const flank = 'M' + p(-5.35, start) + arc(-5.35, start, end) + 'Z'
  return part(
    15,
    pen(tread, '#e4e8e5', 0.54) +
      pen(flank, '#adbec3', 0.48) +
      pen('M' + p(-4.45, start) + arc(-4.45, start, end), 'none', 0.33, '#79939b') +
      pen('M' + p(4.6, start) + arc(4.6, start, end), 'none', 0.45, '#fff'),
  )
}

export function mouseShell() {
  return mouseBase() + lid() + rubberWheel()
}
