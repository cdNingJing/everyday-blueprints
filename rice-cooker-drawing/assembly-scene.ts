import {
  at,
  between,
  caption,
  copyHatches,
  copyPiece,
  ease,
  group,
  handlePair,
  leader,
  place,
  spring,
} from './assembly-ink'
import { HEAD_TRAVEL, PAN_TRAVEL } from './pot-geometry'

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
  const label = caption(container, name)
  return (x: number, y: number, k: number, dy: number) => {
    place(drawing, at(x, y, k), 1, view === 'top' ? 1 : 55)
    place(label, at(x, y + dy))
  }
}
function createLens(sheet: SVGSVGElement, stage: SVGSVGElement) {
  const lens = group(stage, 'magnifier')
  const clipped = group(lens, 'crop')
  clipped.setAttribute('clip-path', 'url(#lens)')
  const drawing = group(clipped, 'enlarged')
  const parts = [3, 6, 9, 7, 8].map((id) => copyPiece(sheet, drawing, 'detail', id))
  const [pan, , , head, coil] = parts
  const springShape = spring(coil, true)
  const k = 72 / 17
  drawing.setAttribute('transform', `scale(${k}) translate(0 -82)`)
  group(lens, 'rim', '<circle r="72"/>')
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
    place(pan, at(0, -panLift))
    place(head, at(0, -headLift - headGap))
    place(coil, at(0, -springGap))
    const springY = springShape(headLift)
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
  const lens = createLens(sheet, stage)
  const sample = group(stage, 'sample', '<circle r="17" cy="82"/>')
  const link = group(stage, 'link', '<path/>')
  const annotation = group(stage, 'loose-names')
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
  copyHatches(sheet, stage)

  return (p: number) => {
    const w = stage.clientWidth,
      h = stage.clientHeight
    if (!w || !h) return
    const tall = h > w * 0.91
    const width = tall ? 300 : 502,
      height = tall ? 408 : 212
    stage.setAttribute('viewBox', `0 0 ${width} ${height}`)
    const scale = Math.min(w / width, h / height)
    stage.style.setProperty('--legend', Math.min(tall ? 11 : 8.8, Math.max(5.5, 14 / scale)) + 'px')
    const left = tall ? 150 : 119,
      right = tall ? 150 : 377
    const cy = tall ? 95 : 100,
      ry = tall ? 300 : 100
    const phase = (a: number, b: number) => ease(p, a, b)
    const intro = phase(2, 6)
    const fade = 1 - phase(2, 4.6)
    const external = 1 - phase(21, 23.5)
    const bottom = phase(23, 25.8)
    const body = phase(50, 57)
    const closing = phase(90, 94)
    const finished = phase(94, 97)
    const cut = phase(51, 54) * (1 - closing)
    const planAlpha = phase(4, 7) * (1 - phase(20.8, 22.5)) + phase(77, 80) * (1 - closing)
    const magnify = phase(33, 36) * (1 - phase(76, 79))
    const lift =
      61 -
      (61 - PAN_TRAVEL) * phase(59, 64) -
      (PAN_TRAVEL - HEAD_TRAVEL) * phase(64, 68) -
      HEAD_TRAVEL * phase(70, 76)
    const headLift = Math.min(HEAD_TRAVEL, lift)
    const open = phase(54, 59) * (1 - phase(61, 65))
    const focus = at(left, cy - 57 + 16 * open, 1.1 - 0.12 * open)
    const casing = at(left, cy - 82 + 19 * phase(14, 20), 1.12)
    const mount = (y: number) => at(casing.x, casing.y + y * casing.scale, casing.scale)
    const handleGap = 16 * (1 - phase(7, 11))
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

    // The base carries the plate. The spring and thermostat share its centre line.
    const descend = phase(42, 48) * (1 - phase(50, 57))
    const carrier = between(at(left, cy + 64 - 46 * descend - 101 * 1.58, 1.58), focus, body)
    const target = (id: number, gap = 0) =>
      at(carrier.x, carrier.y + (PIVOT[id] - gap) * carrier.scale, carrier.scale)
    const baseAlpha = (fade + bottom) * (1 - closing)
    const coilGap = 37 * (1 - phase(34, 40))
    const probeGap = 68 * (1 - phase(42, 48))
    const arrive = (id: number, offset: number) =>
      between(loose(tall, id), target(id, offset), phase(22, 26))
    place(base, arrive(9, 0), baseAlpha, PIVOT[9])
    place(plate, arrive(6, 16 * (1 - phase(27, 31))), baseAlpha, PIVOT[6])
    place(coil, arrive(8, coilGap), baseAlpha, PIVOT[8])
    place(probe, arrive(7, headLift + probeGap), baseAlpha, PIVOT[7])
    setSpring(headLift)
    const bodyPose = at(left, focus.y - 39 * (1 - body), focus.scale)
    place(cutShell, bodyPose, cut)
    place(cutHandles, bodyPose, cut)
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
    link
      .querySelector('path')!
      .setAttribute(
        'd',
        tall
          ? `M${sx} ${sy + 17 * carrier.scale}V${ry - 72}`
          : `M${sx + 17 * carrier.scale} ${sy}H${left + 114}L${right - 72} ${ry}`,
      )
    annotation.style.opacity = String(fade)
    names.forEach((name, i) => {
      const [x, y] = (tall ? STACK_LABELS : LABELS)[i + 1]
      place(name, at(x, y))
    })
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
    const active =
      p < 3
        ? []
        : p < 7
          ? [5]
          : p < 14
            ? [4]
            : p < 23
              ? [10]
              : p < 27
                ? [9]
                : p < 34
                  ? [6]
                  : p < 42
                    ? [8]
                    : p < 51
                      ? [7]
                      : p < 58
                        ? [5, 9]
                        : p < 68
                          ? [3]
                          : p < 76
                            ? [3, 7, 8]
                            : p < 78
                              ? [3, 6]
                              : p < 83
                                ? [1]
                                : [1, 2]
    for (const el of stage.querySelectorAll<SVGGElement>('[data-piece]')) {
      el.classList.toggle('engaged', active.includes(Number(el.dataset.piece)))
    }
    final.style.opacity = String(phase(90, 94))
    final.style.visibility = p <= 90 ? 'hidden' : 'visible'
    const k = tall ? 0.81 : 0.85
    front(tall ? 150 : 87, tall ? 57 : 98, k, tall ? 65 : 82)
    top(tall ? 150 : 255, tall ? 192 : 98, k, tall ? 70 : 82)
    section(tall ? 150 : 416, tall ? 335 : 98, k, tall ? 62 : 82)
    final.classList.toggle('compare', finished > 0)
  }
}
