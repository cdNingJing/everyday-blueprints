import type { Plate, Scene } from './plate'

const namespace = 'http://www.w3.org/2000/svg'
type Page = { id: string; title: string; mount: Scene['mount'] }

// Keep the paper at its natural aspect ratio. One scroll container owns all
// pages, so a trackpad or a single finger can cross a page boundary normally.
export function attachSheetScroll(board: HTMLElement, svg: SVGSVGElement, plate: Plate) {
  const plus = document.getElementById('in') as HTMLButtonElement
  const minus = document.getElementById('out') as HTMLButtonElement
  const gesture = document.getElementById('gesture')!
  const pages: Page[] = [
    { id: 'exterior', title: '外观三视图', mount: plate.exterior!.mount },
    { id: 'parts', title: '零件图', mount: plate.scenes.drawing.mount },
  ]
  if (plate.joints) pages.push({ id: 'joints', title: '接合详图', mount: plate.joints })
  board.classList.add('scroll-paper')
  board.setAttribute('aria-label', '完整图纸，上下滚动浏览，按加减键缩放。')
  let scale = 1,
    top = 0,
    left = 0
  let lastWidth = 0,
    lastHeight = 0
  function savePosition() {
    if (!board.contains(svg) || !board.clientWidth) return
    top = board.scrollTop / board.scrollHeight
    left = board.scrollLeft / board.scrollWidth
  }
  board.addEventListener('scroll', savePosition, { passive: true })
  function updateZoom() {
    svg.style.width = scale * 100 + '%'
    plus.disabled = scale >= 5
    minus.disabled = scale <= 1
    gesture.textContent = scale > 1 ? '拖动图纸，点「完整图纸」复位' : '上下滚动浏览，放大后可拖动'
  }
  function zoomAt(next: number, x = board.clientWidth / 2, y = board.clientHeight / 2) {
    const old = scale
    scale = Math.max(1, Math.min(5, next))
    if (scale === old) return
    updateZoom()
    board.scrollTo(
      ((board.scrollLeft + x) * scale) / old - x,
      ((board.scrollTop + y) * scale) / old - y,
    )
    savePosition()
  }
  plus.onclick = () => zoomAt(scale * 1.5)
  minus.onclick = () => zoomAt(scale / 1.5)
  function reset() {
    scale = 1
    updateZoom()
    board.scrollTo(0, 0)
    savePosition()
  }
  board.onkeydown = (e) => {
    if (e.key === '+' || e.key === '=') zoomAt(scale * 1.5)
    else if (e.key === '-') zoomAt(scale / 1.5)
    else if (e.key === 'Home') reset()
    else return
    e.preventDefault()
  }
  let drag: { x: number; y: number; top: number; left: number } | undefined
  let moved = false
  board.onpointerdown = (event) => {
    if (!event.isPrimary) return
    moved = false
    if (event.pointerType === 'touch' || scale <= 1 || event.button !== 0) return
    drag = { x: event.clientX, y: event.clientY, top: board.scrollTop, left: board.scrollLeft }
  }
  board.onpointermove = (event) => {
    if (!drag || !event.buttons) return
    const dx = event.clientX - drag.x,
      dy = event.clientY - drag.y
    if (!moved && Math.hypot(dx, dy) < 5) return
    if (!moved) board.setPointerCapture(event.pointerId)
    moved = true
    board.scrollTo(drag.left - dx, drag.top - dy)
  }
  board.onpointerup =
    board.onpointercancel =
    board.onlostpointercapture =
      () => {
        drag = undefined
      }
  board.addEventListener(
    'click',
    (e) => {
      if (moved) e.stopImmediatePropagation()
    },
    true,
  )
  const span = (a: Touch, b: Touch) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  let pinch = 0
  board.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 2) pinch = span(e.touches[0], e.touches[1]) / scale
    },
    { passive: true },
  )
  board.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length !== 2 || !pinch) return
      if (e.cancelable) e.preventDefault()
      const [a, b] = e.touches,
        box = board.getBoundingClientRect()
      moved = true
      zoomAt(
        span(a, b) / pinch,
        (a.clientX + b.clientX) / 2 - box.left,
        (a.clientY + b.clientY) / 2 - box.top,
      )
    },
    { passive: false },
  )
  board.ontouchend = board.ontouchcancel = () => {
    pinch = 0
  }
  function revealPart(id: string) {
    if (!id) return
    const target = svg.querySelector<SVGGraphicsElement>(
      `[data-sheet="parts"] [data-part="${id}"]:not(.part-tag)`,
    )
    if (!target) return
    const page = target.closest('[data-sheet]')!.getBoundingClientRect()
    const box = board.getBoundingClientRect()
    if (page.height <= board.clientHeight) {
      board.scrollBy(0, page.top - box.top - (board.clientHeight - page.height) / 2)
    } else {
      const rect = target.getBoundingClientRect()
      board.scrollBy(
        rect.x + rect.width / 2 - box.x - board.clientWidth / 2,
        rect.y + rect.height / 2 - box.y - board.clientHeight / 2,
      )
    }
    savePosition()
  }
  function mount() {
    let previous: boolean | undefined
    return (_: number, tall: boolean) => {
      const redraw = previous !== tall
      if (!redraw && lastWidth === board.clientWidth && lastHeight === board.clientHeight) return
      previous = tall
      const w = tall ? 300 : 500,
        h = tall ? 428 : 240
      const header = tall ? 34 : 28,
        gap = tall ? 14 : 10
      const pitch = h + header + gap
      if (redraw) {
        svg.replaceChildren()
        svg.setAttribute('viewBox', `0 0 ${w} ${pages.length * pitch - gap}`)
        pages.forEach(({ id, title, mount }, i) => {
          const group = document.createElementNS(namespace, 'g')
          group.dataset.sheet = id
          group.setAttribute('transform', `translate(0 ${i * pitch})`)
          group.innerHTML = `<rect width="${w}" height="${h + header}" fill="#fff"/>
            <text class="page-title" x="12" y="${tall ? 21 : 17}">${title}</text>
            <svg y="${header}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-label="${title}"></svg>`
          svg.append(group)
          mount(group.querySelector('svg')!)(100, tall)
        })
      }
      updateZoom()
      board.scrollTo(left * board.scrollWidth, top * board.scrollHeight)
      lastWidth = board.clientWidth
      lastHeight = board.clientHeight
    }
  }
  return { mount, savePosition, revealPart, reset }
}
