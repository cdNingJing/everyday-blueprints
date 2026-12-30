import { callout, type Point } from '../src/drawing-ink'

export interface MouseDrawings {
  art: (id: number, body?: string) => string
  plan: (...ids: number[]) => string
  groupAt: (x: number, y: number, k: number, body: string) => string
  note: (x: number, y: number, text: string) => string
  keySection: (tall: boolean) => string
  wheelDiagram: () => string
}

// Keep the leaders in paper space so that all labels have the same size.
// The geometry and leader targets share each part's original plan coordinates.
function cluster(tall: boolean, x: number, y: number, k: number, draw: MouseDrawings) {
  const { groupAt } = draw
  function tag(
    id: number,
    p: Point,
    dx: number,
    dy: number,
    text: string,
    anchor: 'start' | 'middle' | 'end' = dx > 0 ? 'end' : 'start',
  ) {
    const target: Point = [x + k * p[0], y + k * p[1]]
    const name = text ? id + ' ' + text : String(id)
    return `<g class="part-tag" data-part="${id}">${callout(target, x + dx, y + dy, name, anchor, false, { clearance: tall ? 12 : 10 })}</g>`
  }
  return { tag, place: (body: string) => groupAt(x, y, k, body) }
}

function shellParts(tall: boolean, draw: MouseDrawings) {
  const { groupAt, plan, note } = draw
  const x = tall ? 75 : 53,
    y = tall ? 223 : 111
  const k = tall ? 0.9 : 1.3
  const edge = tall ? 65 : 45,
    top = tall ? -57 : -94,
    lower = tall ? 65 : 97
  const { place, tag } = cluster(tall, x, y, k, draw)
  return (
    place(`
    <path class="mb-guide" d="M-20-32V10M20-32V10"/>
    ${groupAt(-4, -8, 1, plan(22))}
    ${groupAt(4, -8, 1, plan(23))}
    ${groupAt(0, 3, 1, plan(21))}
    ${groupAt(0, 14, 1, plan(24))}
    <g class="mb-plan" pointer-events="none">
      <rect x="-22.5" y="-43" width="5" height="4" rx=".5" stroke-dasharray="1 1" class="mb-line"/>
      <rect x="17.5" y="-43" width="5" height="4" rx=".5" stroke-dasharray="1 1" class="mb-line"/>
    </g>`) +
    tag(22, [-20, -41], -edge, top, '左键板') +
    tag(23, [20, -41], edge, top, '右键板') +
    tag(24, [-13, 38], -edge, lower, '掌托盖') +
    note(x, tall ? 303 : 229, '按键与掌托')
  )
}

function bedParts(tall: boolean, draw: MouseDrawings) {
  const { plan, groupAt, note } = draw
  const x = tall ? 75 : 151,
    y = tall ? 69 : 111
  const k = tall ? 0.89 : 1.27
  const edge = tall ? 65 : 46,
    top = tall ? -56 : -94,
    lower = tall ? 65 : 97
  const { tag, place } = cluster(tall, x, y, k, draw)
  return (
    place(`
    ${plan(1)}
    <g class="mb-seat" pointer-events="none">
      <path d="M-21-38H-12V-40H12V-38H21L22-36V1H15V4H-12V1H-22V-36Z" class="mb-guide"/>
      <path class="mb-guide" d="M-15-54V-39M15-54V-39M-15 53V39M15 53V39"/>
    </g>
    ${groupAt(0, -16, 1, plan(2))}
    ${groupAt(0, 16, 1, plan(3))}
    ${plan(12, 16, 17, 18)}
  `) +
    tag(2, [11, -58], edge, top, '前脚贴') +
    tag(3, [11, 58], edge, lower, '后脚贴') +
    tag(12, [0, -11], -edge, top, '透镜') +
    tag(16, [-24.5, 20], tall ? -edge : -52, 33, '') +
    tag(17, [25.5, 20], tall ? edge : 52, 33, '') +
    tag(18, [-7, 21], -edge, lower, '电池') +
    note(x, tall ? 149 : 229, '底盘与供电')
  )
}

