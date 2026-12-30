import {
  at,
  barrel,
  circleAt,
  ink,
  line,
  orange,
  paper,
  part,
  path,
  rad,
  repeat,
  ring,
  sea,
  silver,
  steel,
  type Project,
} from './projection'

export function motorCase(view: Project, engaged: number) {
  const pin = (a: number) => circleAt(at(view, a, 44, 51), 3.1, steel)
  const vents = repeat(15, (i) => {
    const angle = (23 + i * 9.5) * rad
    const v = (r: number, z: number) => at(view, angle, r, z)
    return line([v(55, 125), v(55, 142)]) + line([v(55, 148), v(55, 166)])
  })
  const rear =
    barrel(view, 183, 201, 42, silver, steel) +
    barrel(view, 171, 196, 49, paper, silver) +
    barrel(view, 93, 187, 54, paper, '#dee9ee') +
    path(vents, 'none', ink, 3) +
    path(vents, 'none', '#557585', 1.35)
  const casing =
    barrel(view, 68, 94, 55, silver, steel) +
    barrel(view, 53, 88, 55, paper, silver) +
    path(ring(view, 51, 53), silver) +
    path(ring(view, 37, 53), paper) +
    repeat(3, (i) => pin((i * 2 * Math.PI) / 3)) +
    path(
      repeat(12, (i) =>
        line([
          at(view, ((i + 0.5) * Math.PI) / 6, 41, 52),
          at(view, ((i + 0.5) * Math.PI) / 6, 47, 52),
        ]),
      ),
      'none',
      '#485f70',
      2.5,
    ) +
    barrel(view, 33, 53, 20, silver, steel) +
    path(
      repeat(7, (i) => ring(view, 20, 35 + i * 1.85)),
      'none',
      '#567281',
      0.65,
    ) +
    path(ring(view, 14, 33), steel) +
    path(ring(view, 9, 33), paper)
  const cover = part(7, rear + casing)
  const drop = engaged * 8
  const rod = (x: number, y: number, z: number) => view(x, y + drop, z)
  const button =
    path(line([rod(0, -75, 167), rod(0, -51, 167)]), 'none', ink, 9) +
    path(line([rod(0, -75, 167), rod(0, -52, 167)]), 'none', steel, 6) +
    horizontalDisk(rod, -77, 167, 11, 11, 8, sea, '#214f65')
  return cover + part(14, button)
}

// Horizontal rings form the base and stem, including their visible front edges.
function rim(
  view: Project,
  y: number,
  z: number,
  rx: number,
  rz: number,
  frontOnly = false,
  n = 56,
) {
  const points = []
  for (let i = 0; i <= n; i++) {
    const a = (frontOnly ? -0.5 : 0) * Math.PI + ((frontOnly ? 1 : 2) * Math.PI * i) / n
    points.push(view(rx * Math.sin(a), y, z - rz * Math.cos(a)))
  }
  return points
}
function horizontalDisk(
  view: Project,
  y: number,
  z: number,
  rx: number,
  rz: number,
  h: number,
  top: string,
  side: string,
) {
  const lower = rim(view, y + h, z, rx, rz)
  const upper = rim(view, y, z, rx, rz)
  const width = (v: typeof lower) => v.reduce((best, pt, i) => (pt[0] < v[best][0] ? i : best), 0)
  const left = width(lower),
    right = lower.reduce((best, p, i) => (p[0] > lower[best][0] ? i : best), 0)
  const flank = [
    ...lower.slice(left),
    ...lower.slice(0, right + 1),
    ...upper.slice(0, right + 1).reverse(),
    ...upper.slice(left).reverse(),
  ]
  return path(line(flank, true), side) + path(line(upper, true), top)
}

