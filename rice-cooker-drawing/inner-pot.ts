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
    stage.classList.toggle('stacked', stacked)
    stage.setAttribute('viewBox', stacked ? '0 0 190 260' : '0 0 357 132')
    whole.setAttribute('transform', stacked ? translate(95, 0) : translate(86, 3))
    detail.setAttribute('transform', stacked ? translate(95, 199) : translate(264, 65))
    guide.setAttribute('d', stacked ? 'M95 99V144' : 'M103 85H174L209 65')
  }
  new ResizeObserver(layout).observe(stage)
  layout()
  const render = () => {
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
    const message =
      p === 0
        ? '内锅放下时，先碰到感温头还是发热盘？'
        : p < CONTACT
          ? '感温头比发热盘高，弹簧从下方托着它。'
          : p === CONTACT
            ? '锅底先碰到感温头，和发热盘之间还有空隙。'
            : p < 100
              ? '锅底压下感温头，弹簧随之缩短。'
              : '锅底贴住发热盘。弹簧向上顶，让感温头也紧贴锅底。'
    if (tip.textContent !== message) tip.textContent = message
    slider.setAttribute('aria-valuetext', message)
    slider.style.setProperty('--position', p + '%')
  }
  slider.oninput = render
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
      scale,
    }
    stage.setPointerCapture(e.pointerId)
    stage.classList.add('dragging')
  }
  stage.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const lift = drag.lift - (e.clientY - drag.start) / drag.scale
    slider.value = String(progressAtLift(Math.max(0, Math.min(PAN_TRAVEL, lift))))
    render()
  }
  stage.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) {
      drag = undefined
      stage.classList.remove('dragging')
    }
  }
}
