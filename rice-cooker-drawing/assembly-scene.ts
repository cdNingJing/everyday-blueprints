import {
  at,
  between,
  caption,
  copyDrawingDefinitions,
  copyPiece,
  ease,
  group,
  handlePair,
  leader,
  move,
  place,
  spring,
  setDrawingAttribute,
} from './assembly-ink'
import { HEAD_TRAVEL } from './pot-geometry'

// The three families start apart. The drawing coordinates refer to the centre
// of each piece. In portrait the outside and lid are above the heating parts.
const PIVOT = [0, 7, 18, 51.5, 38, 63, 86, 88, 87.25, 101, 70]
const START = [
  [0, 0],
  [428, 26, 1.16],
  [428, 76, 1.12],
  [428, 151, 1.08],
  [103, 52],
  [103, 77],
  [266, 125, 1.17],
  [254, 35, 1.85],
  [254, 81, 1.85],
  [270, 174, 1.15],
  [103, 166, 1.23],
]
const COMPACT = [
  [0, 0],
  [228, 24, 1.03],
  [228, 76],
  [228, 158],
  [75, 47, 0.73],
  [75, 65, 0.73],
  [74, 273, 1.25],
  [227, 269, 2.25],
  [227, 361, 2.25],
  [74, 361, 1.12],
  [75, 159],
]
const LABELS = [
  [0, 0],
  [428, 51],
  [428, 98],
  [428, 198],
  [174, 32],
  [103, 24],
  [276, 148],
  [306, 39],
  [306, 85],
  [270, 202],
  [156, 168],
]
const STACK_LABELS = [
  [0, 0],
  [228, 50],
  [228, 104],
  [228, 209],
  [118, 27],
  [49, 17],
  [74, 306],
  [227, 307],
  [227, 393],
  [74, 393],
  [75, 209],
]
function loose(tall: boolean, id: number) {
  const [x, y, k] = (tall ? COMPACT : START)[id]
  return at(x, y, k)
}
function projection(sheet: SVGSVGElement, stage: SVGGElement, view: string, name: string) {
  const container = group(stage, 'projection')
  container.dataset.projection = view
  const drawing = group(container, 'drawing')
  const source = sheet.querySelector('#' + view)!
  for (const el of source.children) {
    if (el.querySelector('.call')) continue
    if (view === 'section' && !el.hasAttribute('data-item')) continue
    const shape = el.cloneNode(true) as SVGGraphicsElement
    if (shape.dataset.item === '4') shape.classList.add('comparison')
    drawing.append(shape)
  }
  if (view === 'top') {
    group(drawing, 'cut-plane', '<path d="M-87 0H87"/>')
  }
  if (view === 'section') {
    group(
      drawing,
      'screw',
      '<circle cx="-65" cy="38" r="1.45"/><path d="M-65 38L-82 56V65"/><text x="-82" y="77" text-anchor="middle">螺钉</text>',
    )
  }
  const label = caption(container, name)
  return (x: number, y: number, k: number, dy: number, opacity = 1) => {
    container.style.opacity = String(opacity)
    place(drawing, at(x, y, k), 1, view === 'top' ? 1 : 55)
    place(label, at(x, y + dy))
  }
}
function createLens(sheet: SVGSVGElement, stage: SVGSVGElement) {
  const lens = group(stage, 'magnifier')
  // Keep this below the main view. Painting the surrounding paper avoids
  // building a separate clipping surface on the first close-up.
  stage.prepend(lens)
  const drawing = group(lens, 'enlarged')
  const parts = [3, 6, 9, 7, 8].map((id) => copyPiece(sheet, drawing, 'detail', id))
  const [pan, , , head, coil] = parts
  const springShape = spring(coil, true)
  const k = 72 / 17
  drawing.setAttribute('transform', `scale(${k}) translate(0 -82)`)
  // The paper extends to the raised pan's rim in section coordinates.
  const extent = Math.ceil(125 * k)
  group(
    lens,
    'rim',
    `
    <path fill="var(--bs-body-bg)" fill-rule="evenodd" d="
      M-${extent} -${extent} H${extent} V${extent} H-${extent} Z
      M-72 0 A72 72 0 1 0 72 0 A72 72 0 1 0 -72 0 Z"/>
    <circle r="72"/>`,
  )
  const potGuide = leader(lens, '3 内锅', -1, -49)
  const probeGuide = leader(lens, '7 感温头', 1, -49)
  const heaterGuide = leader(lens, '6 发热盘', -1, 49)
  const springGuide = leader(lens, '8 外弹簧', 1, 49)
  return (
    x: number,
    y: number,
    alpha: number,
    panLift: number,
    headLift: number,
    headGap: number,
    springGap: number,
  ) => {
    place(lens, at(x, y), alpha)
    if (!alpha) return
    place(pan, at(0, -panLift))
    place(head, at(0, -headLift - headGap))
    place(coil, at(0, -springGap))
    const springY = springShape(headLift, ease(headGap, 5, 19))
    potGuide(-3 * k, (-2.75 - panLift) * k, 1 - ease(panLift, 12, 14))
    probeGuide(3.6 * k, (-1.3 - headLift - headGap) * k, 1 - ease(headGap, 8, 11))
    heaterGuide(-12 * k, 0.5 * k)
    springGuide(6.6 * k, (springY - 82 - springGap) * k, 1 - ease(springGap, 11, 16))
  }
}

