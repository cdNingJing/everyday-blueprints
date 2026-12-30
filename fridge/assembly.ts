import { cabinet, back, rearOrder } from './hardware'
import { part, label, type Point } from '../src/drawing-ink'
import { at, annotation, staticSheet, smooth } from '../src/plate-views'
import type { Scene } from '../src/plate'

type Target = [number, string, Point, number, boolean]
const inside: Target[] = [
  [2, '箱门', [-90, -44], -87, false],
  [3, '门封', [-100, -2], -45, false],
  [4, '门架', [-74, 10], 70, false],
  [5, '蒸发器', [16, -35], -92, true],
  [13, '温控器', [56, -15], -44, true],
  [1, '箱体', [87, 12], 9, true],
  [6, '搁架', [24, 18], 63, true],
  [7, '抽屉', [23, 51], 98, true],
]
const system: Target[] = [
  [5, '蒸发器', [-9, -56], -76, false],
  [9, '冷凝器', [19, -19], -39, true],
  [12, '回气管', [-41, 4], 18, false],
  [8, '压缩机', [1, 54], 71, false],
  [10, '过滤器', [27, 45], 68, true],
  [11, '毛细管', [40, -51], -74, true],
]
function layout(tall: boolean, front: boolean) {
  return {
    x: tall ? 150 : front ? 125 : 376,
    y: tall ? (front ? 99 : 314) : 108,
    k: tall ? (front ? 0.82 : 1.03) : front ? 0.77 : 1.18,
  }
}
function title(tall: boolean, front: boolean) {
  return label(
    tall ? 150 : front ? 125 : 376,
    tall ? (front ? 201 : 421) : 228,
    front ? '打开箱门 · 看箱内' : '背面透视 · 看管路',
  )
}
function tags(tall: boolean, front: boolean) {
  const { x, y, k } = layout(tall, front)
  const margin = tall ? 141 : 119
  return (front ? inside : system)
    .map(([id, name, [u, v], level, right]) =>
      annotation(
        id,
        [x + u * k, y + v * k],
        x + (right ? margin : -margin),
        y + level * (tall ? 0.95 : 1),
        name,
        right,
      ),
    )
    .join('')
}
const rear = rearOrder.map((id) => part(id, back[id])).join('')
export const partsSheet = staticSheet((tall) =>
  [true, false]
    .map((front) => {
      const { x, y, k } = layout(tall, front)
      return at(x, y, k, front ? cabinet : rear) + tags(tall, front) + title(tall, front)
    })
    .join(''),
)

// Both views use the same IDs. Prepending the displacement keeps
// local axes (including the reflected door liner) intact.
const moves: Record<number, [number, number, number, number]> = {
  2: [40, 0, 72, 85],
  3: [48, 13, 81, 91],
  4: [56, 22, 90, 100],
  5: [-69, -44, 8, 23],
  6: [-42, 26, 50, 64],
  7: [-45, 37, 61, 73],
  8: [0, 31, 4, 15],
  9: [90, -6, 16, 32],
  10: [72, 19, 31, 40],
  11: [-95, 6, 37, 49],
  12: [-76, 11, 39, 49],
  13: [-23, -29, 42, 55],
}
export const mountAssembly: Scene['mount'] = (svg) => {
  svg.innerHTML = `<g id="cabinet">${cabinet}</g><g id="circuit">${rear}</g><g id="legends"/>`
  const front = svg.querySelector('#cabinet')!,
    rearView = svg.querySelector('#circuit')!
  const legend = svg.querySelector('#legends')!
  const pieces = Array.from(svg.querySelectorAll<SVGGElement>('[data-part]'))
    .filter((el) => el.dataset.part !== '1')
    .map((el) => {
      const id = Number(el.dataset.part)
      const base = el.getAttribute('transform') || ''
      return { id, el, base, inside: front.contains(el) }
    })
  let last: boolean | undefined
  return (p, tall) => {
    if (last !== tall) {
      last = tall
      legend.innerHTML = title(tall, true) + title(tall, false)
    }
    const rearFit = smooth(p, 35, 53),
      caseFit = smooth(p, 56, 97)
    for (const face of [true, false]) {
      const { x, y, k } = layout(tall, face)
      const fit = face ? caseFit : rearFit
      const scale = (face ? 0.62 : 0.79) * (1 - fit) + k * fit
      const dx = face ? 12 * (1 - fit) : 0
      const dy = face ? 0 : -3 * (1 - fit)
      const group = face ? front : rearView
      group.setAttribute('transform', `translate(${x + dx} ${y + dy}) scale(${scale})`)
    }
    for (const { id, el, base, inside } of pieces) {
      let [u, v, start, end] = moves[id]
      if (id === 5 && !inside) {
        u = 77
        v = -14
      }
      const t = 1 - smooth(p, start, end)
      el.setAttribute('transform', `translate(${u * t} ${v * t}) ${base}`)
    }
  }
}
