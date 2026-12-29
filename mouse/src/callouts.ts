import { PARTS, type PartId } from './assembly'
import type { createSurfaceSampler, SurfacePoint } from './visible-parts'

type Sampler = ReturnType<typeof createSurfaceSampler>
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))

// Prefer the current operation, then its mating surfaces. The surface pass
// removes parts which have already disappeared under a cover or the PCB.
function currentParts(p: number, visible: ReadonlyMap<PartId, SurfacePoint>): PartId[] {
  if (p < 2.5) return ['base', 'board', 'cell', 'back', 'tire', 'keyL', 'middle', 'frontPad']
  if (p < 6.8) return ['radio', 'sensor', 'board', 'power', 'left', 'right']
  if (p < 10.4) return ['power', 'sensor', 'radio', 'left', 'board', 'middle', 'right']
  if (p < 18.6) return ['left', 'middle', 'right', 'board', 'sensor', 'radio', 'power']
  if (p < 32.5) return ['tire', 'hub', 'axle', 'encoder']
  if (p < 45.8) return ['axle', 'encoder', 'middle', 'tire', 'board', 'hub', 'left', 'right']
  if (p < 50.5) return ['frontPad', 'rearPad', 'base', 'lens', 'negative', 'positive', 'board']
  if (p < 59) return ['lens', 'negative', 'positive', 'base', 'board', 'tire']
  if (p < 64.5) return ['board', 'lens', 'base', 'sensor', 'tire', 'negative', 'positive']
  if (p < 72.4) return ['screwL', 'screwR', 'board', 'base', 'tire', 'sensor']
  if (p < 80.5) return ['bridge', 'keyL', 'keyR', 'left', 'right', 'tire', 'base']
  if (p < 88) return ['cell', 'negative', 'positive', 'base', 'board', 'bridge', 'keyL', 'keyR']
  if (p < 93.5) return ['back', 'cell', 'keyL', 'keyR', 'base', 'tire']
  if (visible.has('power') || visible.has('lens')) {
    return ['power', 'lens', 'frontPad', 'rearPad', 'base']
  }
  return ['back', 'tire', 'keyL', 'keyR', 'base', 'frontPad', 'rearPad']
}

type Label = SurfacePoint & { tag: HTMLDivElement; w: number; h: number; center: number }

// Project sorted centres onto a single line without allowing text to overlap.
function spread(row: Label[], length: number, horizontal: boolean) {
  const radius = (item: Label) => (horizontal ? item.w : item.h) / 2
  const gap = horizontal ? 9 : Math.min(35, Math.max(9, (length / row.length) * 0.23))
  // Space tightly grouped leaders in both directions, then take the midpoint.
  function fit(order: Label[], sign: number) {
    let edge = 4
    const offsets = new Map<Label, number>()
    for (const item of order) {
      const wanted = sign > 0 ? item.center : length - item.center
      const pos = Math.max(edge + radius(item), wanted)
      offsets.set(item, sign > 0 ? pos : length - pos)
      edge = pos + radius(item) + gap
    }
    return offsets
  }
  const forward = fit(row, 1),
    backward = fit([...row].reverse(), -1)
  let edge = 4
  for (const item of row) {
    item.center = Math.max(edge + radius(item), (forward.get(item)! + backward.get(item)!) / 2)
    edge = item.center + radius(item) + gap
  }
  edge = length - 4
  for (const item of [...row].reverse()) {
    item.center = Math.min(edge - radius(item), item.center)
    edge = item.center - radius(item) - gap
  }
}

