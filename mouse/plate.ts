import cover from './cover.svg?raw'
import { callout, type Point } from '../src/drawing-ink'
import type { Plate } from '../src/plate'

// One plan supplies the parts for the cutaway, exploded view and catalogue cover.
const source = new DOMParser().parseFromString(cover, 'image/svg+xml')
const partArt = Array.from(
  { length: 24 },
  (_, i) => source.querySelector(`[data-part="${i + 1}"]`)!.innerHTML,
)
const parts = [
  '底盘',
  '前脚贴',
  '后脚贴',
  '电路板',
  '光学传感器',
  '蓝牙芯片',
  '左键微动',
  '中键微动',
  '右键微动',
  '滚轮编码器',
  '电源开关',
  '光学透镜',
  '轮轴',
  '轮毂',
  '橡胶轮套',
  '负极弹簧',
  '正极触片',
  'AA 电池',
  '左固定螺钉',
  '右固定螺钉',
  '按键支架',
  '左键板',
  '右键板',
  '掌托盖',
]
const style = `<style>${source.querySelector('style')!.textContent}
.mb-note{fill:#35555c;stroke:none;text-anchor:middle;font-size:var(--legend,7px)}
#plate-stage .mb-plan .mb-note{font-size:calc(var(--legend) * .8)}
#plate-stage .mb-lead, #plate-stage .mb-guide{pointer-events:none}
#board .mb-fit-labels .part-tag path {pointer-events:stroke}
#board .mb-fit-labels .part-tag text {pointer-events:bounding-box}
#board :is(.mb-key,.mb-trigger,.mb-moving-tag) {transition:transform .24s ease-in-out}
#board .mb-key {transform-origin:18px -16px}
#board .mb-cut:has(.mb-section .picked:is([data-part="7"],[data-part="22"])) .mb-key {
  transform:rotate(-4deg)
}
#board .mb-cut:has(.mb-section .picked:is([data-part="7"],[data-part="22"])) .mb-trigger {
  transform:translateY(3px)
}
#board .mb-cut:has(.mb-section .picked:is([data-part="7"],[data-part="22"])) .mb-moving-tag {
  transform:translateY(var(--press))
}
@media(prefers-reduced-motion:reduce) {
  #board :is(.mb-key,.mb-trigger,.mb-moving-tag) {transition:none}
}
.mb-guide{stroke:#799097;stroke-width:.45;stroke-dasharray:2 2;fill:none}
.mb-live{stroke:#d55a23;stroke-width:.9;fill:none;stroke-linecap:round}
.mb-lead{stroke:#58757b;stroke-width:.5;fill:none;stroke-linecap:round}
</style>`

