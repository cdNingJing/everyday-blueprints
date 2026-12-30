import { part, label, type Point } from '../src/drawing-ink'
import { at, annotation, staticSheet, smooth } from '../src/plate-views'
import { section, stack } from './art'
import type { Scene } from '../src/plate'

type Fit = { name: string; shift: Point; tip: Point; end: number; right?: boolean; level: number }
const fits: Record<number, Fit> = {
  1: { name: '壶身', shift: [0, 0], tip: [-55, 24], end: 0, level: 28 },
  2: { name: '壶盖', shift: [0, -37], tip: [-9, -71], end: 35, level: -113 },
  3: { name: '滤网', shift: [-41, -9], tip: [-52, -43], end: 14, level: -76 },
  4: { name: '手柄', shift: [28, 0], tip: [88, -39], end: 25, level: -85, right: true },
  5: { name: '导汽管', shift: [-21, -19], tip: [46, -12], end: 46, level: -114, right: true },
  6: { name: '导热底板', shift: [0, -97], tip: [-35, 41], end: 57, level: -66 },
  7: { name: '环形发热管', shift: [0, -85], tip: [29, 50], end: 63, level: -54, right: true },
  8: { name: '蒸汽温控器', shift: [-29, -67], tip: [42, 55], end: 72, level: -16 },
  9: { name: '拨杆', shift: [2, -64], tip: [68, 55], end: 78, level: -21, right: true },
  10: { name: '底盖', shift: [0, -13], tip: [-38, 68], end: 92, level: 48 },
  11: { name: '上耦合器', shift: [0, -38], tip: [-10, 58], end: 85, level: 18, right: true },
  12: { name: '供电座', shift: [0, 9], tip: [31, 79], end: 100, level: 88, right: true },
}

function layout(tall: boolean, id: number) {
  const body = id <= 5
  const x = tall ? (body ? 137 : 148) : body ? 114 : 367
  const y = tall ? (body ? 116 : 309) : body ? 131 : 101
  const k = tall ? (body ? 0.84 : 0.98) : body ? 0.94 : 1.12
  const {
    shift: [u, v],
  } = fits[id]
  return { x: x + u * k, y: y + v * k, k, baseY: y }
}

function leaders(tall: boolean) {
  return (
    stack
      .map((id) => {
        const fit = fits[id],
          { x, y, k, baseY } = layout(tall, id)
        const start = tall ? 9 : id <= 5 ? 8 : 262
        const end = tall ? 291 : id <= 5 ? 246 : 491
        return annotation(
          id,
          [x + k * fit.tip[0], y + k * fit.tip[1]],
          fit.right ? end : start,
          baseY + k * fit.level,
          fit.name,
          fit.right,
        )
      })
      .join('') +
    label(tall ? 150 : 125, tall ? 200 : 221, '壶身与蒸汽通道') +
    label(tall ? 150 : 375, tall ? 422 : 221, '壶底与供电座')
  )
}

export const partsSheet = staticSheet(
  (tall) =>
    stack
      .map((id) => {
        const { x, y, k } = layout(tall, id)
        return at(x, y, k, part(id, section[id]))
      })
      .join('') + leaders(tall),
)

export const mountAssembly: Scene['mount'] = (svg) => {
  svg.innerHTML =
    stack.map((id) => `<g id="fit-${id}">${section[id]}</g>`).join('') + '<g id="guides"/>'
  const pieces = stack.map((id) => ({ id, node: svg.querySelector('#fit-' + id)! }))
  const guide = svg.querySelector('#guides')!
  let last: boolean | undefined
  return (p, tall) => {
    if (last !== tall) {
      guide.innerHTML = leaders(tall)
      last = tall
    }
    guide.setAttribute('opacity', String(1 - smooth(p, 0, 5)))
    const shift = tall ? smooth(p, 32, 68) : smooth(p, 58, 94)
    const zoom = smooth(p, 78, 100)
    const finalX = tall ? 141 : 238
    const finalY = tall ? 210 : 112
    for (const { id, node } of pieces) {
      const { x, y, k } = layout(tall, id)
      const { end } = fits[id]
      const fit = id === 1 ? 1 : smooth(p, Math.max(4, end - (end < 50 ? 10 : 8)), end)
      // The vessel stays to one side until there is room for the heater stack.
      const center = layout(tall, 1)
      const cx = center.x + (finalX - center.x) * shift
      const cy = center.y + (finalY - center.y) * shift
      const target = center.k + zoom * (1.28 - center.k)
      const xx = x + (cx - x) * fit,
        yy = y + (cy - y) * fit
      node.setAttribute('transform', `translate(${xx} ${yy}) scale(${k + (target - k) * fit})`)
      node.setAttribute('opacity', String(1 - 0.16 * smooth(p, 0, 5) * (1 - fit)))
    }
  }
}
