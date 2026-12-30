import { callout, type Point } from '../src/drawing-ink'

export interface MouseDrawings {
  art: (id: number, body?: string) => string
  plan: (...ids: number[]) => string
  groupAt: (x: number, y: number, k: number, body: string) => string
  note: (x: number, y: number, text: string) => string
  keySection: (tall: boolean) => string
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

// A cut through the cover facing the same direction as the frame below it.
// The button regions stay joined at the rear of the magnetic cover.
function coverParts(tall: boolean, draw: MouseDrawings) {
  const x = tall ? 75 : 52
  const y = tall ? 73 : 108
  const shift = tall ? 65 : 45
  const { place, tag } = cluster(tall, x, y, tall ? 1.01 : 1.44, draw)
  return (
    place(draw.plan(22, 23, 24)) +
    tag(22, [-15, -35], -shift, tall ? -59 : -91, '左键区') +
    tag(23, [15, -35], shift, tall ? -59 : -91, '右键区') +
    tag(24, [-23, 7], -shift, tall ? 61 : 95, '上盖') +
    draw.note(x, tall ? 149 : 225, '磁吸上盖 · 透视')
  )
}

function innerCover(tall: boolean, draw: MouseDrawings) {
  const x = tall ? 225 : 148
  const y = tall ? 71 : 108
  const edge = tall ? 68 : 46
  const top = tall ? -57 : -91
  const lower = tall ? 63 : 100
  const { place, tag } = cluster(tall, x, y, tall ? 0.955 : 1.44, draw)
  // The through-holes in the inner cover leave the switch buttons and wheel exposed.
  return (
    place(draw.plan(7, 9, 10, 13, 14, 15, 16, 17, 21, 19, 18, 20)) +
    tag(21, [-18, -21], -edge, top, '内盖') +
    tag(21, [23, 7], edge, top, '吸合座') +
    tag(18, [-5, 21], -edge, lower, '电池') +
    tag(19, [0, 41], -4, tall ? 63 : 85, '螺钉', 'middle') +
    tag(20, [11, 27], edge, lower, '接收器') +
    draw.note(x, tall ? 149 : 225, '内盖与收纳槽')
  )
}

function baseParts(tall: boolean, draw: MouseDrawings) {
  const x = tall ? 56 : 241,
    y = tall ? 222 : 108
  const edge = tall ? 47 : 41,
    top = tall ? -57 : -91,
    lower = tall ? 65 : 95
  const { place, tag } = cluster(tall, x, y, tall ? 0.85 : 1.18, draw)
  return (
    place(`
      ${draw.plan(1, 12, 16, 17)}
      <g class="mb-plan">
        ${draw.art(11, '<rect x="-1.8" y="-14.42" width="4.8" height="6.84" rx="2.4" fill="#eff2f3" fill-opacity=".7" stroke="#384e54" stroke-width=".62" stroke-dasharray="1 .8"/>')}
      </g>
      <path class="mb-guide" d="M-13-55V-42M13-55V-42M-13 42V55M13 42V55"/>
      ${draw.groupAt(0, -17, 1, draw.plan(2))}
      ${draw.groupAt(0, 17, 1, draw.plan(3))}
    `) +
    tag(2, [9, -59], edge + 5, top, '前脚贴') +
    tag(3, [9, 59], edge + 5, lower, '后脚贴') +
    tag(12, [-10, 1], -edge, top, '透镜') +
    tag(11, [0.6, -11], tall ? 30 : 38, tall ? -35 : -68, '底部开关', 'start') +
    tag(16, [8.5, 1], tall ? 30 : 38, tall ? 15 : 31, '负簧', 'start') +
    tag(17, [-18, 40], -edge, lower, '正极片') +
    draw.art(1, draw.note(x, tall ? 303 : 225, '1 底壳与脚贴'))
  )
}

function exposedBoard(tall: boolean, draw: MouseDrawings) {
  const x = tall ? 197 : 363,
    y = tall ? 238 : 82
  const edge = tall ? 68 : 61,
    top = tall ? -73 : -65
  const { place, tag } = cluster(tall, x, y, tall ? 1.04 : 1.23, draw)
  return (
    place(draw.plan(4, 5, 6, 7, 8, 9, 10)) +
    tag(7, [-15, -35], -edge, top, tall ? '左微动' : '左键微动') +
    tag(9, [15, -35], tall ? 48 : 51, top, tall ? '右微动' : '右键微动') +
    tag(10, [-11, -26], tall ? -80 : -74, tall ? -24 : -15, '编码器') +
    tag(8, [11, -26], tall ? 47 : 59, tall ? 9 : -15, '中键') +
    tag(6, [-17.5, -7], -68, tall ? 26 : 21, '排线') +
    tag(5, [-10, 1], tall ? 37 : 43, tall ? 48 : 28, '传感器') +
    draw.art(4, draw.note(x, tall ? 303 : 122, '4 主板'))
  )
}

function liftedWheel(tall: boolean, draw: MouseDrawings) {
  const x = tall ? 271 : 455,
    y = tall ? 215 : 61
  const k = tall ? 1.82 : 2.45
  const edge = tall ? 23 : 36
  const { place, tag } = cluster(tall, x, y, k, draw)
  return (
    place(`
      <path class="mb-guide" d="M-15 0H15M0-14V14"/>
      <clipPath id="mb-section-wheel"><path d="M-9-39H9V-13H0V-24H-9Z"/></clipPath>
      ${draw.groupAt(0, 26, 1, draw.plan(14, 13) + '<g clip-path="url(#mb-section-wheel)">' + draw.plan(15) + '</g>')}
    `) +
    tag(15, [1, -6], edge, tall ? -50 : -44, '轮套') +
    tag(13, [9, 0], edge, tall ? 37 : 46, '轮轴') +
    tag(14, [-3, 5], -edge, tall ? 71 : 46, '轮毂') +
    draw.note(x, tall ? 303 : 122, '滚轮放大')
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
      <path d="M-50-11H-8V-7H-50ZM50-11H8V-7H50Z" fill="#78aa89"/>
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
      label(1, [15, 16], axis, lower, '底壳开口'),
    '光路剖面 · 放大',
  )
}

// Longitudinal cut through the AA cell, turned to place the positive end
// (the lower left end in plan) at the left. The negative end bears on the spring.
function contacts(tall: boolean, draw: JointDrawing) {
  const { local, detail, label, art, axis, top, lower } = station(tall, draw, 1, 'contacts')
  return detail(
    local(`
    <path d="M-63 0H64" class="mb-guide"/>
    ${art(
      1,
      `
      <path d="M-58-16H-54V16H-29V13H-24V16H26V13H31V16H54V-16H58V20H-58Z" fill="url(#mb-joint-plastic)"/>
      <path class="mb-line" d="M-56-13V18H-31M31 18H56V-13"/>
    `,
    )}
    ${art(
      17,
      `
      <path d="M-54-12H-52Q-48-11-47-3V3Q-48 11-52 12H-54Q-49 8-49 3V-3Q-49-8-54-12Z" fill="#d4d9d8"/>
      <path d="M-54-12V-16" class="mb-line"/>
    `,
    )}
    ${art(
      16,
      `
      <path d="M54-12H52V12H54Z" class="mb-metal"/>
      <path d="M37 0L38-6L40 7L42-8L44 8L46-9L48 9L50-10L52 10" stroke="#839092" stroke-width="1.05"/>
      <path d="M38-6Q39-8 40 6Q41 10 42-7M42-7Q43-10 44 7Q45 11 46-8M46-8Q47-11 48 8Q49 12 50-9M50-9Q51-12 52 10" stroke-width=".8"/>
    `,
    )}
    ${art(
      18,
      `
      <rect x="33" y="-9" width="4" height="18" rx=".8" class="mb-metal"/>
      <rect x="-47" y="-5" width="6" height="10" rx=".9" class="mb-metal"/>
      <rect x="-43" y="-13" width="78" height="26" rx="2" class="mb-case"/>
      <path d="M-39-13H31V13H-39Z" fill="#273534"/>
      <path d="M-20-13H8V13H-20Z" fill="#ce9c59"/>
      <path d="M-20-9H8V-4H-20Z" fill="#f0c378" stroke="none"/>
      <path d="M19 0H26M-33 0H-26M-29.5-3.5V3.5" stroke="#f5ecd4" stroke-width="1.2"/>
      <path d="M-40.5-11V11M33-11V11M-37-10.8H29M-37 10.8H29" class="mb-line"/>
    `,
    )}
  `) +
      label(17, [-48, -2], -axis, top, '正极触片') +
      label(16, [46, -8], axis, top, '负极弹簧') +
      label(18, [-22, 11], -axis, lower, 'AA 电池') +
      label(1, [34, 18], axis, lower, '电池仓'),
    '电池两端 · 沿电池剖开',
  )
}

// The screw and the rear magnetic seat are distinct attachment sites. This
// section explains their separate jobs, without implying a shared fastener.
function fasteners(tall: boolean, draw: JointDrawing) {
  const { local, detail, label, art, axis, top, lower } = station(tall, draw, 2, 'fasteners')
  return detail(
    local(`
      <path d="M-22-28V28M22-28V26" class="mb-guide"/>
      ${art(
        1,
        `
        <path d="M-54 18H-34V-2H-27V15H-17V-2H-10V18H54V23H-54Z" fill="url(#mb-joint-plastic)"/>
        <path d="M-34 18H-40L-34 10M-10 18H-4L-10 10M-47 20H-40M43 20H50" class="mb-line"/>
      `,
      )}
      ${art(
        21,
        `
        <path d="M-54-16H-34V-8H-28V-2H-39V-11H-54ZM-16-8H-10V-16H9V-8H35V-16H54V-11H40V-3H4V-11H-5V-2H-16Z" fill="url(#mb-inner-plastic)"/>
        <path d="M11-14H33V-8H11Z" fill="#a4afb1"/>
        <path d="M13-12H31M13-10H31" class="mb-line"/>
      `,
      )}
      ${art(
        19,
        `
        <path class="mb-metal" d="M-32-8V-11Q-32-14-24-14V-10H-20V-14Q-12-14-12-11V-8Z"/>
        <path class="mb-metal" d="M-27-8H-17V10L-22 13L-27 10Z"/>
        <path stroke-width=".45" d="M-26-8V9M-18-8V9M-27-4L-17-6M-27-1L-17-3M-27 2L-17 0M-27 5L-17 3M-27 8L-17 6M-26 10L-18 8"/>
      `,
      )}
      ${art(
        24,
        `
        <path d="M-54-20Q-3-28 54-21V-17L36-18V-16H33V-19H11V-16H8V-19Q-23-20-54-16Z" fill="url(#mb-joint-plastic)"/>
        <rect x="12" y="-19" width="20" height="5" rx=".55" fill="#727e83"/>
        <path d="M14-17.7H30" stroke="#dce2e4" stroke-width=".65"/>
      `,
      )}
    `) +
      label(19, [-28, -11], -axis, top, '内盖螺钉') +
      label(24, [23, -17], axis, top, '磁吸上盖') +
      label(1, [-31, 8], -axis, lower, '底壳螺柱') +
      label(21, [29, -10], axis, lower, '内盖吸合座'),
    '内盖固定与上盖吸合 · 示意',
  )
}

function axle(tall: boolean, draw: JointDrawing) {
  const { local, detail, label, art, axis, top, lower } = station(tall, draw, 3, 'axle')
  return detail(
    local(`
      <path class="mb-guide" d="M-60-3H61M0-30V28"/>
      ${art(
        4,
        `
        <path d="M-53 13H-17V17H-53ZM17 13H53V17H17Z" fill="#78aa89"/>
        <path d="M-52 15H-18M18 15H52" stroke="#335547" stroke-width=".45"/>
        <path class="mb-line" d="M-18 13V17M18 13V17"/>
      `,
      )}
      ${art(
        10,
        `
        <path d="M-40-16H-23V13H-40Z" fill="#c7ccca"/>
        <path d="M-38-16V13M-25-16V13M-40-12H-23M-40 6H-23" class="mb-line"/>
        <path d="M-37-9H-21V3H-37Z" fill="#f0dfd2"/>
        <path d="M-35-6H-21V0H-35Z" class="mb-metal"/>
        <path d="M-37 13V19M-31 13V20M-25 13V19"/>
        <path class="mb-line" d="M-39 17L-37 19L-35 17M-33 17L-31 19L-29 17M-27 17L-25 19L-23 17"/>
      `,
      )}
      ${art(
        8,
        `
        <path d="M26 5V1Q26 0 28 0H34Q36 0 36 1V5Z" fill="#263132"/>
        <rect x="21" y="5" width="20" height="8" rx=".8" fill="#eadcbc"/>
        <path class="mb-line" d="M21 7H41M23 11H39M23 9H26M36 9H39"/>
        <path d="M19 13H24V11M43 13H38V11" stroke="#8e9792" stroke-width="1.3"/>
      `,
      )}
      ${art(
        14,
        `
        <path d="M-14-12H14V6H-14Z" fill="#303d40"/>
        <path d="M-12-9H12M-12 3H12" stroke="#a3b1b1" stroke-width=".5"/>
      `,
      )}
      ${art(
        15,
        `
        <path d="M-12-11V-22Q-12-26-8-26H8Q12-26 12-22V-11ZM-12 5H12V16Q12 20 8 20H-8Q-12 20-12 16Z" fill="#e5e6e3"/>
        <path d="M-10-13V-20Q-10-24-7-24H7M-10 7V14Q-10 18-7 18H7" fill="none" stroke="#869090" stroke-width=".35"/>
      `,
      )}
      ${art(
        13,
        `
        <path d="M-34-5H-17V-6H35V0H-17V-1H-34Z" fill="#1c292d"/>
        <path d="M-33-3.7H-19M-16-4.4H33" stroke="#92a2a3" stroke-width=".48"/>
      `,
      )}
    `) +
      label(10, [-30, -13], -axis, top, '编码器') +
      label(13, [24, -3], axis, top, '轮轴') +
      label(14, [-10, 3], -axis, lower, '轮毂') +
      label(8, [31, 2], axis, lower, '中键微动'),
    '滚轮与中键 · 从掌心看',
  )
}

export function mouseJointsSheet(tall: boolean, draw: JointDrawing) {
  return (
    `<defs>
    <pattern id="mb-joint-plastic" width="3.5" height="3.5" patternUnits="userSpaceOnUse">
      <rect width="3.5" height="3.5" fill="#f5f9fa" stroke="none"/>
      <path d="M0 3.5L3.5 0" stroke="#95a7b1" stroke-width=".35"/>
    </pattern>
    <pattern id="mb-inner-plastic" href="#mb-joint-plastic" patternTransform="rotate(90)"/>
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
    </style>` +
    '<g class="mb-fit-labels">' +
    coverParts(tall, draw) +
    innerCover(tall, draw) +
    baseParts(tall, draw) +
    exposedBoard(tall, draw) +
    liftedWheel(tall, draw) +
    draw.groupAt(0, tall ? 0 : 118, 1, draw.keySection(tall)) +
    '</g>'
  )
}
