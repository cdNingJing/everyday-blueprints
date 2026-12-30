import './motion.css'
import {
  CONTACT,
  PAN_TRAVEL,
  getPotPosition,
  getSpringSection,
  progressAtLift,
} from './pot-geometry'

const LENS_Y = 82
const MAGNIFICATION = 55 / 17
const SVG_NS = 'http://www.w3.org/2000/svg'
const translate = (x: number, y: number) => 'translate(' + x + ' ' + y + ')'

// The original sheet can be hidden while the interactive section is on screen.
// Keep a local set of section hatches so their paint servers remain visible.
function copySectionHatches(sheet: SVGSVGElement, stage: SVGSVGElement) {
  const defs = stage.querySelector('defs')!
  for (const pattern of sheet.querySelectorAll('pattern:not([id^="active-"])')) {
    const local = pattern.cloneNode(true) as SVGPatternElement
    local.id = 'live-' + pattern.id
    local.querySelector('path')!.setAttribute('stroke', '#5e7182')
    defs.append(local)
  }
  for (const shape of stage.querySelectorAll('.edge[fill]')) {
    shape.setAttribute('fill', shape.getAttribute('fill')!.replace('#', '#live-'))
  }
}

function descriptionAt(progress: number, lifting: boolean, hasTouched: boolean) {
  if (progress === 0)
    return hasTouched ? '内锅已提起，感温头回到原位。' : '内锅放下时，先碰到感温头还是发热盘？'
  if (progress < CONTACT)
    return lifting && hasTouched
      ? '锅底离开感温头，弹簧不再伸长。'
      : '弹簧托着感温头，让它比发热盘高一点。'
  if (progress === CONTACT)
    return lifting
      ? '感温头已升到顶，再往上提，锅底就会离开它。'
      : '锅底先碰到感温头，和发热盘之间还有空隙。'
  if (progress < 100)
    return lifting ? '弹簧伸长，感温头跟着锅底向上移动。' : '锅底压下感温头，弹簧随之缩短。'
  return '锅底贴住发热盘。弹簧让感温头贴紧锅底。'
}

function createMechanism(sheet: SVGSVGElement, target: SVGGElement, detail: boolean) {
  const drawing = target.querySelector<SVGGElement>('.body-drawing')!
  const source = detail ? '#detail .enlarged > g' : '#section'
  const groups = sheet.querySelectorAll<SVGGElement>(source + ' > g[data-item]')
  for (const group of groups) {
    if (group.querySelector('.call') || ['1', '2'].includes(group.dataset.item!)) continue
    drawing.append(group.cloneNode(true))
  }
  if (detail) drawing.setAttribute('transform', `scale(${MAGNIFICATION}) translate(0 -${LENS_Y})`)
  const get = (id: number) => drawing.querySelector<SVGGElement>('[data-item="' + id + '"]')!
  const pan = get(3),
    head = get(7),
    coil = get(8)
  pan.dataset.pan = ''
  head.dataset.head = ''
  coil.dataset.coil = ''
  const wires = Array.from(coil.querySelectorAll('path'))
  const dots = coil.querySelectorAll('circle')
  return (height: number, headHeight: number) => {
    pan.setAttribute('transform', translate(0, -height))
    head.setAttribute('transform', translate(0, -headHeight))
    const { turns, labelY } = getSpringSection(headHeight, detail)
    turns.forEach(({ wire, left, right }, i) => {
      wires[i].setAttribute('d', wire)
      dots[2 * i].setAttribute('cy', String(left))
      dots[2 * i + 1].setAttribute('cy', String(right))
    })
    return labelY
  }
}

function addCallout(labels: SVGGElement, id: number, name: string, side: number, y: number) {
  const x = side * 58
  const line = document.createElementNS(SVG_NS, 'path')
  const dot = document.createElementNS(SVG_NS, 'circle')
  const title = document.createElementNS(SVG_NS, 'text')
  const group = document.createElementNS(SVG_NS, 'g')
  title.setAttribute('x', String(x))
  title.setAttribute('y', String(y - 2))
  title.setAttribute('text-anchor', side < 0 ? 'end' : 'start')
  title.textContent = id + '  ' + name
  dot.setAttribute('r', '1')
  group.dataset.ref = String(id)
  group.append(line, dot, title)
  labels.append(group)
  return (px: number, py: number) => {
    const endX = px * MAGNIFICATION
    const endY = (py - LENS_Y) * MAGNIFICATION
    line.setAttribute('d', `M${side * 86} ${y}H${x}L${endX} ${endY}`)
    dot.setAttribute('cx', String(endX))
    dot.setAttribute('cy', String(endY))
  }
}