export function createAssemblyScene(sheet: SVGSVGElement, stage: SVGSVGElement) {
  const piece = (view: string, id: number) => copyPiece(sheet, stage, view, id)
  const shell = piece('front', 5)
  const handles = piece('front', 4)
  const separate = handlePair(handles)
  const panel = piece('front', 10)
  const cutShell = piece('section', 5)
  const cutHandles = piece('section', 4)
  const base = piece('section', 9)
  const plate = piece('section', 6)
  const probe = piece('section', 7)
  const coil = piece('section', 8)
  const setSpring = spring(coil, false)
  const pan = piece('section', 3)
  const lid = piece('section', 2)
  const grip = piece('section', 1)
  const plan = group(stage, 'plan')
  const topHandles = copyPiece(sheet, plan, 'top', 4)
  const topGap = handlePair(topHandles)
  const topPanel = copyPiece(sheet, plan, 'top', 10)
  copyPiece(sheet, plan, 'top', 5)
  const openRim = group(plan, 'open-rim', '<circle class="edge" r="56.6"/>')
  const topPan = copyPiece(sheet, plan, 'top', 3)
  const topLid = copyPiece(sheet, plan, 'top', 2)
  const topGrip = copyPiece(sheet, plan, 'top', 1)
  // A small plan of the annular heater uses the radii in the section, without wiring.
  const ring = group(
    stage,
    'ring',
    `<circle class="edge" r="66"/><circle class="fine" r="62"/>
 <circle class="edge" r="14.58"/><path class="axis" d="M-71 0H71 M0 -71V71"/>
 <path class="annotation" d="M5 -5L55 -56H94"/><text x="74" y="-59" text-anchor="middle">中心孔</text>`,
  )
  const sectionLine = group(ring, 'cut-plane', '<path d="M-66 0H-14.58M14.58 0H66"/>')
  const axis = group(stage, 'register', '<path class="axis" d="M0 3V95"/>')
  stage.prepend(axis)
  const lens = createLens(sheet, stage)
  const sample = group(stage, 'sample', '<circle r="17" cy="82"/>')
  const link = group(stage, 'link', '<path/>')
  const annotation = group(stage, 'loose-names')
  const looseLeader = group(annotation, 'loose-leader', '<path/>')
  const names = Array.from({ length: 10 }, (_, i) => {
    const id = i + 1
    const name = sheet.querySelectorAll('#schedule [data-item="' + id + '"] text')[1].textContent
    const label = caption(annotation, id + '  ' + name, 'part-label')
    label.setAttribute('data-ref', String(id))
    return label
  })
  const leftTitle = caption(stage, '')
  const rightTitle = caption(stage, '')
  const final = group(stage, 'assembled')
  const front = projection(sheet, final, 'front', '主视图 · 正面看')
  const top = projection(sheet, final, 'top', '俯视图 · 从上往下看')
  const section = projection(sheet, final, 'section', 'A—A 剖视图 · 切开看')
  copyDrawingDefinitions(sheet, stage)

  const pieces = stage.querySelectorAll<SVGGElement>('[data-piece]')
  const linkPath = link.querySelector('path')!
  let lastActive: number[] | undefined
  let lastLayout: boolean | undefined
  return (p: number, active: number[], w: number, h: number) => {
    if (!w || !h) return
    const tall = h > w * 0.91
    const width = tall ? 300 : 502,
      height = tall ? 408 : 212

    const scale = Math.min(w / width, h / height)
    stage.style.setProperty('--legend', Math.min(tall ? 11 : 8.8, Math.max(5.5, 14 / scale)) + 'px')
    const left = tall ? 150 : 119,
      right = tall ? 150 : 377
    const cy = tall ? 95 : 100,
      ry = tall ? 300 : 100
    const phase = (a: number, b: number) => ease(p, a, b)
    const intro = phase(0.25, 6)
    const fade = 1 - phase(0.55, 4.6)
    const external = 1 - phase(21.4, 23)
    const bottom = phase(22.4, 24)
    const body = phase(50, 57)
    const closing = phase(89.5, 90)
    const spread = phase(90, 95)
    const cut = phase(51, 54) * (1 - closing)
    const planAlpha = phase(4, 7) * (1 - phase(20.8, 22.5)) + phase(77, 80) * (1 - closing)
    const magnify = phase(33, 36) * (1 - phase(76, 79))
    // One uninterrupted descent. The slope vanishes only at release and at
    // first contact, where the spring starts supporting the pot.
    const fall = Math.max(0, Math.min(1, (p - 59) / 9))
    const remaining = (1 - fall) ** 3 * (1 + 3 * fall)
    const lift = (61 - HEAD_TRAVEL) * remaining + HEAD_TRAVEL * (1 - phase(70, 76))
    const headLift = Math.min(HEAD_TRAVEL, lift)
    const open = phase(54, 59) * (1 - phase(61, 65))
    const focus = at(left, cy - 57 + 16 * open, 1.1 - 0.12 * open)
    const casing = at(left, cy - 82 + 19 * phase(14, 20), 1.12)
    const mount = (y: number) => at(casing.x, casing.y + y * casing.scale, casing.scale)
    const handleGap = 16 * (1 - phase(7, 12))
    place(shell, between(loose(tall, 5), mount(63), intro), external, 63)
    place(handles, between(loose(tall, 4), mount(38), intro), external, 38)
    separate(handleGap)
    const menu = mount(70)
    menu.y += 57 * (1 - phase(14, 20))
    place(panel, between(loose(tall, 10), menu, intro), external, 70)
    place(plan, at(right, ry, 1.1), planAlpha)
    topGap(handleGap)
    place(topPanel, at(0, 8 * (1 - phase(14, 20))), phase(14, 17))
    openRim.style.opacity = String(external)
    topPan.style.opacity = String(1 - external)
    topLid.style.opacity = String(phase(84, 88))
    topGrip.style.opacity = String(phase(84, 88))
    place(ring, at(right, ry), phase(21.5, 23) * (1 - phase(32, 34)))

    ring.classList.toggle('heated-part', p >= 27)
    sectionLine.style.opacity = String(phase(27, 29))
    // The base carries the plate. The spring and thermostat share its centre line.
    const descend = phase(42, 48) * (1 - phase(50, 57))
    const carrier = between(at(left, cy + 64 - 46 * descend - 101 * 1.58, 1.58), focus, body)
    const target = (id: number, gap = 0) =>
      at(carrier.x, carrier.y + (PIVOT[id] - gap) * carrier.scale, carrier.scale)
    const baseAlpha = (fade + bottom) * (1 - closing)
    const coilGap = 37 * (1 - phase(34, 40))
    const probeGap = 68 * (1 - phase(42, 48))
    const arrive = (id: number, offset: number) =>
      between(loose(tall, id), target(id, offset), phase(20.5, 24.5))
    place(base, arrive(9, 0), baseAlpha, PIVOT[9])
    place(plate, arrive(6, 16 * (1 - phase(27, 31))), baseAlpha, PIVOT[6])
    place(coil, arrive(8, coilGap), baseAlpha, PIVOT[8])
    place(probe, arrive(7, headLift + probeGap), baseAlpha, PIVOT[7])
    setSpring(headLift, ease(probeGap, 5, 19))
    place(axis, carrier, phase(24, 26) * (1 - phase(46, 48)))
    // Reveal the assembled casing in section without driving the heater through its support.
    place(cutShell, carrier, cut)
    place(cutHandles, carrier, cut)
    place(
      pan,
      between(loose(tall, 3), target(3, lift), body),
      fade + phase(58, 59.5) * (1 - closing),
      51.5,
    )
    const lidGap = 22 * (1 - phase(84, 88))
    const gripGap = lidGap + 15 * (1 - phase(79, 83))
    const lidAlpha = fade + phase(77, 79) * (1 - closing)
    place(lid, between(loose(tall, 2), target(2, lidGap), body), lidAlpha, 18)
    place(grip, between(loose(tall, 1), target(1, gripGap), body), lidAlpha, 7)
    lens(right, ry, magnify, lift, headLift, probeGap, coilGap)
    const sx = carrier.x,
      sy = carrier.y + 82 * carrier.scale
    place(sample, carrier, magnify)
    link.style.opacity = String(magnify)
    setDrawingAttribute(
      linkPath,
      'd',
      tall
        ? `M${sx} ${sy + 17 * carrier.scale}V${cy + 80} M${sx} ${cy + 102}V${ry - 72}`
        : `M${sx + 17 * carrier.scale} ${sy}H${left + 114}L${right - 72} ${ry}`,
    )
    annotation.style.opacity = String(1 - phase(0, 1.8))
    if (tall !== lastLayout) {
      lastLayout = tall
      stage.setAttribute('viewBox', `0 0 ${width} ${height}`)
      looseLeader.firstElementChild!.setAttribute(
        'd',
        tall
          ? 'M117 30L139 41 M47 21L52 33'
          : 'M179 35L193 44 M103 27V36 M275 141L281 134 M269 195V185 M289 36H271 M289 82H271 M136 166H129',
      )
      names.forEach((name, i) => {
        const [x, y] = (tall ? STACK_LABELS : LABELS)[i + 1]
        place(name, at(x, y))
      })
    }
    const title = (label: SVGGElement, x: number, y: number, words: string) => {
      if (label.textContent !== words) label.firstElementChild!.textContent = words
      place(label, at(x, y + 96), intro * (1 - closing))
    }
    title(
      leftTitle,
      left,
      cy,
      p < 23 ? '主视图 · 正面看' : p < 51 ? '锅底组件 · 剖开看' : '剖视图 · 从中间切开',
    )
    title(
      rightTitle,
      right,
      ry,
      p < 23
        ? '俯视图 · 从上往下看'
        : p < 34
          ? '发热盘 · 从上往下看'
          : p < 78
            ? '锅底放大'
            : '俯视图 · 从上往下看',
    )
    if (active !== lastActive) {
      lastActive = active
      for (const el of pieces) {
        el.classList.toggle('engaged', active.includes(Number(el.dataset.piece)))
      }
    }
    // Match the two existing outlines exactly before making room for the front view.
    final.style.opacity = String(closing)
    if (!closing) return
    const k = tall ? 0.81 : 0.85
    const size = move(1.1, k, spread)
    section(
      move(left, tall ? 150 : 84, spread),
      move(cy + 3.5, tall ? 57 : 98, spread),
      size,
      move(92.5, tall ? 62 : 82, spread),
    )
    top(
      move(right, tall ? 150 : 417, spread),
      move(ry + 1.1, tall ? 326 : 98, spread),
      size,
      move(94.9, tall ? 77 : 82, spread),
    )
    front(tall ? 150 : 251, tall ? 188 : 98, k, tall ? 67 : 82, phase(94, 97))
    final.style.setProperty('--slice', String(phase(90, 91) * (1 - phase(94, 96))))
    final.style.setProperty('--screw', String(phase(97, 98)))
    final.classList.toggle('compare', p >= 94)
  }
}
