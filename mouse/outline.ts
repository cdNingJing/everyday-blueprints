// SVG section lines for a low-profile, split-key mouse. The longitudinal
// coordinate runs from the buttons (-52) towards the palm (+52).
type Point = [number, number]
type Station = [number, number, number]

const ink = '#1b3644'
const graphite = '#334b59'
const pale = '#dde8eb'
const shell = '#fafcfb'
const num = (v: number) => Math.round(v * 100) / 100
const xy = ([x, y]: Point) => num(x) + ' ' + num(y)
export function mousePoint(x: number, y: number, h: number): Point {
  return [-0.72 * x + 0.694 * y, -0.61 * (0.694 * x + 0.72 * y) - 0.792 * h]
}
const point = (s: Station) => xy(mousePoint(...s))
const M = (s: Station) => 'M' + point(s)
const L = (s: Station) => 'L' + point(s)
const C = (a: Station, b: Station, c: Station) => 'C' + [a, b, c].map(point).join(' ')
function pen(d: string, fill = 'none', width = 0.6, stroke = ink) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
}
function part(id: number, paths: string) {
  return `<g data-part="${id}">${paths}</g>`
}

// Cubic station lines follow the same footprint as the top view. A point on
// either edge is shared by the rim, the button and the palm rest.
const outline: Station[] = [
  [0, -52, 11.8],
  [24, -52, 11.8],
  [29, -41, 13],
  [29, -12, 18.7],
  [29, 3, 21.8],
  [33, 25, 23],
  [23.6, 40, 17],
  [18.7, 49, 13.4],
  [9, 52, 11.6],
  [0, 52, 11.6],
]
function edge(side: number, start: number, end: number, height?: number, inset = 1) {
  const stations = outline.slice(Math.min(start, end), Math.max(start, end) + 1)
  if (start > end) stations.reverse()
  const points = stations.map(([x, y, h]): Station => [x * side * inset, y * inset, height ?? h])
  let d = ''
  for (let i = 1; i < points.length; i += 3) d += C(points[i], points[i + 1], points[i + 2])
  return d
}
function loop(z?: number, k = 1) {
  return M([0, -52 * k, z ?? 11.8]) + edge(1, 0, 9, z, k) + edge(-1, 9, 0, z, k) + 'Z'
}
// The two tangent stations delimit the near wall in this parallel projection.
function nearRim(z?: number) {
  const h = (v: number) => z ?? v
  return (
    M([21.47, -45.41, h(12.72)]) +
    C([17.06, -49.99, h(12)], [10.27, -52, h(11.8)], [0, -52, h(11.8)]) +
    edge(-1, 0, 6, z) +
    C([-22.65, 41.74, h(16.3)], [-21.53, 43.25, h(15.68)], [-20.26, 44.56, h(15.12)])
  )
}
function returnRim(z: number) {
  return (
    L([-20.26, 44.56, z]) +
    C([-21.53, 43.25, z], [-22.65, 41.74, z], [-23.6, 40, z]) +
    edge(-1, 6, 0, z) +
    C([10.27, -52, z], [17.06, -49.99, z], [21.47, -45.41, z]) +
    'Z'
  )
}

export function mouseBase() {
  return part(
    1,
    pen(loop(0.7, 0.98), graphite) +
      pen(nearRim(7) + returnRim(1.8), '#bacbd1') +
      pen(loop(7), '#e7eff0') +
      pen(nearRim(3.2), 'none', 0.29, '#526e7b') +
      pen(loop(7, 0.934), '#c1d4d8', 0.38),
  )
}
export function mouseSkirt(open = false) {
  return part(
    1,
    pen(nearRim() + returnRim(7), pale) +
      pen(loop(), open ? 'none' : graphite, 0.56) +
      pen(nearRim(8.5), 'none', 0.32, '#718894'),
  )
}

export function palmPanel() {
  const d =
    M([-29, -12, 18.7]) +
    edge(-1, 3, 9) +
    edge(1, 9, 3) +
    C([16, -12, 22.4], [-16, -12, 22.4], [-29, -12, 18.7]) +
    'Z'
  const rim =
    M([-27.8, -11, 19.4]) +
    C([-28.2, 3, 22.5], [-31.5, 25, 23], [-22.6, 39.6, 17]) +
    C([-17.5, 47.9, 13.9], [-9, 50.8, 12.6], [0, 50.8, 12.6]) +
    C([9, 50.8, 12.6], [17.5, 47.9, 13.9], [22.6, 39.6, 17])
  const lamp =
    M([-1, -1, 23.4]) +
    C([-1, -2.5, 23.3], [1, -2.5, 23.3], [1, -1, 23.4]) +
    L([1, 1.7, 23.7]) +
    C([1, 3.2, 23.8], [-1, 3.2, 23.8], [-1, 1.7, 23.7]) +
    'Z'
  return part(24, pen(d, shell) + pen(rim, 'none', 0.29, '#7694a0') + pen(lamp, '#83beb1', 0.41))
}

export function keyPanel(side: number) {
  const x = (v: number) => v * side
  const d =
    M([0, -52, 11.8]) +
    edge(side, 0, 3) +
    C([x(21), -12, 20.6], [x(11), -12, 21.45], [0, -12, 21.45]) +
    L([0, -18, 20.75]) +
    L([x(2), -18, 20.75]) +
    C([x(4.4), -18, 20.7], [x(5), -20, 20.3], [x(5), -22, 19.75]) +
    L([x(5), -37, 16.1]) +
    C([x(5), -40, 15.4], [x(3.4), -41, 15], [x(2), -41, 15]) +
    L([0, -41, 15]) +
    'Z'
  const rim =
    M([x(2), -50.4, 12.4]) + C([x(22), -50.4, 12.4], [x(27.6), -39, 13.8], [x(27.6), -14, 18.9])
  return part(
    side < 0 ? 22 : 23,
    pen(d, side < 0 ? shell : '#f1f6f7') + pen(rim, 'none', 0.29, '#7f98a1'),
  )
}

export function rubberWheel() {
  const section = (x: number, angle: number): Station => [
    x,
    -29.5 + 9.5 * Math.sin(angle),
    14.65 + 9.5 * Math.cos(angle),
  ]
  const arc = (x: number, start: number, end: number) =>
    Array.from({ length: 19 }, (_, i) =>
      L(section(x, start + ((end - start) * (i + 1)) / 19)),
    ).join('')
  const tread =
    M(section(-3.35, -1.5)) +
    L(section(3.35, -1.5)) +
    arc(3.35, -1.5, 0.87) +
    L(section(-3.35, 0.87)) +
    arc(-3.35, 0.87, -1.5) +
    'Z'
  const flank = M(section(-3.35, -1.5)) + arc(-3.35, -1.5, 0.87) + 'Z'
  const ribs = Array.from({ length: 16 }, (_, i) => {
    const a = i * 0.145 - 1.42
    return M(section(-2.9, a)) + L(section(2.9, a))
  }).join('')
  return part(
    15,
    pen(tread, graphite, 0.52) + pen(flank, '#627c86', 0.44) + pen(ribs, 'none', 0.31, '#b5cbcc'),
  )
}

export function mouseShell() {
  return mouseBase() + mouseSkirt() + palmPanel() + keyPanel(1) + keyPanel(-1) + rubberWheel()
}
