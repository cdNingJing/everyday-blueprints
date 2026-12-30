import { callout, label, part, path, type Point } from '../src/drawing-ink'
import { mousePoint, mouseShell } from './outline'

const rubber = '#344d56'
const porcelain = '#fafcfb'
const wall = '#dde8eb'
function stroke(d: string, fill = 'none', width = 0.64) {
  return path(d, fill, '#1b3644', width)
}
function profile() {
  const tire = Array.from({ length: 14 }, (_, i) => {
    const a = (i - 7) * 0.145
    return `M${-29.5 + 9.3 * Math.sin(a)} ${-14.65 - 9.3 * Math.cos(a)}l${-Math.sin(a)} ${Math.cos(a)}`
  }).join('')
  return (
    part(2, stroke('M-45 -2H-36V0H-45Z', rubber)) +
    part(3, stroke('M35 -2H44V0H35Z', rubber)) +
    part(
      1,
      stroke(
        'M-52 -8Q-52 -2 -46 -1H46Q52 -2 52 -8V-11.6C48 -22 25 -25 11 -25S-38 -20 -52 -11.8Z',
        wall,
      ) + stroke('M-52 -7H52M-51 -4H51', 'none', 0.32),
    ) +
    part(
      15,
      stroke('M-38.9 -15.7A9.5 9.5 0 0 1 -21.1 -19.25L-30 -18Z', rubber) +
        path(tire, 'none', '#d4eaeb', 0.46),
    ) +
    part(
      22,
      stroke(
        'M-52 -11.8C-49 -16 -30 -19 -12 -21.45V-18.7C-41 -13 -47 -11.8 -52 -11.8Z',
        porcelain,
      ) + stroke('M-48 -13C-42 -16 -22 -19 -13 -20.4', 'none', 0.3),
    ) +
    part(
      24,
      stroke('M-12 -21.45C15 -28 49 -24 52 -11.6C44 -14 29 -25 -12 -18.7Z', porcelain) +
        stroke('M-10 -20.9C13 -26.1 43 -23.9 50 -13', 'none', 0.29),
    )
  )
}

function buttonEnd() {
  const ribs = Array.from({ length: 7 }, (_, i) => `M-3 ${-16 - i * 1.25}h6`).join('')
  const key = (id: number, side: number) =>
    part(
      id,
      `<g transform="scale(${side} 1)">` +
        stroke('M0 -11.8Q20 -11.8 29 -18.7Q27 -21.5 5 -21.5V-15H0Z', porcelain) +
        stroke('M1 -13C14 -13 23 -16 28 -18.9', 'none', 0.32) +
        '</g>',
    )
  return (
    part(2, stroke('M-20 -2H20V0H-20Z', rubber)) +
    part(
      1,
      stroke('M-29 -18.7V-7Q-29 -1 -23 -1H23Q29 -1 29 -7V-18.7Z', wall) +
        stroke('M-29 -7H29M-28 -4H28', 'none', 0.32),
    ) +
    part(24, stroke('M-29 -18.7Q-27 -25 0 -25T29 -18.7Z', wall)) +
    part(
      15,
      stroke('M-3.35 -14V-22Q-3.35 -24 0 -24T3.35 -22V-14Z', rubber) +
        path(ribs, 'none', '#c6dcde', 0.4),
    ) +
    key(23, -1) +
    key(22, 1)
  )
}

function plan() {
  const key = (id: number, side: number) =>
    part(
      id,
      `<g transform="scale(1 ${side})">` +
        stroke('M-52 0C-52 24 -41 29 -12 29V0H-18V2Q-18 5 -22 5H-37Q-41 5 -41 2V0Z', porcelain) +
        stroke('M-50.4 2C-50.4 21 -39 27.6 -14 27.6', 'none', 0.29) +
        '</g>',
    )
  return (
    stroke('M-52 0C-52 24 -41 29 -12 29V-29C-41 -29 -52 -24 -52 0Z', rubber) +
    key(22, 1) +
    key(23, -1) +
    part(
      15,
      '<rect x="-39" y="-3.35" width="19" height="6.7" rx="1.4" fill="#344d56" stroke="#1b3644" stroke-width=".6"/><path d="M-38 0H-21" stroke="#b9d3d6" stroke-width="5" stroke-linecap="butt" stroke-dasharray=".36 1.1"/>',
    ) +
    part(
      24,
      stroke(
        'M-12 -29C3 -29 25 -33 40 -23.6C49 -18.7 52 -9 52 0S49 18.7 40 23.6C25 33 3 29 -12 29Z',
        porcelain,
      ) +
        stroke(
          'M-10 -27.6C3 -27.6 25 -31.5 39.6 -22.6C48 -17.5 50.6 -9 50.6 0S48 17.5 39.6 22.6C25 31.5 3 27.6 -10 27.6',
          'none',
          0.29,
        ) +
        '<rect x="-2" y="-1" width="4.6" height="2" rx="1" fill="#83beb1" stroke="#1b3644" stroke-width=".42"/>',
    )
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
    mark(23, mousePoint(17, -29, 16), 13, tall ? 60 : 74, '右键板') +
    mark(15, mousePoint(0, -29.5, 24), tall ? 92 : 54, tall ? 22 : 26, '滚轮') +
    mark(22, mousePoint(-15, -34, 16), 13, tall ? 152 : 204, '左键板') +
    mark(24, mousePoint(2, 23, 24), end, tall ? 23 : 28, '掌托盖', true) +
    mark(1, mousePoint(-29, 9, 6), end, tall ? 152 : 204, '底盘', true) +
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
