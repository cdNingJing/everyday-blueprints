type Point = { x: number; y: number }
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

// The drawing stays in paper millimetres. The viewport crops without distorting it.
export function attachPaperViewport(board: HTMLElement, svg: SVGSVGElement) {
  const plus = document.getElementById('in') as HTMLButtonElement
  const minus = document.getElementById('out') as HTMLButtonElement
  const gesture = document.getElementById('gesture')!
  const touches = matchMedia('(pointer:coarse)').matches
  let region = { x: 0, y: 0, w: 420, h: 297 }
  let center = { x: 210, y: 148.5 }
  let scale = 1
  let zoom = 1
  const limit = 8
  function draw() {
    const size = board.getBoundingClientRect()
    if (!size.width || !size.height) return
    scale = zoom * Math.min(size.width / region.w, size.height / region.h)
    const w = Math.min(region.w, size.width / scale)
    const h = Math.min(region.h, size.height / scale)
    const x = clamp(center.x - w / 2, region.x, region.x + region.w - w)
    const y = clamp(center.y - h / 2, region.y, region.y + region.h - h)
    center = { x: x + w / 2, y: y + h / 2 }
    svg.setAttribute('viewBox', [x, y, w, h].join(' '))
    svg.style.width = w * scale + 'px'
    svg.style.height = h * scale + 'px'
    plus.disabled = zoom >= limit
    minus.disabled = zoom <= 1
    board.classList.toggle('can-pan', zoom > 1)
    gesture.textContent =
      zoom > 1 ? '拖动图纸，点当前视图复位' : (touches ? '双指' : '滚轮') + '缩放，放大后拖动图纸'
  }
  function fitRegion(x: number, y: number, w: number, h: number) {
    region = { x, y, w, h }
    center = { x: x + w / 2, y: y + h / 2 }
    zoom = 1
    draw()
  }
  new ResizeObserver(draw).observe(board)
  function adjust(ratio: number, from?: Point, to = from) {
    const oldZoom = zoom
    zoom = clamp(zoom * ratio, 1, limit)
    if (from && to) {
      const box = board.getBoundingClientRect()
      const cx = box.x + box.width / 2,
        cy = box.y + box.height / 2
      center.x += (from.x - cx - ((to.x - cx) * oldZoom) / zoom) / scale
      center.y += (from.y - cy - ((to.y - cy) * oldZoom) / zoom) / scale
    }
    draw()
    if (oldZoom > 1 !== zoom > 1) board.dispatchEvent(new Event('zoomchange'))
  }
  plus.onclick = () => adjust(1.5)
  minus.onclick = () => adjust(1 / 1.5)
  board.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      adjust(Math.exp(-clamp(e.deltaY, -200, 200) * 0.0025), e)
    },
    { passive: false },
  )
  board.onkeydown = (e) => {
    const step = 65 / scale
    switch (e.key) {
      case '+':
      case '=':
        adjust(1.5)
        break
      case '-':
        adjust(1 / 1.5)
        break
      case 'Home':
        adjust(1 / zoom)
        break
      case 'ArrowLeft':
        center.x -= step
        break
      case 'ArrowRight':
        center.x += step
        break
      case 'ArrowUp':
        center.y -= step
        break
      case 'ArrowDown':
        center.y += step
        break
      default:
        return
    }
    e.preventDefault()
    draw()
  }
  const pointers = new Map<number, Point>()
  let origin: Point
  let moved = false
  function pair() {
    const [a, b] = pointers.values()
    if (!b) return { mid: a, distance: 1 }
    return {
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    }
  }
  board.onpointerdown = (e) => {
    if (e.button !== 0 || pointers.size >= 2) return
    if (!pointers.size) {
      origin = e
      moved = false
    } else moved = true
    pointers.set(e.pointerId, e)
    const target = e.target as Element
    target.setPointerCapture(e.pointerId)
  }
  board.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    if (!moved && Math.hypot(e.x - origin.x, e.y - origin.y) < 5) return
    moved = true
    const before = pair()
    pointers.set(e.pointerId, e)
    const after = pair()
    adjust(after.distance / before.distance, before.mid, after.mid)
    board.classList.toggle('dragging', zoom > 1)
  }
  function release(e: PointerEvent) {
    pointers.delete(e.pointerId)
    if (!pointers.size) board.classList.remove('dragging')
  }
  board.onpointerup = board.onpointercancel = board.onlostpointercapture = release
  board.addEventListener(
    'click',
    (e) => {
      if (moved) e.stopPropagation()
    },
    true,
  )
  return {
    fitRegion,
    get zoomed() {
      return zoom > 1
    },
  }
}
