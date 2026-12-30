import { callout, label, part, path, type Point } from '../src/drawing-ink'
import { lidPlan, mousePoint, mouseShell } from './outline'

const rubber = '#344d56'
const porcelain = '#fafcfb'
const wall = '#e3ebec'
function stroke(d: string, fill = 'none', width = 0.64) {
  return path(d, fill, '#1b3644', width)
}
function profile() {
  return (
    part(2, stroke('M-44 -2H-34V0H-44Z', rubber)) +
    part(3, stroke('M34 -2H44V0H34Z', rubber)) +
    part(
      1,
      stroke('M-52 -11Q-52 -1 -42 -1H40Q52 -1 52 -21L51 -22L-51 -12Z', wall) +
        stroke('M-49 -4Q-46 -2.5 -42 -2.5H40Q50 -2.5 51 -15', 'none', 0.32) +
        stroke('M-52 -11.2L52 -21.1L51 -23L-51 -13Z', rubber),
    ) +
    part(
      15,
      stroke('M-35.5 -16.2A10.5 10.5 0 0 1 -17.1 -17.3Z', '#cbd6d8') +
        stroke('M-34 -16.6A9.4 9.4 0 0 1 -18 -17.7', 'none', 0.3),
    ) +
    part(
      24,
      stroke(
        'M-52 -12.6Q-52 -14 -50 -14.48L49 -23.9Q51 -24 52 -22.85L51 -22L-51 -12.2Z',
        porcelain,
      ) + stroke('M-48 -13.8L48 -23', 'none', 0.25),
    )
  )
}

function buttonEnd() {
  const key = (id: number, side: number) =>
    part(
      id,
      `<g transform="scale(${side} 1)">` +
        stroke('M0 -14.1Q18 -14.1 29 -16.85L29 -19H6V-15.6H0Z', porcelain) +
        stroke('M1 -15Q19 -15 28 -17.4', 'none', 0.32) +
        '</g>',
    )
  return (
    part(2, stroke('M-19 -2H19V0H-19Z', rubber)) +
    part(
      1,
      stroke('M-29 -17V-8Q-29 -1 -22 -1H22Q29 -1 29 -8V-17Z', wall) +
        stroke('M-28.6 -6Q-27 -2.5 -22 -2.5H22Q27 -2.5 28.6 -6', 'none', 0.34) +
        stroke('M-29 -16Q0 -10.2 29 -16V-18Q0 -12.2 -29 -18Z', rubber),
    ) +
    part(24, stroke('M-29 -19Q-23 -24 0 -24T29 -19Z', porcelain)) +
    part(
      15,
      stroke(
        'M-5.45 -15.4V-20.9Q-5.45 -22.25 -4 -22.25H4Q5.45 -22.25 5.45 -20.9V-15.4Z',
        '#d2dedf',
      ) + stroke('M-4.3 -16V-21.4M4.3 -16V-21.4', 'none', 0.28),
    ) +
    key(23, -1) +
    key(22, 1)
  )
}
function plan() {
  return (
    '<g transform="rotate(-90)">' +
    stroke('M-6.3 -36H6.3V-16H-6.3Z', rubber) +
    lidPlan() +
    part(
      15,
      '<rect x="-5.4" y="-35" width="10.8" height="18" rx="2.45" fill="#dce4e4" stroke="#1b3644" stroke-width=".46"/>' +
        stroke('M-4.3 -33.6V-18.4M4.3 -33.6V-18.4', 'none', 0.29),
    ) +
    '</g>'
  )
}

// First angle: put the button end to the right of the long profile. A 45°
// transfer line carries widths from the plan into the end elevation.
function orthographic(tall: boolean) {
  const k = tall ? 1.53 : 1.35
  const x = tall ? 94 : 315,
    baseline = tall ? 266 : 78
  const end = tall ? 238 : 447
  const top = tall ? 350 : 159
  const l = x - 52 * k,
    r = x + 52 * k,
    h = baseline - 25 * k
  const guide =
    [-29, 29].map((d) => `M${end + d * k} ${baseline + 3}V${top + d * k}H${r + 3}`).join('') +
    [l, r].map((dx) => `M${dx} ${baseline + 3}V${top - 29 * k - 3}`).join('') +
    [baseline, h].map((y) => `M${r + 2} ${y}H${end - 29 * k - 3}`).join('')
  const view = (name: string, dx: number, dy: number, art: string) =>
    `<g data-view="${name}" transform="translate(${dx} ${dy}) scale(${k})">${art}</g>`
  const span = k * 29 + 6
  return (
    '<g pointer-events="none">' +
    path(guide, 'none', '#b4c5cb', 0.41) +
    path(`M${end - span} ${top - span}L${end + span} ${top + span}`, 'none', '#93aab3', 0.54) +
    '</g>' +
    view('front', x, baseline, profile()) +
    view('left', end, baseline, buttonEnd()) +
    view('top', x, top, plan()) +
    label(x, h - 12, '主视图 · 看长侧面') +
    label(end, h - 12, '左视图 · 看按键端') +
    label(x, top + 29 * k + 18, '俯视图 · 从上方看')
  )
}

function axonometric(tall: boolean) {
  const x = tall ? 150 : 116,
    y = tall ? 107 : 135
  const k = tall ? 2 : 2.18
  const mark = (partId: number, at: Point, tx: number, ty: number, name: string, right = false) =>
    `<g class="part-tag" data-part="${partId}">${callout([x + k * at[0], y + k * at[1]], tx, ty, partId + ' ' + name, right ? 'end' : 'start', false, { clearance: 12 })}</g>`
  const end = tall ? 286 : 221
  return (
    `<g id="mouse-axon" transform="translate(${x} ${y}) scale(${k})">${mouseShell()}</g>` +
    mark(23, mousePoint(17, -29, 16), 13, tall ? 60 : 74, '右键区') +
    mark(15, mousePoint(0, -26, 22), tall ? 92 : 54, tall ? 22 : 26, '滚轮') +
    mark(22, mousePoint(-15, -34, 16), 13, tall ? 152 : 204, '左键区') +
    mark(24, mousePoint(2, 23, 21), end, tall ? 23 : 28, '磁吸上盖', true) +
    mark(1, mousePoint(-29, 9, 8), end, tall ? 152 : 204, '底壳', true) +
    label(x, tall ? 180 : 230, '整机轴测图')
  )
}
export function mountExterior(svg: SVGSVGElement) {
  let previous: boolean | undefined
  return (_: number, tall: boolean) => {
    if (previous === tall) return
    previous = tall
    svg.innerHTML = axonometric(tall) + orthographic(tall)
  }
}