function boardParts(tall: boolean, draw: MouseDrawings) {
  const { plan, groupAt, note } = draw
  const x = tall ? 225 : 260,
    y = tall ? 88 : 144
  const k = tall ? 1.36 : 2.08
  const edge = tall ? 65 : 58,
    top = tall ? -75 : -127
  const { place, tag } = cluster(tall, x, y, k, draw)
  return (
    place(`
    ${plan(4, 5, 6, 7, 8, 9, 10, 11)}
    <path d="M-19-5V6M19-5V6M-7-29.5H9.5" class="mb-guide"/>
    <g class="mb-wheel-seat" pointer-events="none">
      <path d="M-7-30.4H9.5V-28.6H-7Z" fill="#efb78e" stroke="#c23d0c" stroke-width=".4"/>
      <rect x="-3.35" y="-39" width="6.7" height="19" rx="1.3" fill="#ffdfc8" stroke="#c23d0c" stroke-width=".6"/>
      <path d="M0-38V-21" stroke="#c23d0c" stroke-width="4.8" stroke-linecap="butt" stroke-dasharray=".3 1.3"/>
    </g>
    ${groupAt(0, tall ? 18 : 24, 1, plan(19, 20))}
  `) +
    tag(7, [-16, -33], -edge, tall ? top : top + 21, '左微动') +
    tag(9, [16, -33], edge, tall ? top : top + 21, '右微动') +
    tag(10, [-7, -30], tall ? -11 : -20, top, tall ? '' : '编码器', 'middle') +
    tag(8, [9.5, -30], tall ? 11 : 21, top, tall ? '' : '中键', 'middle') +
    tag(6, [-12.5, -7], -edge, tall ? -5 : 24, '蓝牙') +
    tag(11, [11, -9], edge, tall ? -5 : 24, '电源') +
    tag(19, [-19, tall ? 13 : 19], -edge, tall ? 46 : 64, '左螺钉') +
    tag(20, [19, tall ? 13 : 19], edge, tall ? 46 : 64, '右螺钉') +
    tag(5, [0, -10], 0, tall ? 31 : 46, '传感器', 'middle') +
    note(x, tall ? 149 : 229, '微动与电路板')
  )
}

function wheelParts(tall: boolean, draw: MouseDrawings) {
  const x = tall ? 225 : 405,
    y = tall ? 223 : 175
  const edge = tall ? 65 : 81
  const { place, tag } = cluster(tall, x, y, tall ? 1.48 : 1.32, draw)
  return (
    place(
      '<g class="mb-wheel"><path class="mb-guide" d="M-38 0H38M0-33V35"/>' +
        draw.wheelDiagram() +
        '</g>',
    ) +
    tag(15, [-18, -17], -edge, tall ? -52 : -37, '轮套') +
    tag(14, [14, -12], edge, tall ? -43 : -27, '轮毂') +
    tag(13, [0, 0], edge, tall ? 59 : 43, '轮轴') +
    draw.note(x, tall ? 303 : 229, '滚轮侧面 · 放大')
  )
}

type JointDrawing = Pick<MouseDrawings, 'art' | 'groupAt' | 'note'>

// The four sections keep stable anchors while scrolling. Labels remain in paper space.
function station(tall: boolean, draw: JointDrawing, index: number, name: string) {
  const x = tall ? 150 : 125 + 250 * (index % 2)
  const y = tall ? 47 + 107 * index : 54 + 120 * Math.floor(index / 2)
  const k = tall ? 1.27 : 1.39
  function label(id: number, at: Point, dx: number, dy: number, txt: string) {
    const point: Point = [x + at[0] * k, y + at[1] * k]
    return `<g data-part="${id}" class="mb-local-label">${callout(point, x + dx, y + dy, id + ' ' + txt, dx < 0 ? 'start' : 'end', false, { clearance: tall ? 12 : 10 })}</g>`
  }
  return {
    label,
    art: draw.art,
    axis: tall ? 139 : 112,
    top: tall ? -32 : -37,
    lower: tall ? 36 : 39,
    local: (body: string) => draw.groupAt(x, y, k, `<g class="mb-plan">${body}</g>`),
    detail: (body: string, title: string) =>
      `<g class="mb-${name}">${body}${draw.note(x, y + (tall ? 53 : 58), title)}</g>`,
  }
}

