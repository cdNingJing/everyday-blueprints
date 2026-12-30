import {
  at,
  barrel,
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
  xy,
  type Project,
} from './projection'

// Sections through a swept, pitched blade. The two edges sit at different axial depths.
// Cubics follow the mould lip and the shallow stiffening ribs near the hub.
function blade(view: Project, angle: number) {
  const s = Math.sin(angle),
    c = Math.cos(angle)
  const point = (x: number, r: number, z: number) => xy(view(c * x + s * r, s * x - c * r, z))
  const p = point
  const outline = `M${p(-18, 19, -10)}
 C${p(-45, 46, -16)} ${p(-35, 106, -17)} ${p(2, 139, -15)}
 Q${p(13, 150, -14)} ${p(36, 145, -11)}
 C${p(67, 138, -7)} ${p(112, 111, 6)} ${p(118, 78, 10)}
 Q${p(120, 62, 14)} ${p(97, 59, 15)}
 C${p(69, 55, 16)} ${p(42, 51, 16)} ${p(23, 16, 9)}Z`
  const lip = `M${p(-18, 20, -10)}C${p(-45, 46, -16)} ${p(-35, 106, -17)} ${p(2, 139, -15)}
 Q${p(13, 150, -14)} ${p(36, 145, -11)}
 Q${p(13, 144, -12)} ${p(4, 134, -15)}
 C${p(-19, 110, -15)} ${p(-38, 59, -16)} ${p(-13, 22, -10)}Z`
  const curl = `M${p(12, 25, 2)}Q${p(39, 69, 7)} ${p(96, 65, 12)}
 Q${p(116, 64, 12)} ${p(118, 78, 10)}Q${p(120, 62, 14)} ${p(97, 59, 15)}
 C${p(69, 55, 16)} ${p(42, 51, 16)} ${p(23, 16, 9)}Z`
  return (
    path(outline, '#a7d8e5', '#28536d', 1.25, 'class="blade-surface"') +
    path(curl, '#6fb4ce', '#397d98', 0.65) +
    path(lip, '#d6f0f2', '#4f93ab', 0.64) +
    path(
      `M${p(-9, 27, -9)}Q${p(-26, 75, -11)} ${p(8, 118, -9)}M${p(5, 30, -2)}Q${p(18, 60, 1)} ${p(58, 75, 5)}`,
      'none',
      '#629fb6',
      0.72,
    ) +
    path(`M${p(-16, 24, -11)}Q${p(-25, 71, -14)} ${p(-10, 99, -14)}`, 'none', paper, 1.2)
  )
}
export function rotor(view: Project, degrees: number) {
  const a = rad * (degrees - 20)
  const ribs = repeat(6, (i) =>
    line([at(view, a + (i * Math.PI) / 3, 10, -23), at(view, a + (i * Math.PI) / 3, 27, -23)]),
  )
  return part(
    3,
    repeat(3, (i) => blade(view, a + (i * Math.PI * 2) / 3)) +
      barrel(view, -22, 16, 32, '#8bc4d7', '#73b4ce') +
      path(ring(view, 29, -22), '#d8ebf0', sea, 1.3) +
      path(ribs, 'none', sea, 1) +
      path(ring(view, 16, -23), '#b2d5e1') +
      path(ring(view, 10, -24), paper) +
      path(ring(view, 5.5, -24), '#587289') +
      repeat(3, (i) =>
        path(
          line([
            at(view, a + (i * 2 * Math.PI) / 3, 25, -23),
            at(view, a + (i * 2 * Math.PI) / 3, 28, -23),
          ]),
          'none',
          ink,
          1.6,
        ),
      ),
  )
}
export function nut(view: Project, spinner: boolean, angle: number) {
  const r = spinner ? 21 : 28,
    z = spinner ? -38 : 29
  const knurls = repeat(spinner ? 18 : 24, (i) => {
    const a = rad * angle + (i * Math.PI * 2) / (spinner ? 18 : 24)
    return line([at(view, a, r - 4, z), at(view, a, r - 0.3, z)])
  })
  return part(
    spinner ? 2 : 4,
    barrel(view, z, spinner ? -22 : 46, r, spinner ? '#e4eff2' : paper, steel) +
      path(knurls, 'none', '#475f71', 1.25) +
      path(ring(view, r - 5, z), spinner ? sea : silver) +
      (spinner
        ? barrel(view, -43, -38, 11, '#397f9c', sea) +
          path(
            line([at(view, rad * angle, 3, -44), at(view, rad * angle, 9, -44)]),
            'none',
            paper,
            2,
          )
        : path(ring(view, 18, z), paper) +
          path(ring(view, 15.5, z), '#90a6b2') +
          path(ring(view, 13, z), paper)),
  )
}

