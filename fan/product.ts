import { callout } from '../src/drawing-ink'
export { callout, label } from '../src/drawing-ink'
import { controls, foot, hinge, motorCase, neck } from './chassis'
import { grille, nut, rotor, shaft } from './rotor'
import { ease, fmt, line, path, perspective, shift, turnHead, type Project } from './projection'

export const parts = [
  '前网罩',
  '风叶锁母',
  '三叶叶轮',
  '网罩锁母',
  '后网罩',
  '转轴与横销',
  '电机外壳',
  '支柱',
  '底座',
  '定子与绕组',
  '转子',
  '前后轴承',
  '摇头减速箱',
  '摇头钮',
  '俯仰铰链',
  '调速按键',
  '网罩锁扣',
]
export type Rotation = {
  angle: number
  yaw: number
  speed: number
  setting: number
  engaged: number
}
const stopped: Rotation = { angle: 0, yaw: 0, speed: 0, setting: 0, engaged: 0 }

export function mounting(p: number) {
  return {
    front: 760 * (1 - ease(p, 78, 95)),
    spinner: 540 * (1 - ease(p, 64, 75)),
    rotor: 430 * (1 - ease(p, 49, 64)),
    lock: 340 * (1 - ease(p, 36, 46)),
    rear: 241 * (1 - ease(p, 21, 36)),
    foot: 42 * (1 - ease(p, 0, 11)),
    head: 35 * (1 - ease(p, 11, 21)),
  }
}

export function makeProduct(view: Project, p = 100, run = stopped) {
  const gaps = mounting(p)
  const base: Project = (x, y, z) => view(x, y + gaps.foot, z)
  const head = turnHead(view, run.yaw, gaps.head)
  const axis =
    p < 95
      ? path(
          line([head(0, 0, -gaps.front - 78), head(0, 0, 50)]),
          'none',
          '#6d869a',
          1.05,
          'stroke-dasharray="18 5 2 5"',
        )
      : ''
  const front = shift(head, gaps.front)
  const rear = shift(head, gaps.rear)
  const lock = shift(head, gaps.lock)
  const wheel = shift(head, gaps.rotor)
  const spinner = shift(head, gaps.spinner)
  const stand = foot(base) + controls(base, run.setting) + neck(view) + hinge(view)
  const body = motorCase(head, run.engaged)
  const fixed = grille(rear, false) + nut(lock, false, 360 * ease(p, 46, 49))
  const blades = rotor(wheel, run.angle)
  const cap = nut(spinner, true, run.angle - 360 * ease(p, 75, 78))
  const guard = grille(front, true, 1 - ease(p, 95, 98))
  const pin = shaft(head, run.angle)
  return {
    svg: `<g id="fan-product" stroke-linecap="round" stroke-linejoin="round" data-angle="${fmt(run.angle)}" data-speed="${fmt(run.speed)}" data-yaw="${fmt(run.yaw)}" data-clearance="${fmt(gaps.front)}">
  ${stand}${body}${axis}${fixed}${pin + blades}${cap}${guard}</g>`,
    front,
    spinner,
    wheel,
    lock,
    rear,
    head,
    base,
  }
}
export function drawAssembly(p: number, tall: boolean) {
  const closing = ease(p, 71, 99)
  const azimuth = 58 - 24 * closing
  const origin = -275 + 312 * closing
  const view = perspective(azimuth, origin, 3100 - 1200 * closing, 470)
  const { svg, front, spinner, wheel, lock, rear, head, base } = makeProduct(view, p)
  const scale = tall ? 0.247 + 0.109 * closing : 0.38 + 0.065 * closing
  const x = tall ? 151 : 249,
    y = tall ? 78 : 91 - 4 * closing
  const map = ([u, v]: [number, number]): [number, number] => [x + u * scale, y + v * scale]
  const labels: [number, number, number, [number, number], number, number][] = [
    [1, 39, 191, front(-26, 119, -46), 78, 98],
    [2, 94, 20, spinner(0, -13, -35), 64, 78],
    [3, 146, 202, wheel(86, 63, 0), 49, 64],
    [4, 192, 17, lock(0, -26, 32), 36, 49],
    [5, 261, 178, rear(0, 141, 36), 21, 36],
    [6, 318, 30, head(0, -8, 12), 11, 21],
    [7, 455, 28, head(34, -35, 126), 11, 21],
    [8, 470, 149, view(14, 154, 92), 0, 11],
    [9, 367, 222, base(26, 260, -33), 0, 11],
  ]
  let leaders = ''
  for (const [id, u, v, target, begin, end] of labels) {
    const current = p >= begin && p < end
    const alpha =
      (1 - ease(p, end - 3, end)) * (current ? 1 : 1 - ease(p, 4, 12)) * (1 - ease(p, 81, 93))
    if (alpha < 0.02) continue
    const initial = tall ? u * 0.585 + 4 : u
    const cx =
      id === 5 && current
        ? tall
          ? 164
          : 276
        : initial + (map(target)[0] - initial) * ease(p, 21, 36) * 0.74
    const cy =
      id === 3 && current
        ? tall
          ? 16
          : 13
        : id === 5 && current
          ? tall
            ? 144
            : 167
          : tall
            ? v * 0.78
            : v
    leaders += `<g opacity="${alpha}">${callout(id === 3 && current ? map(wheel(-5, -115, -5)) : map(target), cx, cy, id + (tall ? '' : '  ' + parts[id - 1]), 'middle', current)}</g>`
  }
  return `<g transform="translate(${x} ${y}) scale(${scale})">${svg}</g>` + leaders
}