export function attachInnerPot(sheet: SVGSVGElement) {
  const stage = document.querySelector<SVGSVGElement>('#moving-drawing')!
  const whole = stage.querySelector<SVGGElement>('#whole-pot')!
  const detail = stage.querySelector<SVGGElement>('#pot-detail')!
  const slider = document.querySelector<HTMLInputElement>('#travel')!
  const tip = document.getElementById('motion-tip')!
  const drawWhole = createMechanism(sheet, whole, false)
  const drawDetail = createMechanism(sheet, detail, true)
  copySectionHatches(sheet, stage)
  const labels = detail.querySelector<SVGGElement>('.labels')!
  const panLabel = addCallout(labels, 3, '内锅', -1, -40)
  const headLabel = addCallout(labels, 7, '感温头', 1, -40)
  const plateLabel = addCallout(labels, 6, '发热盘', -1, 40)
  const springLabel = addCallout(labels, 8, '外弹簧', 1, 40)
  const handle = whole.querySelector('.handle-label')!
  const panHit = whole.querySelector('.pan-hit')!
  const guide = stage.querySelector('.guide')!
  const layout = () => {
    if (!stage.clientWidth) return
    const stacked = stage.clientHeight > stage.clientWidth * 0.93
    const scale = Math.min(
      stage.clientWidth / (stacked ? 190 : 357),
      stage.clientHeight / (stacked ? 260 : 132),
    )
    const labelSize = Math.min(8.3, Math.max(4.8, 13 / scale))
    stage.style.setProperty('--label-size', labelSize + 'px')
    stage.setAttribute('viewBox', stacked ? '0 0 190 260' : '0 0 357 132')
    whole.setAttribute('transform', stacked ? translate(95, 0) : translate(86, 3))
    detail.setAttribute('transform', stacked ? translate(95, 199) : translate(264, 65))
    guide.setAttribute('d', stacked ? 'M95 99V144' : 'M103 85H174L209 65')
  }
  new ResizeObserver(layout).observe(stage)
  layout()
  let previous = 0
  let lifting = false
  let hasTouched = false
  const actionText = handle.querySelector('text')!
  const render = (snap = false) => {
    // A light detent at first contact, while keyboard input stays continuous.
    if (snap && Math.abs(slider.valueAsNumber - CONTACT) < 3) slider.value = String(CONTACT)
    const p = slider.valueAsNumber
    const { lift, head } = getPotPosition(p)
    drawWhole(lift, head)
    const springY = drawDetail(lift, head)
    panLabel(-3, 79.25 - lift)
    headLabel(3.6, 80.7 - head)
    plateLabel(-12, 82.5)
    springLabel(6.6, springY)
    panHit.setAttribute('transform', translate(0, -lift))
    handle.setAttribute('transform', translate(0, -lift))
    stage.classList.toggle('touching', p >= CONTACT)
    stage.classList.toggle('seated', p === 100)
    stage.classList.toggle('raised', p === 0)
    if (previous !== p) lifting = previous > p
    previous = p
    hasTouched ||= p >= CONTACT
    const action = p === 0 ? '向下拖动内锅' : p === 100 ? '向上提起内锅' : '上下拖动内锅'
    if (actionText.textContent !== action) actionText.textContent = action
    const message = descriptionAt(p, lifting, hasTouched)
    if (tip.textContent !== message) tip.textContent = message
    slider.setAttribute('aria-valuetext', message)
    slider.style.setProperty('--position', p + '%')
  }
  // A touch tap may dispatch input after the browser clears :active.
  let pointerInput = false
  slider.onpointerdown = () => {
    pointerInput = true
  }
  slider.onkeydown = () => {
    pointerInput = false
  }
  slider.onblur = () => {
    pointerInput = false
  }
  slider.oninput = () => render(pointerInput)
  render()
  let drag: { id: number; start: number; lift: number; scale: number } | undefined
  stage.onpointerdown = (e) => {
    const target = e.target as Element
    if (drag || e.button !== 0 || !target.closest('#whole-pot, #pot-detail')) return
    const group = target.closest('#pot-detail') ? detail : whole
    const scale = group.querySelector<SVGGElement>('.body-drawing')!.getScreenCTM()!.d
    drag = {
      id: e.pointerId,
      start: e.clientY,
      lift: getPotPosition(slider.valueAsNumber).lift,
      scale: Math.max(scale, 6),
    }
    stage.setPointerCapture(e.pointerId)
    stage.classList.add('dragging')
  }
  stage.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const lift = drag.lift - (e.clientY - drag.start) / drag.scale
    slider.value = String(progressAtLift(Math.max(0, Math.min(PAN_TRAVEL, lift))))
    render(true)
  }
  stage.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) {
      drag = undefined
      stage.classList.remove('dragging')
    }
  }
}
