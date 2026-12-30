import { getSpringSection } from './pot-geometry'
const SVG_NS = 'http://www.w3.org/2000/svg'
export type Pose = { x: number; y: number; scale: number }
export function at(x: number, y: number, scale = 1): Pose {
  return { x, y, scale }
}
export function move(a: number, b: number, t: number) {
  return a + (b - a) * t
}
export function between(a: Pose, b: Pose, t: number) {
  return at(move(a.x, b.x, t), move(a.y, b.y, t), move(a.scale, b.scale, t))
}
export function ease(time: number, from: number, to: number) {
  const t = Math.min(1, Math.max(0, (time - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
// Rewriting an unchanged transform still invalidates SVG layout in Chrome.
export function setDrawingAttribute(node: Element, key: string, value: string) {
  if (node.getAttribute(key) !== value) node.setAttribute(key, value)
}
export function place(node: SVGGraphicsElement, pose: Pose, opacity = 1, pivot = 0) {
  setDrawingAttribute(
    node,
    'transform',
    `translate(${pose.x} ${pose.y}) scale(${pose.scale}) translate(0 ${-pivot})`,
  )
  node.style.opacity = String(opacity)
  node.style.visibility = opacity > 0 ? 'visible' : 'hidden'
}
export function group(parent: SVGElement, kind: string, markup = '') {
  const g = document.createElementNS(SVG_NS, 'g')
  g.classList.add(kind)
  g.innerHTML = markup
  parent.append(g)
  return g
}
export function caption(parent: SVGElement, content: string, kind = 'view-name') {
  const g = group(parent, kind, '<text text-anchor="middle"></text>')
  g.firstElementChild!.textContent = content
  return g
}

export function copyDrawingDefinitions(
  sheet: SVGSVGElement,
  stage: SVGSVGElement,
  prefix = 'live-',
) {
  const defs = stage.querySelector('defs')!
  // The sheet is hidden during playback. Chrome needs local paint servers for both
  // hatch colours and the tips of dimension lines.
  for (const source of sheet.querySelectorAll('defs pattern,defs marker')) {
    const copy = source.cloneNode(true) as SVGElement
    copy.id = prefix + source.id
    if (source.tagName === 'pattern' && !source.id.startsWith('active-'))
      copy.querySelector('path')!.setAttribute('stroke', '#50677a')
    defs.append(copy)
  }
  for (const shape of stage.querySelectorAll<SVGElement>(
    '.edge[fill],[marker-start],[marker-end]',
  )) {
    for (const key of ['fill', 'marker-start', 'marker-end']) {
      const value = shape.getAttribute(key)
      if (value?.startsWith('url(#')) shape.setAttribute(key, value.replace('#', '#' + prefix))
    }
    const tint = shape.style.getPropertyValue('--highlight')
    if (tint) shape.style.setProperty('--highlight', tint.replace('#', '#' + prefix))
  }
}

// Pull the same edges used on the full sheet, without copying its numbering and leader lines.
export function copyPiece(sheet: SVGSVGElement, parent: SVGElement, view: string, id: number) {
  const g = group(parent, 'piece')
  g.dataset.piece = String(id)
  const from = view === 'detail' ? '#detail .enlarged > g' : '#' + view
  for (const source of sheet.querySelectorAll(from + ' > g[data-item="' + id + '"]')) {
    if (source.querySelector('.call')) continue
    for (const shape of source.children) g.append(shape.cloneNode(true))
  }
  return g
}

// The two handles are mirror images in the source drawing. Move them independently
// of the shell without scaling their width or the space between mounting faces.
export function handlePair(piece: SVGGElement) {
  const mirror = piece.lastElementChild!
  const right = group(piece, 'right')
  for (const el of [...piece.children]) if (el !== right && el !== mirror) right.append(el)
  return (distance: number) => {
    setDrawingAttribute(right, 'transform', `translate(${distance} 0)`)
    setDrawingAttribute(mirror, 'transform', `translate(${-distance} 0) scale(-1 1)`)
  }
}
export function spring(piece: SVGGElement, detailed: boolean) {
  const wires = Array.from(piece.querySelectorAll('path'))
  const dots = piece.querySelectorAll('circle')
  // Show the far half of the coil only while the centre is empty.
  const rear = group(piece, 'rear-turns', '<path/>')
  piece.prepend(rear)
  let previousHead: number | undefined
  let springLabel = 0
  return (head: number, reveal: number) => {
    rear.style.opacity = String(reveal)
    if (head === previousHead) return springLabel
    previousHead = head
    const { turns, labelY } = getSpringSection(head, detailed)
    springLabel = labelY
    const back = turns.slice(1).map(({ left }, i) => `M6.6 ${turns[i].right}L-6.6 ${left}`)
    rear.firstElementChild!.setAttribute('d', back.join(''))
    turns.forEach(({ wire, left, right }, i) => {
      wires[i].setAttribute('d', wire)
      dots[2 * i].setAttribute('cy', String(left))
      dots[2 * i + 1].setAttribute('cy', String(right))
    })
    return labelY
  }
}
export function leader(parent: SVGElement, label: string, side: number, y: number) {
  const g = group(parent, 'leader', '<path/><circle r="1.2"/><text/>')
  const path = g.querySelector('path')!
  const dot = g.querySelector('circle')!
  const text = g.querySelector('text')!
  text.textContent = label
  text.setAttribute('text-anchor', side < 0 ? 'end' : 'start')
  text.setAttribute('x', String(side * 73))
  text.setAttribute('y', String(y - 2))
  return (x: number, py: number, opacity = 1) => {
    g.style.opacity = String(opacity)
    setDrawingAttribute(path, 'd', `M${x} ${py} L${side * 73} ${y}H${side * 111}`)
    setDrawingAttribute(dot, 'cx', String(x))
    setDrawingAttribute(dot, 'cy', String(py))
  }
}
