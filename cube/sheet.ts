import { callout, label, type Point } from '../src/drawing-ink'
import { assembledCube, axonDefs, looseBlock, project } from './axon'
import { defs, mechanism, makeAxle, makeCenter, setGroupPosition } from './mechanism'

function tag(id: number, at: Point, x: number, y: number, name: string, right = false) {
  return `<g class="part-tag" data-part="${id}">${callout(at, x, y, id + ' ' + name, right ? 'end' : 'start', false, { clearance: 12 })}</g>`
}

function footDetail(corner: boolean, x: number, y: number, tall: boolean) {
  const id = corner ? 7 : 6
  const k = tall ? 0.87 : 0.84
  const title = corner ? '角块卡脚' : '棱块弯脚'
  const foot: Point = corner ? [43, 29] : [-43, 18]
  const point: Point = [x + k * foot[0], y + k * foot[1]]
  const tx = corner ? x - (tall ? 38 : 46) : x + (tall ? 45 : 55)
  return (
    `<g class="cube-detail" data-part="${id}" transform="translate(${x} ${y}) scale(${k})">${looseBlock(corner)}</g>` +
    tag(id, point, tx, y + (tall ? 46 : 40), title, !corner)
  )
}

function assembledView(tall: boolean) {
  const x = tall ? 85 : 105,
    y = tall ? 86 : 109,
    scale = tall ? 0.708 : 0.894
  const anchor = (u: number, v: number, w: number): Point => {
    const [a, b] = project([u, v, w])
    return [x + a * scale, y + b * scale]
  }
  return (
    `<g id="cube-axon" transform="translate(${x} ${y}) scale(${scale})">${assembledCube()}</g>` +
    tag(6, anchor(0, 42, 63), tall ? 7 : 10, tall ? 17 : 19, '棱块 ×12') +
    tag(7, anchor(63, -42, 42), tall ? 168 : 192, tall ? 17 : 19, '角块 ×8', true) +
    tag(2, anchor(0, 63, 0), tall ? 7 : 10, tall ? 161 : 204, '中心块 ×6') +
    label(x, tall ? 179 : 230, '整机轴测图')
  )
}

function middleSection(tall: boolean) {
  const x = tall ? 150 : 291,
    y = tall ? 250 : 71,
    s = tall ? 0.9 : 0.87
  const pos = (dx: number, dy: number): Point => [x + s * dx, y + s * dy]
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">${mechanism}</g>` +
    tag(1, pos(-5, 0), tall ? 9 : 199, y - 18, '轴架') +
    tag(6, pos(-17, -23), tall ? 9 : 199, y - 54, '棱块') +
    tag(3, pos(5, -43), tall ? 292 : 377, y - 52, '弹簧', true) +
    tag(4, pos(52, 0), tall ? 292 : 377, y - 22, '螺钉', true) +
    tag(5, pos(-14, 59), tall ? 9 : 199, y + 60, '中心盖') +
    tag(8, pos(5, 49), tall ? 292 : 377, y + 60, '垫片', true) +
    label(x, tall ? 321 : 140, '中间层剖面')
  )
}

function centerStack(svg: SVGSVGElement, tall: boolean) {
  const origin = tall ? 37 : 237,
    y = tall ? 374 : 191
  const scale = 1.32
  const spread = [
    ['housing', 10],
    ['spring', 44],
    ['washer', 61],
    ['screw', 110],
    ['cap', 126],
  ] as const
  const coords = (d: number, h: number): Point => [origin + scale * d, y + scale * h]
  const lane = tall ? 10 : 211
  const end = tall ? 291 : 490
  svg.insertAdjacentHTML(
    'beforeend',
    `
 <g transform="translate(${origin} ${y}) scale(${scale})" stroke="#1e3444" stroke-width=".64">
 <path d="M-18 0H195" class="axis" opacity=".68"/>
 <g id="center-stack" transform="rotate(90)">
 ${makeAxle()}${makeCenter(1, true)}</g></g>` +
      tag(1, coords(13, 4), lane, y + 46, '轴架') +
      tag(2, coords(49, -18), origin + 33, y - 33, '中心块') +
      tag(3, coords(85, 5), origin + 90, y + 46, '弹簧') +
      tag(8, coords(110, -4.8), origin + 122, y - 25, '垫片') +
      tag(4, coords(149, 0), end - 35, y + 46, '调节螺钉', true) +
      tag(5, coords(183, -15), end, y - 33, '中心盖', true),
  )
  const stack = svg.querySelector('#center-stack')!
  for (const [cls, distance] of spread)
    setGroupPosition(stack.querySelector('.' + cls)!, 0, -distance)
}

function detailViews(tall: boolean) {
  const x = tall ? 235 : 438
  const y = tall ? 148 : 136
  const k = tall ? 1.87 : 1.78
  const pos = (u: number, v: number): Point => [x + k * u, y + k * v]
  const top = tall ? 18 : 12
  const margin = tall ? 55 : 53
  // The same cut profiles are used in the fitted joint and the exploded stack.
  return `<style>
    #board .cube-joint { display:none }
    #board:has(#center-stack .picked) .cube-joint { display:inline }
    #board:has(#center-stack .picked) .cube-feet { display:none }
    #board .picked, #board:has(.cap.picked) .cube-piece[data-part="2"] {
      --cube-tile:var(--highlight); --cube-line:#c23d0c; --cube-weight:1.75;
    }
    </style>
    <g class="cube-feet">
      ${footDetail(false, tall ? 244 : 437, tall ? 39 : 31, tall)}
      ${footDetail(true, tall ? 225 : 432, tall ? 120 : 103, tall)}
    </g>
    <g class="cube-joint">
      <clipPath id="axle-detail"><rect x="-23" y="-65" width="46" height="55"/></clipPath>
      <g transform="translate(${x} ${y}) scale(${k})" stroke="#1e3444" stroke-width=".64">
        <g clip-path="url(#axle-detail)">${makeAxle()}${makeCenter(1)}</g>
        <path d="M0 -66V-8" class="axis" opacity=".6"/>
      </g>
      ${tag(5, pos(-15.4, -55), x - margin, top, '卡扣')}
      ${tag(2, pos(17.9, -54.5), x + margin, top, '凹槽', true)}
      ${label(x, tall ? 149 : 140, '中心块装配剖面')}
    </g>`
}

export function mountSheet(svg: SVGSVGElement) {
  let previous: boolean | undefined
  return (_p: number, tall: boolean) => {
    if (previous === tall) return
    previous = tall
    svg.innerHTML =
      defs + axonDefs() + assembledView(tall) + middleSection(tall) + detailViews(tall)
    centerStack(svg, tall)
  }
}
