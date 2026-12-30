import { callout, label, path, type Point } from '../src/drawing-ink'
import { assembledCube, axonDefs, looseBlock, project } from './axon'
import { defs, mechanism, makeAxle, makeCenter, makeFace, setGroupPosition } from './mechanism'

// Symbols in the axonometric drawing inherit these variables from each piece.
const selection = `<style>
  #board .picked {
    --cube-tile:var(--highlight);
    --cube-line:#c23d0c;
    --cube-weight:1.75;
  }
  #board .picked.cube-piece > path { fill:#182e3c; stroke:#182e3c }
  #board [data-view] .picked > rect:first-child { fill:#1e3444; stroke:#1e3444 }
  #board [data-view] .picked > path { stroke:none }
  #board .part-tag text { paint-order:stroke; stroke:white; stroke-width:2.3 }
  @media (max-width: 345px) {
    #board #plate-stage text { font-size:calc(var(--legend) * 1.13) }
  }
</style>`

function tag(id: number, at: Point, x: number, y: number, name: string, right = false) {
  return `<g class="part-tag" data-part="${id}">${callout(at, x, y, name, right ? 'end' : 'start', false, { clearance: 12 })}</g>`
}

function assembledView(tall: boolean) {
  const x = tall ? 150 : 118
  const y = tall ? 83 : 111
  const scale = tall ? 0.77 : 1.025
  const anchor = (u: number, v: number, w: number): Point => {
    const [a, b] = project([u, v, w])
    return [x + a * scale, y + b * scale]
  }
  return (
    `<g id="cube-axon" transform="translate(${x} ${y}) scale(${scale})">${assembledCube()}</g>` +
    tag(6, anchor(0, 42, 63), 12, tall ? 23 : 19, '棱块 ×12') +
    tag(7, anchor(63, -42, 42), tall ? 288 : 227, tall ? 23 : 19, '角块 ×8', true) +
    tag(2, anchor(0, 63, 0), 12, tall ? 148 : 205, '中心块 ×6') +
    label(x, tall ? 176 : 230, '整机轴测图')
  )
}

// First-angle projection. The left elevation goes to the right of the front
// elevation. The 45° line transfers the depth from the plan to that elevation.
function exteriorViews(tall: boolean) {
  const x = tall ? 92 : 306
  const y = tall ? 249 : 62
  const pitch = tall ? 116 : 115
  const side = tall ? 88 : 89
  const half = side / 2
  const edge = pitch - half
  const far = pitch + half
  const guide = [-half, -side / 6, side / 6, half]
    .map(
      (d) =>
        `M${half + 2} ${d} H${edge - 2} M${d} ${half + 2} V${edge - 2}
     M${half + 2} ${pitch + d} H${pitch + d} V${half + 2}`,
    )
    .join(' ')
  const view = (name: string, dx: number, dy: number, color: string) =>
    `<g data-view="${name}" transform="translate(${dx} ${dy}) scale(${side / 126})">${makeFace(color)}</g>`
  const captionY = -half - (tall ? 7 : 6)
  return `<g transform="translate(${x} ${y})">
    <g pointer-events="none">
      ${path(guide, 'none', '#b4c5cb', 0.41)}
      ${path(`M${edge - 5} ${edge - 5} L${far + 5} ${far + 5}`, 'none', '#93aab3', 0.54)}
    </g>
    ${view('front', 0, 0, '#de5b43')}
    ${view('left', pitch, 0, '#38a18a')}
    ${view('top', 0, pitch, '#fffef8')}
    ${label(0, captionY, '主视图 · 从正面看')}
    ${label(pitch, captionY, '左视图 · 从左侧看')}
    ${label(0, far + (tall ? 13 : 12), '俯视图 · 从上方看')}
  </g>`
}

export function mountExterior(svg: SVGSVGElement) {
  let previous: boolean | undefined
  return (_p: number, tall: boolean) => {
    if (previous === tall) return
    previous = tall
    svg.innerHTML = selection + axonDefs() + assembledView(tall) + exteriorViews(tall)
  }
}

function middleSection(tall: boolean) {
  const x = tall ? 77 : 101
  const y = tall ? 75 : 68
  const s = tall ? 1.01 : 0.89
  const pos = (dx: number, dy: number): Point => [x + s * dx, y + s * dy]
  const leaders = tall
    ? ''
    : tag(1, pos(-5, 0), 9, y - 17, '1 轴架') +
      tag(6, pos(-17, -23), 9, y - 50, '6 棱块') +
      tag(3, pos(5, -43), 189, y - 50, '3 弹簧', true) +
      tag(4, pos(52, 0), 189, y - 15, '4 螺钉', true) +
      tag(5, pos(-14, 59), 9, y + 54, '5 中心盖') +
      tag(8, pos(5, 49), 189, y + 54, '8 垫片', true)
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">${mechanism}</g>` +
    leaders +
    label(x, tall ? 155 : 136, '中间层剖面')
  )
}