function shell(
  view: Project,
  top: number,
  rz: number,
  rx: number,
  centre: number,
  bottom: number,
  footZ: number,
  footX: number,
  footCentre: number,
  fill: string,
) {
  const a = rim(view, top, centre, rx, rz),
    b = rim(view, bottom, footCentre, footX, footZ)
  const extreme = (coords: typeof a, s: number) =>
    coords.reduce((best, p, i) => (p[0] * s > coords[best][0] * s ? i : best), 0)
  const end = (coords: typeof a) => [
    ...coords.slice(extreme(coords, -1)),
    ...coords.slice(0, extreme(coords, 1) + 1),
  ]
  const inner = end(a),
    outer = end(b)
  return path(line([...inner.reverse(), ...outer], true), fill) + path(line(a, true), paper)
}
function baseRim(view: Project, y: number, w: number, d: number, r: number) {
  return Array.from({ length: 40 }, (_, i) => {
    const corner = Math.floor(i / 10)
    const a = (corner * 90 + (i % 10) * 10) * rad
    return view(
      (corner <= 1 ? 1 : -1) * (w - r) + r * Math.sin(a),
      y,
      68 + (corner === 0 || corner === 3 ? -1 : 1) * (d - r) - r * Math.cos(a),
    )
  })
}
export function foot(view: Project) {
  const pads = repeat(4, (i) => circleAt(view(i % 2 ? 73 : -73, 290, i < 2 ? -33 : 169), 5, ink))
  const base = baseRim(view, 281, 90, 129, 23)
  const bottom = baseRim(view, 290, 88, 128, 23)
  const top = baseRim(view, 254, 80, 113, 19)
  const visible = (points: typeof base) => {
    const min = points.reduce((n, p, i) => (p[0] < points[n][0] ? i : n), 0)
    const max = points.reduce((n, p, i) => (p[0] > points[n][0] ? i : n), 0)
    return [...points.slice(min), ...points.slice(0, max + 1)]
  }
  const side = path(line([...visible(bottom), ...visible(base).reverse()], true), sea)
  const skirt = path(line([...visible(base), ...visible(top).reverse()], true), '#5b98b4')
  const edge = path(line(baseRim(view, 279, 90, 128, 23), true), 'none', '#9bc2d4', 1)
  return part(
    9,
    pads +
      side +
      path(line(base, true), sea) +
      edge +
      skirt +
      path(line(top, true), '#80b6cb') +
      path(line(baseRim(view, 253, 72, 105, 17), true), '#75abc3', '#dff2f7', 1) +
      horizontalDisk(view, 248, 88, 48, 50, 6, paper, silver),
  )
}
export function controls(view: Project, setting: number) {
  const keyBase = path(
    line([view(-54, 254, -7), view(-42, 249, 93), view(42, 249, 93), view(54, 254, -7)], true),
    paper,
  )
  const keys = repeat(4, (i) => {
    const k = setting === i
    const button: Project = (x, y, z) => view(x + (i - 1.5) * 24, y, z)
    const top = k ? 249 : 241
    const letter = ['0123450', '123', '012543', '01234'][i]
    const pts = [
      [-2.6, -4],
      [2.6, -4],
      [2.6, 0],
      [2.6, 4],
      [-2.6, 4],
      [-2.6, 0],
    ]
    const digit = line(
      [...letter].map((index) => {
        const [x, y] = pts[Number(index)]
        return button(x, top + 5 + y * 0.72, 9)
      }),
    )
    const middle = i === 3 ? line([button(-2, top + 5, 9), button(2.6, top + 5, 9)]) : ''
    return (
      horizontalDisk(button, top, 20, 10.8, 11, 255 - top, k ? sea : paper, k ? sea : silver) +
      (!k ? path(digit + middle, 'none', ink, 1) : '')
    )
  })
  return part(16, keyBase + keys)
}
export function neck(view: Project) {
  const seat =
    horizontalDisk(view, 235, 88, 41, 41, 13, silver, steel) +
    shell(view, 211, 25, 26, 89, 235, 39, 40, 88, silver) +
    horizontalDisk(view, 207, 89, 27, 26, 7, paper, sea)
  const upright =
    shell(view, 75, 24, 23, 107, 207, 26, 26, 89, silver) +
    path(line([view(12, 84, 86), view(12, 204, 66)]), 'none', paper, 1.8) +
    path(line([view(17, 90, 90), view(17, 201, 70)]), 'none', '#94aebd', 0.8)
  return part(8, seat + upright)
}

export function hinge(view: Project) {
  const body =
    horizontalDisk(view, 66, 107, 29, 29, 21, paper, silver) +
    horizontalDisk(view, 52, 107, 25, 26, 17, steel, steel)
  const right: Project = (x, y, z) => view(31 - z, 72 + y, 107 + x)
  const disc =
    path(ring(right, 18, 1), paper) +
    path(ring(right, 14, 0), steel) +
    path(ring(right, 11, 0), sea) +
    path(line([right(-5, 5, -1), right(5, -5, -1)]), 'none', paper, 2)
  return part(15, body + disc + circleAt(view(29, 57, 96), 1.35, orange))
}
