import { driveCut } from './section'
import { callout, label, makeProduct } from './product'
import {
  circleAt,
  ease,
  ink,
  line,
  orange,
  paper,
  path,
  perspective,
  rad,
  repeat,
  sea,
  silver,
  turnHead,
  xy,
  type Point,
  type Project,
} from './projection'

// Integrals of the ramps give a continuous angle at startup, gear change and coast-down.
function travel(p: number, a: number, b: number) {
  const dt = Math.max(0, p - a)
  return dt < b - a ? (0.5 * dt * dt) / (b - a) : dt - (b - a) / 2
}
function driveTravel(p: number) {
  return travel(p, 2, 14) + 0.65 * travel(p, 63, 70) - 1.65 * travel(p, 78, 98)
}

// In plan, the fan head pivots at O. Its output gear is a fixed distance from O.
// The eccentric pin traces a circle relative to the case. The other end of the
// connecting rod stays on the bracket at F. Solve |pin - F| = constant on one branch.
const arm = 53,
  radius = 13,
  bracket = 32
const start = Math.acos(-radius / (2 * Math.hypot(arm, bracket))) - Math.atan2(bracket, arm)
function linkage(p: number) {
  const phase = start + Math.max(0, driveTravel(p) - driveTravel(38)) * 0.182
  const u = arm + radius * Math.cos(phase),
    v = radius * Math.sin(phase)
  const distance = Math.hypot(u, v)
  const yaw =
    Math.asin((distance * distance - arm * arm) / (2 * bracket * distance)) - Math.atan2(v, u)
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const pin: Point = [u * c - v * s, u * s + v * c]
  return { yaw: yaw / rad, phase: phase / rad, pin }
}

function crankTop(p: number, x: number, y: number, s: number, tall: boolean) {
  const { yaw, phase, pin } = linkage(p)
  const teeth = Array.from({ length: 88 }, (_, i): Point => {
    const angle = (i * Math.PI) / 44
    const r = i % 4 < 2 ? 19 : 17
    return [r * Math.cos(angle), r * Math.sin(angle)]
  })
  // The tooth count illustrates the output gear. the angular rates use separate teaching scales.
  const gear =
    path(line(teeth, true), '#e0ebef', ink, 0.86) +
    circleAt([0, 0], 14.7, paper, sea) +
    repeat(4, (i) =>
      circleAt(
        [Math.sin((i * Math.PI) / 2) * 9, Math.cos((i * Math.PI) / 2) * 9],
        2.7,
        silver,
        sea,
        0.55,
      ),
    ) +
    circleAt([0, 0], 4.5, silver) +
    circleAt([0, 0], 1.8, ink)
  const rod = line([[0, bracket], pin])
  const svg = `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-28 -26A38 38 0 0 0 -28 26" stroke="#75929d" stroke-width=".7" stroke-dasharray="3 2"/>
  <path d="M-7 0V33Q0 41 7 33V0Z" stroke="${ink}" fill="${silver}" stroke-width="1"/>
  <g transform="rotate(${yaw})">
    <path d="M-24 -11H24L35 -20Q53 -31 69 -19Q86 0 69 19Q53 31 35 20L24 11H-24Z" fill="#e4edf2" stroke="${ink}"/>
    <path d="M-27 -26Q-34 0 -27 26M-23 -26Q-30 0 -23 26" fill="none" stroke="${sea}" stroke-width="2"/>
    ${circleAt([0, 0], 8, paper)}${circleAt([0, 0], 4, sea)}
    <path d="M-4 0H4M0 -4V4" stroke="white" stroke-width=".75"/>
    <g transform="translate(${arm} 0) rotate(${phase})">${gear}</g>
  </g>
  ${path(rod, 'none', ink, 8, 'id="fan-link"')}${path(rod, 'none', '#eab280', 6.3)}
  ${circleAt([0, bracket], 5, paper)}${circleAt([0, bracket], 2, ink)}
  ${circleAt(pin, 5.2, paper)}${circleAt(pin, 3.6, orange)}
  </g>`
  const width = tall ? 100 : 75
  return (
    svg +
    callout([x, y], x - width, y - 17, '摇头支点', 'start') +
    callout([x, y + bracket * s], x - width, y + 32, '固定端', 'start') +
    callout(
      [x + pin[0] * s, y + pin[1] * s],
      x + (tall ? 154 : 130),
      y - 26,
      '偏心销',
      'end',
      p >= 34 && p < 63,
    ) +
    callout(
      [x + (pin[0] * s) / 2, y + ((pin[1] + bracket) * s) / 2],
      x + (tall ? 154 : 130),
      y + 32,
      '连杆',
      'end',
    )
  )
}