function note(x: number, y: number, body: string) {
  return `<text class="mb-note" x="${x}" y="${y}">${body}</text>`
}
function art(id: number, body = partArt[id - 1]) {
  return `<g data-part="${id}">${body}</g>`
}
function plan(...ids: number[]) {
  return `<g class="mb-plan">${ids.map((i) => art(i)).join('')}</g>`
}
function groupAt(x: number, y: number, k: number, body: string) {
  return `<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`
}
function ease(p: number, a: number, b: number) {
  const t = Math.max(0, Math.min(1, (p - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function mix(a: number, b: number, t: number) {
  return a + (b - a) * t
}

const chassis = [1, 2, 3, 12]
const board = [4, 5, 6, 7, 8, 9, 10, 11]
const power = [16, 17, 18]
const roller = [13, 14, 15]
const casework = [21, 22, 23, 24]
const inside = [1, ...board, ...roller, ...power, 19, 20]

function wheelDiagram() {
  const spokes = Array.from(
    { length: 8 },
    (_, i) =>
      `<path transform="rotate(${45 * i})" d="M-1.3-7L-3-18Q0-19 3-18L1.3-7Z" class="mb-case"/>`,
  ).join('')
  return `<g class="mb-plan">
    ${art(
      15,
      `<circle r="25" fill="none" stroke="#29424a" stroke-width="8"/>
      <circle r="25" stroke-width="4" stroke-dasharray=".6 2.2" stroke="#bbcdd0"/>`,
    )}
    ${art(
      14,
      `<circle r="21" class="mb-metal"/><circle r="19.7" class="mb-line"/>
      ${spokes}<circle r="5.7" class="mb-case"/>`,
    )}
    ${art(13, '<path d="M-4 0L-2-3.46H2L4 0L2 3.46H-2Z" class="mb-brass"/>')}
  </g>`
}

// A generic mechanical click, based on the post and switch in US6933925B2,
// figs. 2–3A. Travel and clearances are enlarged. This is not an M350 cut sheet.
function keySection(tall: boolean) {
  const x = tall ? 150 : 405
  const y = tall ? 362 : 62
  const k = tall ? 1.38 : 1
  const axis = tall ? 137 : 84
  const top = tall ? -43 : -44
  const lower = tall ? 48 : 39
  const drawing = `<g class="mb-plan mb-section">
    <defs>
      <pattern id="mb-plastic" width="3.5" height="3.5" patternUnits="userSpaceOnUse">
        <rect width="3.5" height="3.5" fill="#f5f9fa" stroke="none"/>
        <path d="M0 3.5L3.5 0" stroke="#95a7b1" stroke-width=".35"/>
      </pattern>
    </defs>
    <path class="mb-guide" d="M-25-29V20M18-28V21"/>
    ${art(
      1,
      `
      <path d="M-55 21H-48V13H-41V21H13V13H23V21H55V25H-55Z" fill="url(#mb-plastic)"/>
      <path class="mb-line" d="M-56 26L-54 20M54 26L56 20M15 20V14H21V20"/>
    `,
    )}
    ${art(
      4,
      `
      <path fill="#b3e4da" d="M-49 9H45V13H-49Z"/>
      <path class="mb-track" d="M-48 10H44M-48 12H44"/>
    `,
    )}
    ${art(
      7,
      `
      <g class="mb-trigger">
        <path d="M-29 3V-6Q-29-7-28-7H-22Q-21-7-21-6V3Z" class="mb-signal"/>
      </g>
      <path d="M-34 8V0Q-34-1-33-1H-2Q-1-1-1 0V8H-5V9H-30V8Z" class="mb-metal"/>
      <path d="M-34 2H-1M-33 7H-2M-14 3V6M-12 3V6" class="mb-line"/>
      <rect x="-31" y="3" width="9" height="2.8" rx=".5" class="mb-case"/>
      <circle cx="-6" cy="4.5" r="1.45" class="mb-case"/>
      ${[-29, -17, -5]
        .map(
          (pin) => `
        <path transform="translate(${pin} 0)" fill="#f8cf97" stroke-width=".48"
          d="M-1 9V13L-2.5 14.5H-1V16H1V14.5H2.5L1 13V9Z"/>
      `,
        )
        .join('')}
    `,
    )}
    ${art(
      21,
      `
      <path d="M9-11V-13H15V-15H22V-18H16V-20H25V9H17V-10H9Z" fill="url(#mb-plastic)"/>
      <path d="M17-7H11V-10M19 7V-7H23V7Z" class="mb-line"/>
    `,
    )}
    ${art(
      24,
      `
      <path d="M28-19Q42-20 55-18V-14Q44-16 32-15V-11H28Z" class="mb-case"/>
      <path d="M28-13H25V-15H28" class="mb-metal"/>
    `,
    )}
    ${art(
      22,
      `
      <g class="mb-key">
        <path fill="url(#mb-plastic)"
          d="M-55-11Q-53-18-43-18H12L15-17H21V-15H-19L-22-12V-8Q-25-6-28-8V-12L-31-14H-44Q-50-14-52-9Z"/>
        <path d="M-27-13H-23V-9H-27Z" class="mb-case" stroke-width=".4"/>
        <path d="M-54-12Q-52-17-43-17H11" class="mb-line"/>
      </g>
    `,
    )}
  </g>`
  function tag(id: number, point: Point, dx: number, dy: number, text: string) {
    const p: Point = [x + k * point[0], y + k * point[1]]
    return `<g class="part-tag" data-part="${id}">${callout(p, x + dx, y + dy, text, dx < 0 ? 'start' : 'end', false, { clearance: tall ? 12 : 10 })}</g>`
  }
  return (
    `<g class="mb-cut" style="--press:${k * 3}px">` +
    groupAt(x, y, k, drawing) +
    '<g class="mb-moving-tag">' +
    tag(22, [-25, -11], -axis, top, '22 键板压柱') +
    tag(7, [-25, -5.5], -axis, -6, '7 按钮') +
    '</g>' +
    tag(21, [21, -8], axis, top, '21 按键支架') +
    tag(7, [-8, 4], axis, -5, '7 开关壳') +
    tag(4, [-37, 11], -axis, lower, '4 电路板') +
    tag(1, [18, 18], axis, lower, '1 支承柱') +
    note(x, tall ? 423 : 117, '左键侧剖 · 行程放大') +
    '</g>'
  )
}

function mountDrawing(svg: SVGSVGElement) {
  const bottom = `<g class="mb-plan">${art(
    1,
    `
    <path class="mb-case" d="M0-52C24-52 29-41 29-17C29 3 33 24 24 40C19 49 9 52 0 52S-19 49-24 40C-33 24-29 3-29-17C-29-41-24-52 0-52Z"/>
    <path class="mb-line" d="M-24-25V23Q-24 27-21 27H21Q24 27 24 23V-25Q24-29 21-29H-21Q-24-29-24-25Z"/>
    <rect x="-16" y="4" width="32" height="17" rx="1.6" class="mb-metal"/>
    <path class="mb-line" d="M-12 8H5M-12 10H1M-12 12H12M-12 14H8M-12 16H10M-12 18H-2"/>
    <circle cy="-10" r="7.1" class="mb-metal"/>
    <circle cx="-15" cy="-22" r="1.6"/><circle cx="15" cy="-22" r="1.6"/>
    <circle cx="-17" cy="30" r="1.6"/><circle cx="17" cy="30" r="1.6"/>
  `,
  )}${art(2)}${art(3)}${art(12)}${art(11, `<g transform="translate(-25 0)">${partArt[10]}</g>`)}</g>`
  const elevations = [
    plan(1, 15, 22, 23, 24),
    plan(...inside, 21),
    bottom,
    `<path class="mb-guide" d="M-38 0H38M0-33V35"/>${wheelDiagram()}`,
  ]
  const captions = ['从上面看', '取下外壳', '翻看底面', '滚轮侧面 · 放大']
  let previous: boolean | undefined
  return (_: number, tall: boolean) => {
    if (previous === tall) return
    previous = tall
    const views: Point[] = tall
      ? [
          [75, 70],
          [225, 70],
          [75, 223],
          [225, 223],
        ]
      : [
          [54, 109],
          [158, 109],
          [262, 109],
          [405, 175],
        ]
    const scale = tall ? 0.92 : 1.28
    const wheelScale = tall ? 1.19 : 1.29
    // Anchor each callout in the same coordinates as its part, independent of sheet layout.
    function identify(
      view: number,
      id: number,
      point: Point,
      dx: number,
      dy: number,
      caption = parts[id - 1],
    ) {
      const [x, y] = views[view]
      const k = view === 3 ? wheelScale : scale
      const target: Point = [x + k * point[0], y + k * point[1]]
      // Lead the optical pair around the battery and the label on the underside.
      const clearance = tall ? 12 : 10
      const side = x + Math.sign(dx) * (tall ? 38 : 43)
      const via: Point[] =
        id === 5 || id === 12
          ? [
              [side, target[1] + 5],
              [side, y + dy - clearance],
            ]
          : []
      const text = id + ' ' + caption
      return `<g class="part-tag" data-part="${id}">${callout(target, x + dx, y + dy, text, dx < 0 ? 'start' : 'end', false, { clearance, via })}</g>`
    }
    const edge = tall ? 65 : 47
    const upper = tall ? -57 : -91
    const lower = tall ? 64 : 96
    const wheelEdge = tall ? 66 : 81
    svg.innerHTML =
      style +
      '<g class="mb-fit-labels">' +
      elevations
        .map((body, i) => {
          const [x, y] = views[i]
          return (
            groupAt(x, y, i === 3 ? wheelScale : scale, body) +
            note(x, tall ? y + 79 : 229, captions[i])
          )
        })
        .join('') +
      identify(0, 22, [-15, -32], -edge, upper) +
      identify(0, 23, [15, -32], edge, upper) +
      identify(0, 24, [-12, 29], -edge, lower) +
      identify(1, 7, [-16, -32], -edge, upper) +
      identify(1, 9, [16, -32], edge, upper) +
      identify(1, 5, [0, -10], -edge, lower, '传感器') +
      identify(1, 18, [6, 21], edge, lower) +
      identify(2, 2, [11, -42], edge, upper) +
      identify(2, 12, [0, -11], edge, lower, '透镜') +
      identify(2, 3, [-11, 42], -edge, lower) +
      identify(3, 15, [-18, -17], -wheelEdge, -37, '轮套') +
      identify(3, 14, [14, -12], wheelEdge, -27) +
      identify(3, 13, [0, 0], wheelEdge, 43) +
      keySection(tall) +
      '</g>'
  }
}

// Offsets from the fitted position in each station. Units match cover.svg.
const install: Record<number, [number, number, number, number]> = {
  2: [0, -8, 2, 9],
  3: [0, 8, 2, 9],
  12: [0, -9, 9, 16],
  5: [0, 21, 18, 27],
  6: [-13, 19, 18, 27],
  7: [-13, -9, 26, 34],
  8: [0, -12, 25, 33],
  9: [13, -9, 26, 34],
  10: [-3, -10, 27, 35],
  11: [16, 18, 27, 35],
  13: [-22, 3, 35, 43],
  14: [0, 3, 35, 43],
  15: [24, 3, 35, 43],
  16: [-7, 0, 60, 69],
  17: [7, 0, 60, 69],
  18: [0, 19, 70, 80],
  19: [-15, 45, 53, 61],
  20: [15, 45, 53, 61],
  21: [0, 1, 81, 86],
  22: [-5, -6, 85, 93],
  23: [5, -6, 85, 93],
  24: [0, 6, 91, 99],
}
const stations = [
  { ids: chassis, title: '底盘与透镜' },
  { ids: board, title: '电路板与开关' },
  { ids: [...roller, ...power, 19, 20], title: '滚轮与电池' },
  { ids: casework, title: '按键与掌托' },
]
function mountAssembly(svg: SVGSVGElement) {
  const ids = [...chassis, ...board, ...roller, 19, 20, ...power, ...casework]
  svg.innerHTML =
    style +
    `<g class="mb-plan">${ids.map((i) => `<g id="mb-fit-${i}">${partArt[i - 1]}</g>`).join('')}</g>
    <g id="mb-cut">${plan(...inside)}</g>` +
    stations.map((s, i) => `<g id="mb-title-${i}">${note(0, 0, s.title)}</g>`).join('') +
    `<g id="mb-after">${note(0, 0, '外观')}</g><g id="mb-before">${note(0, 0, '内部')}</g>`
  const get = (id: string) => svg.querySelector<SVGGElement>('#mb-' + id)!
  const pieces = ids.map((id) => ({
    id,
    station: stations.findIndex((s) => s.ids.includes(id)),
    el: get('fit-' + id),
  }))
  const labels = stations.map((_, i) => get('title-' + i))
  const cut = get('cut'),
    after = get('after'),
    before = get('before')
  return (p: number, tall: boolean) => {
    const scale = tall ? 1.48 : 1.53
    const cx = (i: number) => (tall ? 75 + (i % 2) * 150 : 63 + i * 124)
    const cy = (i: number) => (tall ? 98 + 210 * Math.floor(i / 2) : 111)
    // Reposition the chassis as the board joins it, then close the empty space
    // once the battery is in. A portrait layout keeps the two rows apart longer.
    const final = tall ? ease(p, 80, 98) : ease(p, 50, 72)
    const magnify = mix(scale, tall ? 1.94 : 1.83, final)
    const dx = mix(cx(0), tall ? 78 : 155, tall ? final : ease(p, 47, 62))
    const shellX = tall ? cx(3) : mix(cx(3), 345, ease(p, 73, 84))
    const dy = mix(cy(0), tall ? 204 : 110, final)
    const bx = mix(cx(1), dx, ease(p, 45, 55))
    const by = mix(cy(1), dy, ease(p, 45, 55))
    for (const { id, el, station } of pieces) {
      const [u, v, start, end] = install[id] ?? [0, 0, 0, 1]
      const loose = 1 - ease(p, start, end)
      let x = dx,
        y = dy
      if (station === 1 || roller.includes(id)) {
        const bring = station === 1 ? 1 : ease(p, 41, 47)
        x = mix(cx(station), bx, bring)
        y = mix(cy(station), by, bring)
      } else if (station !== 0) {
        x = mix(station === 3 ? shellX : cx(station), dx, 1 - loose)
        y = mix(cy(station), dy, 1 - loose)
      }
      const k = station >= 2 ? mix(magnify, scale, loose) : magnify
      el.setAttribute(
        'transform',
        `translate(${x + u * loose * k} ${y + v * loose * k}) scale(${k})`,
      )
      if (id === 2 || id === 3 || id === 12) {
        el.setAttribute('opacity', String(1 - ease(p, 49, 54)))
      }
      const moving = id === 4 ? p > 46 && p < 55 : loose > 0 && loose < 1
      el.setAttribute('stroke', moving ? '#c34e19' : '#20343b')
    }
    labels.forEach((el, i) => {
      const end = [50, 45, 80, 90][i]
      el.setAttribute('opacity', String(1 - ease(p, end - 6, end)))
      el.setAttribute(
        'transform',
        `translate(${i === 3 ? shellX : cx(i)} ${cy(i) + scale * 60 + 12})`,
      )
    })
    const x = tall ? 222 : 345
    const y = dy + magnify * 52 + 18
    const alpha = String(ease(p, 96, 100))
    for (const el of [cut, before, after]) el.setAttribute('opacity', alpha)
    cut.setAttribute('transform', `translate(${x} ${dy}) scale(${magnify})`)
    after.setAttribute('transform', `translate(${dx} ${y})`)
    before.setAttribute('transform', `translate(${x} ${y})`)
  }
}

function sensorSection() {
  const marks = Array.from({ length: 46 }, (_, i) => {
    const x = -90 + i * 4.6
    const w = 1.2 + Math.sin(i * 3.1)
    return `<path d="M${x} 34l${w} -2l1 2Z" fill="#6b868b" stroke="none"/>`
  }).join('')
  const lands = Array.from(
    { length: 12 },
    (_, i) => `<rect x="${-16 + i * 3}" y="-29" width="1.8" height="6" class="mb-metal"/>`,
  ).join('')
  const picture = (x: number, label: string, id: string, shift: number) =>
    `<g transform="translate(${x} 69)">
      <rect x="-30" y="-8" width="60" height="16" rx="1" class="mb-case"/>
      <g id="${id}" clip-path="url(#mb-shot)">
        <g transform="translate(${shift} 0)">
          <path fill="#8aaaaa" stroke="none" d="M-35-6L-18 1L-23 5L-42 1ZM20 0L30-7L40 4L30 5ZM-8-5H-2L-4 1L-12-1Z"/>
          <circle r="4" cx="8" cy="1" class="mb-signal" stroke="none"/>
          <circle r="2" cx="-17" cy="-4" class="mb-ink" stroke="none"/>
        </g>
      </g>
      ${note(0, 21, label)}
    </g>`
  return `<defs>
    <clipPath id="mb-desk"><rect x="-77" y="27" width="154" height="9"/></clipPath>
    <clipPath id="mb-shot"><rect x="-29" y="-7" width="58" height="14"/></clipPath>
    <pattern id="mb-hatch" width="5" height="5" patternUnits="userSpaceOnUse">
      <path d="M0 5L5 0" stroke="#a0b2b5" stroke-width=".5"/>
    </pattern>
  </defs>
  <g class="mb-plan">
    <path class="mb-guide" d="M0-55V37"/>
    <path d="M-77-22H-15V-18H-77ZM15-22H77V-18H15Z" fill="#addfd6"/>
    <path d="M-77 10H-42V17H-77ZM25 10H77V17H25Z" fill="url(#mb-hatch)"/>
    <path d="M-77 17H-64V21H-73ZM77 17H64V21H73Z" class="mb-ink"/>
    <path d="M-18-38H18V-22H6V-25H-6V-22H-18Z" class="mb-ink"/>
    ${lands}
    <rect id="mb-pixels" x="-7" y="-28" width="14" height="2" fill="#ddf9f0"/>
    <path d="M-21 0H-13Q0-11 13 0H21V4H13Q0 15-13 4H-21Z" fill="#ccefee"/>
    <path d="M-26 6V-18H-21V6ZM26 11V-18H21V10" class="mb-metal"/>
    <path d="M-62-18V-8L-56-3M-58-18V-14L-51-9" class="mb-lead"/>
    <g transform="translate(-44 1) rotate(-52)">
      <path class="mb-lead" d="M-4-12V-7M4-12V-7"/>
      <path d="M-6-8H6V2A6 6 0 0 1-6 2Z" fill="#ffcfad"/>
      <path d="M-7-8H7V-5H-7Z" class="mb-case"/>
    </g>
    <path d="M-77 34H77V41H-77Z" fill="url(#mb-hatch)" />
    <g clip-path="url(#mb-desk)">
      <g id="mb-surface">${marks}<circle cx="8" cy="31.5" r="2.45" class="mb-signal"/></g>
    </g>
    <g id="mb-glow">
      <path d="M-43 5L-14 33H17L-39-1Z" fill="#f9aa5f" opacity=".26" stroke="none"/>
      <path d="M-42 3L1 32" class="mb-live"/>
    </g>
    <g id="mb-light">
      <path d="M0 33L-11 2L0-26L11 2Z" fill="#62cbbb" opacity=".3" stroke="none"/>
      <path d="M0 33L-11 2L0-26L11 2Z" stroke="#288a85"/>
    </g>
    <path class="mb-lead" d="M-42-8L-53-30V-35M18-35H29L40-46H66M10 5H49L58-4H70"/>
    ${note(-53, -40, '光源')}${note(53, -51, '传感器')}${note(62, -9, '透镜')}
    ${picture(-37, '前一张', 'mb-first', 0)}
    ${picture(37, '后一张', 'mb-next', -16)}
  </g>`
}

function computer() {
  return `<g class="mb-plan">
    <path d="M-7 29V43L-23 46V48H23V46L7 43V29Z" class="mb-metal"/>
    <rect x="-55" y="-38" width="110" height="73" rx="4" class="mb-ink"/>
    <rect x="-51" y="-34" width="102" height="64" rx="1" class="mb-case"/>
    <path d="M-51-25H51" class="mb-line"/>
    <circle cx="-46" cy="-29.5" r="1" class="mb-ink"/>
    <circle cx="-42" cy="-29.5" r="1" class="mb-ink"/>
    <circle cx="-38" cy="-29.5" r="1" class="mb-ink"/>
    <path d="M-18-4H20" class="mb-guide" id="mb-trail"/>
    <path id="mb-pointer" d="M0 0V14L4 11L7 16L10 14L7 9L12 8Z" class="mb-ink"/>
    <g id="mb-radio" class="mb-live">
      <path d="M-79-10Q-72-4-79 2M-73-14Q-62-4-73 6M-67-18Q-52-4-67 10"/>
    </g>
  </g>`
}

function mountOperation(svg: SVGSVGElement) {
  svg.innerHTML =
    style +
    `
    <g id="mb-move">${plan(...inside)}
      <circle cx="0" cy="-10" r="8" class="mb-live"/>
      <circle cx="-12.5" cy="-7" r="6" class="mb-live" id="mb-transmit"/>
    </g>
    <g id="mb-section-art">${sensorSection()}</g>
    <g id="mb-screen">${computer()}</g>
    <g id="mb-head">${note(0, 0, '鼠标向右移动')}</g>
    <g id="mb-caption">${note(0, 0, '底部光路 · 放大剖面')}</g>
    <g id="mb-output">${note(0, 0, '屏幕上的指针')}</g>`
  const node = (id: string) => svg.querySelector<SVGElement>('#mb-' + id)!
  const move = node('move'),
    desk = node('surface'),
    pointer = node('pointer')
  const lens = node('section-art'),
    screen = node('screen')
  const head = node('head'),
    caption = node('caption'),
    output = node('output')
  const glow = node('glow'),
    light = node('light'),
    radio = node('radio'),
    chip = node('transmit')
  const first = node('first'),
    second = node('next'),
    trail = node('trail')
  const opacity = (el: SVGElement, alpha: number) => el.setAttribute('opacity', String(alpha))
  function place(el: SVGElement, x: number, y: number, s = 1) {
    el.setAttribute('transform', `translate(${x} ${y}) scale(${s})`)
  }
  return (p: number, tall: boolean) => {
    const drag = ease(p, 29, 54)
    if (tall) {
      place(move, 44 + 32 * drag, 87, 1.33)
      place(lens, 150, 288, 1.32)
      place(screen, 218, 83, 1.1)
      place(head, 60, 177)
      place(output, 218, 177)
      place(caption, 150, 201)
    } else {
      place(move, 40 + 34 * drag, 111, 1.35)
      place(lens, 226, 101, 1.25)
      place(screen, 418, 108, 1.17)
      place(head, 58, 218)
      place(output, 418, 218)
      place(caption, 226, 21)
    }
    place(desk, -16 * drag, 0)
    const cursor = ease(p, 83, 98)
    place(pointer, -18 + 38 * cursor, -4)
    opacity(trail, cursor)
    opacity(glow, 0.13 + 0.87 * ease(p, 1, 14))
    opacity(light, ease(p, 10, 20))
    opacity(first, ease(p, 17, 24))
    opacity(second, ease(p, 53, 60))
    const signal = ease(p, 67, 76) * (1 - ease(p, 90, 100))
    opacity(chip, signal)
    opacity(radio, signal)
  }
}

export const plate: Plate = {
  title: '蓝牙鼠标',
  parts,
  notes: [
    '底盘上的支承柱托住电路板，给板下的开关引脚留出空间。',
    '前脚贴靠近按键，和后脚贴一起支撑鼠标滑动。',
    '后脚贴靠近掌托，两片脚贴让底盘与桌面保持间距。',
    '微动开关的引脚穿过电路板，焊点把它们接到板上的电路。',
    '光学传感器比较前后拍到的桌面纹理，算出鼠标的位移。',
    '蓝牙芯片把位移、按键和滚动数据传给电脑。',
    '橙色按钮缩进开关壳，电路板和开关壳留在原位。',
    '按下滚轮时，轮轴的一端会压到这个开关。',
    '按下右键板，板下的小柱就会压到这个开关。',
    '编码器把滚轮转动的方向和幅度转换成电信号。',
    '底部的小拨钮控制供电，翻看底面就能找到它。',
    '透镜藏在传感器下方，把桌面纹理成像在传感器上。',
    '轮轴连接轮毂和编码器，按下时还能触发中键。',
    '轮毂撑起橡胶轮套，中央的小孔套住轮轴。',
    '橡胶轮套表面有防滑纹，手指容易带动它转动。',
    '负极弹簧压住电池的平头，保持接触。',
    '正极触片接触电池突出的一端。',
    '这款示意鼠标由一节 AA 电池供电，凸起的正极朝右。',
    '左螺钉穿过电路板左侧的孔，拧入底盘的螺柱。',
    '右螺钉和左螺钉一起固定电路板，防止按压时晃动。',
    '两块键板的后端由支架托住，前端可以向下压。',
    '压柱随键板下移，压下橙色按钮。点图中空白处，观察它们回弹。',
    '右键板和左键板之间留出滚轮的位置。',
    '掌托盖支撑手掌，下面是电池和部分电路板。',
  ],
  scenes: {
    assembly: {
      cues: [
        [0, '零件分组', '这款示意鼠标使用一节 AA 电池，先看各组零件的位置。'],
        [2, '02 · 03  前后脚贴', '两片脚贴位于底盘背面，鼠标靠它们贴着桌面滑动。'],
        [9, '12  光学透镜', '透镜对准底盘开口，让桌面纹理成像在传感器上。'],
        [17, '05 · 06  传感器与蓝牙芯片', '一颗芯片测量移动量，另一颗把数据传给电脑。'],
        [26, '07 — 11  开关与编码器', '三个微动开关接收按压，编码器感知滚轮转动。'],
        [35, '13 — 15  滚轮', '轮轴穿过轮毂，橡胶轮套包住轮毂，方便手指拨动。'],
        [42, '10  滚轮编码器', '轮轴的一端接入编码器，另一端搭在中键微动上。'],
        [47, '04  电路板', '传感器随电路板落到透镜上方，光路与底盘开口对齐。'],
        [54, '19 · 20  固定螺钉', '两侧的螺钉把电路板固定在底盘上。'],
        [61, '16 · 17  电池触点', '弹簧和触片接到电路板，分别接触电池的两极。'],
        [70, '18  AA 电池', '负极抵住弹簧，正极凸起接触另一端的金属片。'],
        [81, '21  按键支架', '支架托住键板的后端，给前端留下按压空间。'],
        [86, '22 · 23  左右键板', '两块键板分别对准左、右微动开关，中央留出滚轮。'],
        [92, '24  掌托盖', '掌托盖合上后，握住鼠标的手掌就有了支撑。'],
        [99, '装配完成', '对照外观和内部，找找两块键板下的微动开关。'],
      ],
      stops: [
        [0, '零件'],
        [15, '底盘'],
        [32, '电路'],
        [53, '定位'],
        [80, '电池'],
        [100, '合盖'],
      ],
      mount: mountAssembly,
    },
    drawing: {
      cues: [[0, '蓝牙光电鼠标', '点 22 号左键板，看看剖面里的压柱怎样按下 7 号微动开关。']],
      stops: [],
      mount: mountDrawing,
    },
    operation: {
      cues: [
        [0, '鼠标怎样知道自己动了？', '看底部开口，光学传感器透过这里观察桌面。'],
        [5, '照亮桌面', '光源斜着照向桌面，让细小的起伏更容易辨认。'],
        [16, '记住桌面纹理', '反射光经过透镜，在传感器上形成一幅小图像。'],
        [29, '向右移动鼠标', '跟着传感器看，固定在桌面上的橙色小点向左移动。'],
        [54, '对照前后两张图', '传感器比较纹理的位置变化，算出鼠标向右移了多少。'],
        [68, '蓝牙传送位移', '蓝牙芯片把移动的方向和距离发送给电脑。'],
        [83, '指针跟着移动', '电脑收到位移数据，屏幕上的指针也向右移动。'],
        [98, '连续追踪', '鼠标不断重复这个过程，这里把一次测量放慢了。'],
      ],
      stops: [
        [0, '开口'],
        [25, '成像'],
        [46, '滑动'],
        [62, '对照'],
        [79, '传送'],
        [100, '移动'],
      ],
      mount: mountOperation,
    },
  },
}