function optics(tall: boolean, draw: JointDrawing) {
  const { local, detail, label, art, axis, top, lower } = station(tall, draw, 0, 'optical')
  return detail(
    local(`
    <path class="mb-guide" d="M0-30V30"/>
    ${art(1, '<path d="M-50 14H-15V19H-50ZM50 14H15V19H50Z" fill="url(#mb-joint-plastic)"/>')}
    ${art(
      4,
      `
      <path d="M-50-11H-8V-7H-50ZM50-11H8V-7H50Z" fill="#b3e4da"/>
      <path d="M-49-10H-8M49-10H8" class="mb-track"/>
    `,
    )}
    ${art(
      5,
      `
      <rect x="-19" y="-24" width="38" height="13" rx="1" class="mb-ink"/>
      <rect x="-7" y="-14" width="14" height="3" fill="#fcb986"/>
      <path class="mb-metal" d="M-15-15H-12V-4H-15ZM15-15H12V-4H15Z"/>
    `,
    )}
    ${art(
      12,
      `
      <path d="M-22-7H-18V1H-10Q0-7 10 1H18V-7H22V14H18V5H10Q0 13-10 5H-18V14H-22Z" fill="#abe1de"/>
    `,
    )}
    <path d="M0 27L-9 3L0-11L9 3Z" fill="#c3eadf" stroke="#248c88" opacity=".7" pointer-events="none"/>
    <path d="M-40 27H40" class="mb-line"/><circle r="1.8" cy="27" class="mb-signal"/>
  `) +
      label(5, [-10, -19], -axis, top, '传感器') +
      label(4, [31, -9], axis, top, '电路板') +
      label(12, [-7, 3], -axis, lower, '透镜') +
      label(1, [15, 16], axis, lower, '底盘开口'),
    '光路剖面 · 放大',
  )
}

function contacts(tall: boolean, draw: JointDrawing) {
  const { local, detail, label, art, axis, top, lower } = station(tall, draw, 1, 'contacts')
  return detail(
    local(`
    ${art(
      1,
      `
      <path d="M-58-16H-54V16H-29V13H-24V16H26V13H31V16H54V-16H58V20H-58Z" fill="url(#mb-joint-plastic)"/>
    `,
    )}
    ${art(
      16,
      `
      <path d="M-54-12H-52V12H-54Z" class="mb-metal"/>
      <path d="M-52 0Q-52-16-50-6L-48 6Q-46.5 13-46.5 5V-6Q-46.5-12-45-6L-43 6Q-41.5 13-41.5 5V-6Q-41.5-12-40-6L-38.5 5Q-37 13-37 0"
        fill="none" stroke-width="1.1"/>
    `,
    )}
    ${art(
      17,
      `
      <path d="M54-12H51L47-3V3L52 12H54L49 3V-3Z" class="mb-brass"/>
    `,
    )}
    ${art(
      18,
      `
      <rect x="-37" y="-9" width="4" height="18" rx=".8" class="mb-metal"/>
      <rect x="41" y="-5" width="6" height="10" rx=".9" class="mb-metal"/>
      <rect x="-35" y="-13" width="78" height="26" rx="2" class="mb-case"/>
      <path d="M-31-13H20V13H-31Z" fill="#94d4c5"/>
      <path d="M20-13H39V13H20Z" class="mb-brass"/>
      <path d="M-26 0H-19M26 0H33M29.5-3.5V3.5" stroke-width="1.1"/>
      <path d="M-26-10H17M-26 10H17" class="mb-line"/>
    `,
    )}
  `) +
      label(16, [-46.1, -9], -axis, top, '负极弹簧') +
      label(17, [48, -2], axis, top, '正极触片') +
      label(18, [-22, 11], -axis, lower, '电池') +
      label(1, [34, 18], axis, lower, '电池仓'),
    '电池两端 · 放大',
  )
}

// Each screw passes freely through the board and engages the boss in the chassis.
function fasteners(tall: boolean, draw: JointDrawing) {
  const { local, detail, label, art, axis, top, lower } = station(tall, draw, 2, 'fasteners')
  const screw = (id: number, cx: number) =>
    draw.groupAt(
      cx,
      0,
      1,
      `
    <path d="M0-27V28" class="mb-guide"/>
    ${art(
      1,
      `
      <path d="M-13 21V-1H-5V18H5V-1H13V21" fill="url(#mb-joint-plastic)"/>
      <path d="M-13 21H-19L-13 13M13 21H19L13 13" class="mb-line"/>
    `,
    )}
    ${art(
      id,
      `
      <path class="mb-metal" d="M-11-8V-12Q-11-17-2-17V-12H2V-17Q11-17 11-12V-8Z"/>
      <path class="mb-metal" d="M-5-8H5V13L0 16L-5 13Z"/>
      <path stroke-width=".45" d="M-4-8V12M4-8V12M-5-4L5-6M-5-1L5-3M-5 2L5 0M-5 5L5 3M-5 8L5 6M-5 11L5 9M-4 13L5 12"/>
    `,
    )}
  `,
    )
  return detail(
    local(`
    ${art(1, '<path d="M-53 21H53V26H-53Z" fill="url(#mb-joint-plastic)"/>')}
    ${art(
      4,
      `
      <path fill="#b3e4da" d="M-52-8H-36V-1H-52ZM-22-8H22V-1H-22ZM36-8H52V-1H36Z"/>
      <path d="M-51-6H-37M-51-3H-37M-21-6H21M-21-3H21M37-6H51M37-3H51" class="mb-track"/>
    `,
    )}
    ${screw(19, -29)}${screw(20, 29)}
  `) +
      label(19, [-35, -13], -axis, top, '左固定螺钉') +
      label(20, [35, -13], axis, top, '右固定螺钉') +
      label(4, [-48, -5], -axis, lower, '电路板') +
      label(1, [39, 12], axis, lower, '螺柱'),
    '电路板固定 · 剖面放大',
  )
}