function clip(view: Project, a: number, lift: number) {
  const p = (delta: number, r: number, z: number) => at(view, a + delta, r + lift, z)
  return (
    path(
      line(
        [
          p(-0.038, 166, -6),
          p(0.038, 166, -6),
          p(0.038, 172, -6),
          p(0.038, 172, 6),
          p(-0.038, 172, 6),
          p(-0.038, 172, -6),
        ],
        true,
      ),
      silver,
    ) +
    path(
      line([p(-0.036, 172, -6), p(0.036, 172, -6)]) + line([p(-0.023, 169, -6), p(0.023, 169, -6)]),
      'none',
      sea,
      0.78,
    )
  )
}

export function grille(view: Project, front: boolean, open = 0) {
  const sign = front ? -1 : 1
  const ribs = front ? 104 : 64
  const inner = front ? 52 : 53
  const depth = front ? -56 : 51
  const wires = repeat(ribs, (i) => {
    const a = (i * Math.PI * 2) / ribs
    const pt = (r: number, z: number) => xy(at(view, a, r, z))
    return `M${pt(inner, depth)}C${pt(117, depth)} ${pt(151, sign * 43)} ${pt(168, sign * 2)}`
  })
  const hoops = (
    front
      ? [
          [106, -53],
          [151, -29],
        ]
      : [
          [96, 50],
          [142, 36],
        ]
  )
    .map(([r, z]) => ring(view, r, z))
    .join('')
  const rim =
    path(ring(view, 168, sign * 2), 'none', sea, 4.15) +
    path(ring(view, 168, sign * 2), 'none', '#58a8c7', 1.95)
  const mesh =
    path(wires, 'none', front ? '#233e54' : '#75909f', front ? 0.94 : 0.91) +
    path(hoops, 'none', front ? '#28465a' : '#6b8799', 1.36)
  if (!front) {
    const mount =
      path(ring(view, 55, 51), silver) +
      path(ring(view, 51, 51), paper) +
      path(ring(view, 37, 50), silver) +
      path(ring(view, 22, 50), paper) +
      repeat(3, (i) =>
        path(
          line([at(view, (i * Math.PI * 2) / 3, 41, 50), at(view, (i * Math.PI * 2) / 3, 47, 50)]),
          'none',
          ink,
          5,
        ),
      )
    const h = (x: number, y: number, z: number) => xy(view(x, y, z))
    const handle = `M${h(-48, -113, 40)}L${h(-47, -122, 59)}Q${h(-46, -137, 64)} ${h(-30, -137, 64)}L${h(30, -137, 64)}Q${h(46, -137, 64)} ${h(47, -122, 59)}L${h(48, -113, 40)}`
    return part(
      5,
      path(handle, 'none', ink, 7) + path(handle, 'none', steel, 4.5) + mesh + rim + mount,
    )
  }
  const badge =
    barrel(view, -59, -54, 54, paper, silver) +
    path(ring(view, 50, -59), paper, steel, 0.82) +
    path(ring(view, 22, -59), sea, sea, 0.6) +
    path(
      repeat(3, (i) => {
        const y = (i - 1) * 6,
          w = i === 1 ? 16 : 12
        return `M${xy(view(-w, y, -60))}C${xy(view(-1, y + 7, -60))} ${xy(view(1, y - 7, -60))} ${xy(view(w, y, -60))}`
      }),
      'none',
      paper,
      1.8,
    )
  const clips =
    repeat(6, (i) => clip(view, (30 + i * 60) * rad, 4 * open)) +
    path(line([view(-12, -169, -5), view(12, -169, -5)]), 'none', sea, 5) +
    path(line([view(-10, 169, -6), view(10, 169, -6)]), 'none', ink, 6) +
    path(line([view(-8, 169, -6), view(8, 169, -6)]), 'none', silver, 3.6)
  return (
    part(1, mesh + rim) + part(17, `<g opacity="${1 - 0.28 * open}">${clips}</g>`) + part(1, badge)
  )
}

export function shaft(view: Project, angle: number) {
  const thread = repeat(10, (i) => ring(view, 5, -36 + i * 1.42))
  const ends = rad * angle
  const pin = line([at(view, ends, 12, 12), at(view, ends + Math.PI, 12, 12)])
  return part(
    6,
    barrel(view, -37, 56, 5, steel, '#b5c9d1') +
      path(thread, 'none', '#45627a', 0.7) +
      path(pin, 'none', ink, 4.1) +
      path(pin, 'none', orange, 2.7),
  )
}