export function createCallouts(sample: Sampler) {
  const host = document.querySelector<HTMLElement>('#part-callouts')!
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('aria-hidden', 'true')
  function label(part: SurfacePoint) {
    const [code, name] = PARTS[part.id]
    const tag = document.createElement('div')
    tag.className = 'part-callout'
    tag.setAttribute('role', 'listitem')
    tag.dataset.part = part.id
    tag.dataset.number = code
    tag.innerHTML = '<span class="part-code">#' + code + '</span><span>' + name + '</span>'
    host.append(tag)
    return { ...part, tag, w: 0, h: 0, center: 0 }
  }
  function draw(progress: number, featured?: PartId) {
    host.hidden = false
    host.replaceChildren(svg)
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    const { points, bounds: b } = sample(w, h)
    const small = w < 600 || h < 300
    // Fit the *narrower* margin. Off-centre assemblies can have plenty of
    // total free space, yet no room on one side of the model.
    const opening = progress < 2.5
    const sideRoom = Math.min(b.left, w - b.right)
    const endRoom = Math.min(b.top, h - b.bottom)
    const sideMinimum = small ? (opening ? 85 : 102) : 142
    const horizontal = sideRoom < sideMinimum && (endRoom > 22 || sideRoom < 80 || h > w)
    const limit = horizontal
      ? Math.max(1, Math.floor((w - 8) / (small ? 106 : 145)))
      : Math.max(1, Math.floor((h - 8) / (small ? 44 : 65)))
    const count = Math.min(limit * 2, small ? 4 : opening ? 8 : 6)
    const byId = new Map(
      points.filter((pt) => featured === pt.id || pt.area >= 4).map((pt) => [pt.id, pt]),
    )
    let visible = (featured ? [featured] : currentParts(progress, byId))
      .map((id) => byId.get(id))
      .filter((point) => point !== undefined)
    if (!visible.length && !featured) visible = points.sort((a, b) => b.area - a.area)
    // The part named in a replay may be on the hidden side or not yet in frame.
    // Keep its identity in the heading and never point through an opaque shell.
    if (!visible.length) {
      host.hidden = true
      return
    }
    const primary = (item: SurfacePoint) => (horizontal ? item.y : item.x)
    const cross = (item: SurfacePoint) => (horizontal ? item.x : item.y)
    const near = horizontal ? b.top : b.left,
      far = horizontal ? b.bottom : b.right
    const picked = visible.slice(0, count).sort((a, b) => primary(a) - primary(b))
    const split = clamp(
      picked.filter((s) => primary(s) < (near + far) / 2).length,
      Math.max(picked.length - limit, Math.floor(picked.length / 2)),
      Math.min(limit, picked.length - Math.floor(picked.length / 2)),
    )
    const rows = [picked.slice(0, split), picked.slice(split)].map((parts) =>
      parts.sort((a, b) => cross(a) - cross(b)).map(label),
    )
    let widest = 0,
      tallest = 0
    for (const item of rows.flat()) {
      item.w = item.tag.offsetWidth
      item.h = item.tag.offsetHeight
      item.center = cross(item)
      widest = Math.max(widest, item.w)
      tallest = Math.max(tallest, item.h)
    }
    const paths: string[] = []
    rows.forEach((row, i) => {
      const sign = i ? 1 : -1
      const length = horizontal ? w : h
      const span = horizontal ? h : w
      const width = horizontal ? tallest : widest
      const boundary = i ? far : near
      const space = i ? span - far : near
      const gutter = clamp((space - width) * 0.55, small ? 10 : 23, horizontal ? 70 : 94)
      const edge = clamp(
        boundary + sign * gutter,
        i ? 8 : width + 4,
        i ? span - width - 4 : span - 8,
      )
      spread(row, length, horizontal)
      for (const item of row) {
        const left = horizontal ? item.center - item.w / 2 : edge - (i ? 0 : item.w)
        const top = horizontal ? edge - (i ? 0 : item.h) : item.center - item.h / 2
        item.tag.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)'
        const tip = edge - 3 * sign
        const bend = tip - sign * clamp(Math.abs(primary(item) - tip) * 0.28, 4, 27)
        const coord = (u: number, v: number) => (horizontal ? v + ' ' + u : u + ' ' + v)
        const d = `M${coord(tip, item.center)} L${coord(bend, item.center)} L${item.x} ${item.y}`
        paths.push(
          `<path d="${d}"/><circle cx="${item.x}" cy="${item.y}" r="${small ? 2.5 : 3.3}"/>`,
        )
      }
    })
    svg.innerHTML = paths.join('')
  }
  let timer = 0
  return function updateCallouts(enabled: boolean, progress: number, featured?: PartId) {
    clearTimeout(timer)
    host.hidden = true
    if (enabled) timer = window.setTimeout(() => draw(progress, featured), 36)
  }
}
