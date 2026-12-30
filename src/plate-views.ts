import { callout, label, path, type Point } from './drawing-ink'
import type { Scene } from './plate'

export const lineArt = (d: string, fill = 'none', width = 0.92, color = '#203949') =>
  path(d, fill, color, width)
export const at = (x: number, y: number, k: number, body: string) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`
export function smooth(p: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (p - start) / (end - start)))
  return t * t * (3 - 2 * t)
}
export function staticSheet(draw: (tall: boolean) => string): Scene['mount'] {
  return (svg) => {
    let previous: boolean | undefined
    return (_, tall) => {
      if (previous === tall) return
      previous = tall
      svg.innerHTML = draw(tall)
    }
  }
}
export function annotation(
  id: number,
  point: Point,
  x: number,
  y: number,
  name: string,
  right = false,
) {
  const leader = callout(point, x, y, id + ' ' + name, right ? 'end' : 'start', false, {
    clearance: 11,
  })
  return `<g class="part-tag" data-part="${id}">${leader}</g>`
}

type Exterior = {
  slug: string
  cover: string
  bounds: [number, number, number, number]
  views: [string, string, string]
  marks: [number, Point, string, number, boolean][]
}

// Carry depth from plan to end view through the 45 degree transfer line.
export function exteriorDrawing({ slug, cover, bounds, views, marks }: Exterior) {
  return staticSheet((tall) => {
    const [length, height, depth, offset] = bounds
    const hx = tall ? 145 : 110,
      hy = tall ? 91 : 112,
      hk = tall ? 0.83 : 1
    const x = tall ? 93 : 314,
      y = tall ? 263 : 66,
      z = tall ? 237 : 448,
      top = tall ? 363 : 177
    const k = Math.min(
      (tall ? 110 : 90) / height,
      (tall ? 141 : 121) / length,
      (tall ? 98 : 89) / depth,
    )
    const l = x - (length * k) / 2,
      r = x + (length * k) / 2,
      w = (k * depth) / 2,
      h = (k * height) / 2
    const transfer = `M${l} ${y + h + 2}V${top - w - 2}M${r} ${y + h + 2}V${top - w - 2}
 M${r + 1} ${y - h}H${z - w - 2}M${r + 1} ${y + h}H${z - w - 2}
 M${r + 2} ${top - w}H${z - w}V${y + h + 2}M${r + 2} ${top + w}H${z + w}V${y + h + 2}
 M${z - w - 4} ${top - w - 4}l${2 * w + 8} ${2 * w + 8}`
    const view = (name: string, i: number, x: number, y: number) =>
      `<g data-view="${name}">${at(x, y, k, views[i])}</g>`
    const root = cover
      .replace(/<svg[^>]*>/, '<g fill="none" stroke="#203949" stroke-width="1.15">')
      .replace('</svg>', '</g>')
    return (
      `<g id="${slug}-axon">${at(hx, hy, hk, root)}</g>` +
      marks
        .map(([id, [u, v], n, dy, right]) =>
          annotation(
            id,
            [hx + u * hk, hy + v * hk],
            right ? (tall ? 290 : 232) : 10,
            hy + hk * dy,
            n,
            right,
          ),
        )
        .join('') +
      label(hx, tall ? 183 : 229, '整机轴测图') +
      lineArt(transfer, 'none', 0.42, '#a7bdc5') +
      view('front', 0, x - offset * k, y) +
      view('left', 1, z, y) +
      view('top', 2, x - offset * k, top) +
      label(x, y - h - 9, '主视图') +
      label(z, y - h - 9, '左视图') +
      label(x, top + w + 13, '俯视图')
    )
  })
}
