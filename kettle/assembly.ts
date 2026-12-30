import { part, label, type Point } from '../src/drawing-ink'
import { at, annotation, staticSheet, smooth } from '../src/plate-views'
import { solid, finishes } from './solid'
import type { Scene } from '../src/plate'

type Fit = {
  name: string
  shift: Point
  tip: Point
  from: number
  end: number
  right?: boolean
  level: number
}
// The lid, filter and tube use the vessel as their datum. The lower group uses
// the plate centre until the two groups meet. Distances are illustrative.
const fits: Record<number, Fit> = {
  1: { name: '壶身', shift: [0, 0], tip: [-32, 13], from: 0, end: 0, level: 46 },
  2: { name: '壶盖', shift: [0, -41], tip: [-19, -68], from: 33, end: 42, level: -114 },
  3: { name: '滤网', shift: [-45, 4], tip: [-50, -39], from: 4, end: 13, level: -71 },
  4: { name: '手柄', shift: [51, 0], tip: [92, -33], from: 23, end: 33, level: -84, right: true },
  5: {
    name: '导汽管',
    shift: [34, -12],
    tip: [41, -23],
    from: 13,
    end: 23,
    level: -116,
    right: true,
  },
  6: { name: '导热底板', shift: [0, -13], tip: [-40, 36], from: 43, end: 51, level: 16 },
  7: {
    name: '环形发热管',
    shift: [0, 22],
    tip: [27, 55],
    from: 45,
    end: 55,
    level: 58,
    right: true,
  },
  8: {
    name: '蒸汽温控器',
    shift: [9, 47],
    tip: [41, 48],
    from: 56,
    end: 64,
    level: 91,
    right: true,
  },
  9: { name: '拨杆', shift: [36, 55], tip: [69, 48], from: 62, end: 70, level: 134, right: true },
  10: { name: '底盖', shift: [0, 96], tip: [-44, 54], from: 81, end: 91, level: 143 },
  11: { name: '上耦合器', shift: [-19, 42], tip: [-5, 55], from: 55, end: 64, level: 89 },
  12: {
    name: '供电座',
    shift: [0, 136],
    tip: [40, 78],
    from: 92,
    end: 100,
    level: 214,
    right: true,
  },
}
const stack = [12, 9, 10, 11, 8, 7, 6, 4, 1, 3, 5, 2]
function layout(tall: boolean, id: number) {
  const body = id <= 5
  const x = tall ? (body ? 132 : 147) : body ? 108 : 367
  const y = tall ? (body ? 116 : 214) : body ? 131 : 1
  const k = tall ? (body ? 0.86 : 0.84) : body ? 0.94 : 0.915
  const [u, v] = fits[id].shift
  return { x: x + u * k, y: y + v * k, k, baseY: y, baseX: x }
}
function leaders(tall: boolean) {
  const lower = layout(tall, 6)
  return (
    '<g fill="none" stroke="#273a48">' +
    stack
      .map((id) => {
        const fit = fits[id],
          { x, y, k, baseY } = layout(tall, id)
        const start = tall ? 9 : id <= 5 ? 8 : 265
        const end = tall ? 291 : id <= 5 ? 249 : 492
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
    label(tall ? 150 : 125, tall ? 203 : 227, '壶身与蒸汽通道') +
    label(lower.baseX, tall ? 422 : 227, '加热组件与供电座')
  )
}
function axes(tall: boolean) {
  const a = layout(tall, 6),
    b = layout(tall, 1)
  return (
    '<g stroke="#8a9ba7" stroke-dasharray="6 2 1 2" stroke-width=".36">' +
    at(a.baseX, a.baseY, a.k, '<path d="M0 5V196M-39 36V69M39 36V70M41 64V96"/>') +
    at(b.baseX, b.baseY, b.k, '<path d="M0 -97V-56M47 -56H98M51 32H103M-90 -36L-50 -45"/>') +
    '</g>'
  )
}
export const partsSheet = staticSheet(
  (tall) =>
    axes(tall) +
    stack
      .map((id) => {
        const { x, y, k } = layout(tall, id)
        return at(x, y, k, part(id, solid[id]))
      })
      .join('') +
    '</g>' +
    leaders(tall),
)
// A temporary window exposes the inside of the right wall. Both the window
// and the inlet fade back under the skin when the lid seats.
const windowSection = `<g id="tube-window" stroke-width=".43">
 <path d="M28-45Q42-47 49-54L54 48Q43 55 30 58Z" fill="url(#kt-in)"/>
 <path d="M28-45L30 58L32 57L30-46ZM49-54L54 48L51 50L47-52Z" fill="url(#kt-cap)"/>
 <path d="M30 54L52 46L54 48Q43 55 30 58Z" fill="url(#kt-skin)"/>
 <path d="M28-44L30 57M48-51L53 48" stroke="#e8eef0"/>
</g>`
export const mountAssembly: Scene['mount'] = (svg) => {
  svg.innerHTML =
    finishes +
    '<g id="axes"/><g fill="none" stroke="#273a48">' +
    stack
      .map((id) => `<g id="fit-${id}">${solid[id]}${id === 1 ? windowSection : ''}</g>`)
      .join('') +
    '</g><g id="guides"/>'
  const pieces = stack.map((id) => ({ id, node: svg.querySelector('#fit-' + id)! }))
  const windowCut = svg.querySelector('#tube-window')!
  const guide = svg.querySelector('#guides')!,
    axis = svg.querySelector('#axes')!
  let last: boolean | undefined
  return (p, tall) => {
    if (last !== tall) {
      guide.innerHTML = leaders(tall)
      axis.innerHTML = axes(tall)
      last = tall
    }
    guide.setAttribute('opacity', String(1 - smooth(p, 0, 4)))
    axis.setAttribute('opacity', String(1 - smooth(p, 3, 10)))
    windowCut.setAttribute('opacity', String(smooth(p, 13, 19) * (1 - smooth(p, 33, 41))))
    const align = smooth(p, 65, 77)
    const close = smooth(p, 76, 83)
    const zoom = smooth(p, 92, 100)
    const finalX = tall ? 132 : 241,
      finalY = tall ? 185 : 106
    const alignedScale = tall ? 1.18 : 0.78
    const finalScale = tall ? 1.52 : 1.22
    for (const { id, node } of pieces) {
      const { baseX, baseY, k } = layout(tall, id)
      const {
        shift: [u, v],
        from,
        end,
      } = fits[id]
      const fit = id === 1 ? 1 : smooth(p, from, end)
      // Each shell has its own rest level so that its approach never pushes
      // the loose base out of the viewBox, even at the intermediate stops.
      const top = id <= 5
      const loose = id === 10 || id === 12
      const prepare = top ? smooth(p, 45, 63) : smooth(p, 55, 68)
      const [vesselY, plateY, shroudY, baseSeatY] = tall ? [117, 194, 250, 299] : [66, 97, 128, 157]
      const level = top ? vesselY : id === 10 ? shroudY : id === 12 ? baseSeatY : plateY
      const dock = loose ? fit : close
      const restY = baseY + (loose ? v * k : 0)
      const midY = restY + (level - restY) * prepare
      const restingScale = k + (alignedScale - k) * prepare
      const scale = restingScale + (finalScale - alignedScale) * zoom
      const xx = baseX + (finalX - baseX) * align + u * (1 - fit) * scale
      const nearY = tall ? 155 : 82
      const yy =
        midY + (nearY - midY) * dock + (finalY - nearY) * zoom + (loose ? 0 : v * (1 - fit) * scale)
      node.setAttribute('transform', `translate(${xx} ${yy}) scale(${scale})`)
      // The external skin hides the filter and tube, then the assembled heater.
      const hide =
        id === 3
          ? smooth(p, 10, 14)
          : id === 5
            ? smooth(p, 33, 41)
            : [6, 7, 8, 11].includes(id)
              ? smooth(p, 83, 91)
              : 0
      node.setAttribute('opacity', String(1 - hide))
    }
  }
}