function air(view: Project, p: number, front: boolean) {
  const wind = ease(p, 8, 23) * (1 - ease(p, 80, 98))
  if (!wind) return ''
  return (
    `<g opacity="${wind}">` +
    repeat(7, (i) => {
      const h = Math.sign(i - 3) * (39 + Math.abs(i - 3) * 26)
      if (!h) return ''
      const a = front ? view(0, h, -69) : view(0, h * 1.24, 263)
      const b = front ? view(0, h * 1.16, -219) : view(0, h, 63)
      const ctrl = view(0, h * 0.9, front ? -158 : 125)
      const d = `M${xy(a)}Q${xy(ctrl)} ${xy(b)}`
      const dx = b[0] - ctrl[0],
        dy = b[1] - ctrl[1],
        norm = Math.hypot(dx, dy)
      const arrow = line([
        [b[0] - (10 * dx + 6 * dy) / norm, b[1] - (10 * dy - 6 * dx) / norm],
        b,
        [b[0] - (10 * dx - 6 * dy) / norm, b[1] - (10 * dy + 6 * dx) / norm],
      ])
      return (
        path(d, 'none', '#72adb6', 1, 'opacity=".55"') +
        path(
          d,
          'none',
          '#168492',
          2.2,
          `stroke-dasharray="16 39" stroke-dashoffset="${-driveTravel(p) * 12 + i * 4}"`,
        ) +
        path(arrow, 'none', '#168492', 1.65)
      )
    }) +
    '</g>'
  )
}

function motorView(p: number, angle: number, tall: boolean) {
  const x = tall ? 101 : 342,
    y = tall ? 272 : 63,
    k = tall ? 0.9 : 0.88
  const copper = ease(p, 0, 5) * (1 - ease(p, 78, 80))
  const cx = x + 99 * k
  const color = orange
  const current = path('M69 -31H129M69 31H129', 'none', color, 10, `opacity="${0.29 * copper}"`)
  const key = path(
    'M-19 0H132',
    'none',
    color,
    2.5,
    `opacity="${ease(p, 1, 9) * (1 - ease(p, 89, 98))}"`,
  )
  // Show a rotation cue on each side of the rotor, leaving the shaft clear.
  const mark = Math.sin(angle * rad) * 5
  const indicator = path(`M87 ${11 + mark}h25M87 ${-11 - mark}h25`, 'none', '#25889a', 1.6)
  return (
    `<g transform="translate(${x} ${y}) scale(${k})">${driveCut}${current}${key}${indicator}</g>` +
    callout([x + 12 * k, y - 10 * k], x - 62, y - 45, '横销', 'start', p >= 8 && p < 20) +
    callout([cx, y - 31 * k], x + 147, y - 48, '定子绕组', 'end', p < 8) +
    callout([cx, y + 12 * k], x + 147, y + 54, '转子', 'end') +
    callout([x + 22 * k, y], x - 62, y + 52, '转轴', 'start')
  )
}
export function mountOperation(svg: SVGSVGElement) {
  const view = perspective(45, 57, 2130, 382)
  return (p: number, tall: boolean) => {
    const speed =
      Math.min(1, Math.max(0, (p - 2) / 12)) +
      0.65 * Math.min(1, Math.max(0, (p - 63) / 7)) -
      1.65 * Math.min(1, Math.max(0, (p - 78) / 20))
    const { yaw } = linkage(p)
    const angle = 16 * driveTravel(p)
    const run = {
      yaw,
      angle,
      speed,
      setting: p < 2 || p >= 78 ? 0 : p < 63 ? 1 : 3,
      engaged: ease(p, 34, 38),
    }
    const head = turnHead(view, yaw)
    const fan = makeProduct(view, 100, run)
    const x = tall ? 149 : 141,
      y = tall ? 73 : 86,
      k = tall ? 0.354 : 0.398
    const dx = tall ? 122 : 346,
      dy = tall ? 390 : 183
    const marker = (point: Point, title: string, top: boolean) => {
      const target: Point = [x + point[0] * k, y + point[1] * k]
      return callout(
        target,
        x + (top ? 110 : -103),
        y + (top ? -53 : 87),
        title,
        top ? 'end' : 'start',
        true,
      )
    }
    const key = p < 8 || (p >= 63 && p < 72) || (p >= 78 && p < 85)
    const note = key
      ? marker(view((run.setting - 1.5) * 24, 248, 20), run.setting + ' 键', false)
      : p >= 34 && p <= 38
        ? marker(head(0, -74 + run.engaged * 8, 167), '摇头钮', true)
        : ''
    svg.innerHTML =
      `<g transform="translate(${x} ${y}) scale(${k})" stroke-linecap="round" stroke-linejoin="round">
   ${air(head, p, false)}${fan.svg}${air(head, p, true)}
   </g>` +
      note +
      label(
        x,
        tall ? 205 : 233,
        run.setting
          ? run.setting + ' 挡 · ' + (p < 38 ? '定向送风' : '左右摇头')
          : p < 2
            ? '三叶台扇 · 停机'
            : p < 98
              ? '断电 · 惯性滑行'
              : '叶轮停稳',
      ) +
      motorView(p, angle, tall) +
      crankTop(p, dx, dy, tall ? 0.83 : 0.93, tall) +
      label(dx + 25, tall ? 337 : 133, '摇头机构 · 俯视示意')
  }
}