function axle(tall: boolean, draw: JointDrawing) {
  const { local, detail, label, art, axis, top, lower } = station(tall, draw, 3, 'axle')
  return detail(
    local(`
    <path class="mb-guide" d="M-60-4H61M0-30V28"/>
    ${art(
      4,
      `
      <path d="M-53 19H53V23H-53Z" fill="#b3e4da"/>
      <path d="M-52 21H52" class="mb-track"/>
    `,
    )}
    ${art(
      10,
      `
      <path d="M-42-19H-23V19H-42Z" class="mb-metal"/>
      <path d="M-39-19V19M-27-19V19M-42-12H-23M-42 5H-23" class="mb-line"/>
      <path d="M-38-9H-23V1H-38Z" class="mb-case"/>
      <path d="M-37 19V26M-31 19V26M-25 19V26"/>
    `,
    )}
    ${art(
      8,
      `
      <path d="M30-1H40V5H30Z" class="mb-signal"/>
      <rect x="24" y="5" width="22" height="14" rx="1" class="mb-metal"/>
      <path d="M24 9H46M26 17H44M29 19V26M41 19V26" class="mb-line"/>
    `,
    )}
    ${art(
      14,
      `
      <path d="M-10-21H10V13H-10Z" class="mb-metal"/>
      <path d="M-8-19H8V-10H-8ZM-8 11H8V2H-8Z" class="mb-case"/>
    `,
    )}
    ${art(
      15,
      `
      <path class="mb-ink" d="M-11-21V-24Q0-26 11-24V-21ZM-11 13V16Q0 18 11 16V13Z"/>
      <path d="M-8-23H8M-8 15H8" stroke="#b9d3d6" stroke-dasharray=".8 1.8" stroke-width="2"/>
    `,
    )}
    ${art(
      13,
      `
      <path d="M-34-7H40V-1H-34Z" class="mb-brass"/>
      <path d="M-33-5H-21" class="mb-line"/>
    `,
    )}
  `) +
      label(10, [-30, -13], -axis, top, '编码器') +
      label(13, [24, -4], axis, top, '轮轴') +
      label(14, [-9, 5], -axis, lower, '轮毂') +
      label(8, [34, 9], axis, lower, '中键微动'),
    '滚轮与开关 · 正面剖视',
  )
}

export function mouseJointsSheet(tall: boolean, draw: JointDrawing) {
  return (
    `<defs>
    <pattern id="mb-joint-plastic" width="3.5" height="3.5" patternUnits="userSpaceOnUse">
      <rect width="3.5" height="3.5" fill="#f5f9fa" stroke="none"/>
      <path d="M0 3.5L3.5 0" stroke="#95a7b1" stroke-width=".35"/>
    </pattern>
  </defs>` +
    optics(tall, draw) +
    contacts(tall, draw) +
    fasteners(tall, draw) +
    axle(tall, draw)
  )
}

export function mousePartsSheet(tall: boolean, draw: MouseDrawings) {
  return (
    `<style>
    #board .mb-local-label text {pointer-events:bounding-box}
    #board .mb-local-label path {pointer-events:stroke}
    #board .mb-wheel .picked[data-part="15"] circle:first-child {stroke-width:8}
    #board .mb-wheel .picked[data-part="15"] circle:last-child {stroke:#f9cfb9;stroke-width:4}
    #board .mb-wheel-seat {opacity:.4}
    #board:has(.picked:is([data-part="13"],[data-part="14"],[data-part="15"])) .mb-wheel-seat {
      opacity:1
    }
    #board:has(.picked:is([data-part="4"],[data-part="19"],[data-part="20"])) .mb-seat path:first-child {
      stroke:#c23d0c;stroke-width:.86;fill:#ffdfc8;fill-opacity:.48
    }
    </style>` +
    '<g class="mb-fit-labels">' +
    shellParts(tall, draw) +
    bedParts(tall, draw) +
    boardParts(tall, draw) +
    wheelParts(tall, draw) +
    draw.keySection(tall) +
    '</g>'
  )
}