function centerJoint(tall: boolean) {
  const x = tall ? 222 : 251
  const y = tall ? 157 : 138
  const k = tall ? 2.03 : 1.79
  const pos = (u: number, v: number): Point => [x + k * u, y + k * v]
  const top = tall ? 14 : 10
  const margin = tall ? 63 : 52
  return `<g class="cube-joint">
    <clipPath id="axle-detail"><rect x="-23" y="-65" width="46" height="55"/></clipPath>
    <g transform="translate(${x} ${y}) scale(${k})" stroke="#1e3444" stroke-width=".64">
      <g clip-path="url(#axle-detail)">${makeAxle()}${makeCenter(1)}</g>
      <path d="M0 -66V-8" class="axis" opacity=".6"/>
    </g>
    ${tag(5, pos(-15.4, -55), x - margin, top, '卡扣')}
    ${tag(2, pos(17.9, -54.5), x + margin, top, '凹槽', true)}
    ${label(x, tall ? 155 : 136, '中心块装配剖面')}
  </g>`
}

function footDetail(corner: boolean, tall: boolean) {
  const id = corner ? 7 : 6
  const k = tall ? 1.39 : 1.05
  const x = corner ? (tall ? 201 : 435) : tall ? 99 : 364
  const y = tall ? 218 : 63
  const foot: Point = corner ? [43, 29] : [-43, 18]
  const point: Point = [x + k * foot[0], y + k * foot[1]]
  const tx = corner ? (tall ? 286 : 487) : tall ? 14 : 310
  return (
    `<g class="cube-detail" data-part="${id}" transform="translate(${x} ${y}) scale(${k})">
    ${looseBlock(corner)}</g>` +
    tag(id, point, tx, tall ? 298 : 136, corner ? '7 角块卡脚' : '6 棱块弯脚', corner)
  )
}

function centerStack(svg: SVGSVGElement, tall: boolean) {
  const origin = tall ? 38 : 55
  const y = tall ? 364 : 185
  const scale = tall ? 1.29 : 1.65
  const spread = [
    ['housing', tall ? 10 : 24],
    ['spring', tall ? 44 : 76],
    ['washer', tall ? 61 : 100],
    ['screw', tall ? 110 : 166],
    ['cap', tall ? 126 : 195],
  ] as const
  const coords = (i: number, d: number, h: number): Point => [
    origin + scale * (d + (i < 0 ? 0 : spread[i][1])),
    y + scale * h,
  ]
  const lowerLabelY = tall ? 412 : 232
  svg.insertAdjacentHTML(
    'beforeend',
    `
    <g transform="translate(${origin} ${y}) scale(${scale})" stroke="#1e3444" stroke-width=".64">
      <path d="M-30 0H${tall ? 195 : 267}" class="axis" opacity=".68"/>
      <g id="center-stack" transform="rotate(90)">
        ${makeAxle()}${makeCenter(1, true)}
      </g>
    </g>` +
      tag(1, coords(-1, -14, 5), 10, lowerLabelY, '1 轴架') +
      tag(2, coords(0, 41, -18), tall ? 71 : 95, tall ? 324 : 153, '2 中心块') +
      tag(3, coords(1, 41, 5), tall ? 128 : 223, lowerLabelY, '3 弹簧') +
      tag(8, coords(2, 49, -5), tall ? 155 : 281, tall ? 329 : 153, '8 垫片') +
      tag(4, coords(3, 39, 0), tall ? 255 : 401, lowerLabelY, '4 调节螺钉', true) +
      tag(5, coords(4, 55, -15), tall ? 291 : 415, tall ? 324 : 153, '5 中心盖', tall),
  )
  const stack = svg.querySelector('#center-stack')!
  for (const [cls, distance] of spread)
    setGroupPosition(stack.querySelector('.' + cls)!, 0, -distance)
}

export function mountSheet(svg: SVGSVGElement) {
  let previous: boolean | undefined
  return (_p: number, tall: boolean) => {
    if (previous === tall) return
    previous = tall
    svg.innerHTML =
      selection +
      defs +
      axonDefs() +
      middleSection(tall) +
      centerJoint(tall) +
      `<g class="cube-feet">${footDetail(false, tall)}${footDetail(true, tall)}</g>`
    centerStack(svg, tall)
  }
}
