import { closureLabels, mountClosure, projectCover } from './closure'
import cover from './cover.svg?raw'
import { mountExterior } from './exterior'
import { mousePartsSheet, mouseJointsSheet } from './parts-sheet'
import { callout, type Point } from '../src/drawing-ink'
import type { Plate } from '../src/plate'

// One plan supplies the parts for the assembly and the reference sheets.
// The last three IDs are two flexing areas and the rest of the same top cover.
const source = new DOMParser().parseFromString(cover, 'image/svg+xml')
const partArt = Array.from(
  { length: 24 },
  (_, i) => source.querySelector(`[data-part="${i + 1}"]`)!.innerHTML,
)
const parts = [
  '底壳',
  '前脚贴',
  '后脚贴',
  '电路板',
  '光学传感器',
  '排线',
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
  '内盖螺钉',
  'USB 接收器',
  '内盖',
  '左键区',
  '右键区',
  '磁吸上盖',
]
const style = `<style>${source.querySelector('style')!.textContent}
.mb-note{fill:#35555c;stroke:none;text-anchor:middle;font-size:var(--legend,7px)}
#plate-stage .mb-plan .mb-note{font-size:calc(var(--legend) * .8)}
#plate-stage .mb-lead, #plate-stage .mb-guide{pointer-events:none}
#board .mb-fit-labels .part-tag path {pointer-events:stroke}
#board .mb-fit-labels .part-tag text {pointer-events:bounding-box}
#board .mb-switch :is(.mb-paddle,.mb-plunger,.mb-tags) {transition:transform .24s ease-in-out}
#board .mb-paddle {transform-origin:18px -19px}
#board .mb-fit-labels:has(.picked:is([data-part="7"],[data-part="22"],[data-part="9"],[data-part="23"])) .mb-switch {
  --paddle-angle:rotate(-4deg);
  --plunger-travel:translateY(3px);
  --tag-shift:translateY(var(--press));
}
#board .mb-fit-labels:has(.picked[data-part="9"]) .mb-switch [data-part="7"] :is(path,rect,circle),
#board .mb-fit-labels:has(.picked[data-part="23"]) .mb-switch [data-part="22"] :is(path,rect,circle) {
  stroke:#c23d0c;stroke-width:.95;
}
#board .mb-paddle {transform:var(--paddle-angle,none)}
#board .mb-plunger {transform:var(--plunger-travel,none)}
#board .mb-tags {transform:var(--tag-shift,none)}
@media(prefers-reduced-motion:reduce) {
  #board .mb-switch :is(.mb-paddle,.mb-plunger,.mb-tags) {transition:none}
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

// Enlarged illustrative travel. The moulded post reaches the switch through
// a square aperture in the inner cover. No internal switch contacts are inferred.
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
      <path fill="#83b6a0" d="M-49 9H45V13H-49Z"/>
      <path class="mb-track" d="M-48 10H44M-48 12H44"/>
    `,
    )}
    ${art(
      7,
      `
      <g class="mb-trigger mb-plunger">
        <path class="mb-signal" style="fill:#f7d357" d="M-29 3V-6Q-29-7-28-7H-22Q-21-7-21-6V3Z"/>
        <path class="mb-line" d="M-27.5 -5V0M-22.4 -5V0"/>
      </g>
      <path d="M-36 8V0L-34-2H-30V0H-20V-2H-16L-14 0V8Z" class="mb-metal" style="fill:#344348"/>
      <path d="M-36 1H-14M-36 6H-14" stroke="#849491" stroke-width=".45"/>
      <path class="mb-case" d="M-34.5 -2V-3H-32V-2ZM-18 -2V-3H-15.5V-2Z"/>
      <path fill="#d9b573" d="M-36 6H-39V9H-32V8H-36ZM-14 6H-11V9H-18V8H-14Z"/>
    `,
    )}
    ${art(
      21,
      `
      <path d="M-55-10H-37V-6H-50V16H-54V-6H-55ZM-13-10H55V-6H29V8H25V-6H-13Z" fill="url(#mb-plastic)"/>
      <path d="M-49-8H-38M-12-8H54" class="mb-line"/>
    `,
    )}
    ${art(
      24,
      `
      <path d="M17-21H55V-17H35V-11H31V-17H17" fill="url(#mb-plastic)"/>
      <path d="M18-20H55" class="mb-line"/>
    `,
    )}
    ${art(
      22,
      `
      <g class="mb-key mb-paddle">
        <path fill="url(#mb-plastic)"
          d="M-55-16Q-53-21-43-21H18V-17H-19L-22-14V-8Q-25-6-28-8V-14L-31-17H-44Q-49-17-52-14Z"/>
        <path d="M-27-15H-23V-9H-27Z" class="mb-case" stroke-width=".4"/>
        <path d="M-54-16Q-52-20-43-20H18" class="mb-line"/>
      </g>
    `,
    )}
  </g>`
  function tag(id: number, point: Point, dx: number, dy: number, text: string) {
    const p: Point = [x + k * point[0], y + k * point[1]]
    return `<g class="part-tag" data-part="${id}">${callout(p, x + dx, y + dy, text, dx < 0 ? 'start' : 'end', false, { clearance: tall ? 12 : 10 })}</g>`
  }
  return (
    `<g class="mb-switch mb-cut" style="--press:${k * 3}px">` +
    groupAt(x, y, k, drawing) +
    '<g class="mb-moving-tag mb-tags">' +
    tag(22, [-25, -11], -axis, top, '22 / 23 压柱') +
    tag(7, [-25, -5.5], -axis, -6, '按钮') +
    '</g>' +
    tag(21, [21, -8], axis, top, '21 内盖') +
    tag(7, [-17, 4], axis, -5, '开关壳') +
    tag(4, [-37, 11], -axis, lower, '4 电路板') +
    tag(1, [18, 18], axis, lower, '1 支承柱') +
    note(x, tall ? 423 : 117, '按键侧剖 · 行程放大') +
    '</g>'
  )
}

function mountDrawing(svg: SVGSVGElement) {
  let previous: boolean | undefined
  return (_: number, tall: boolean) => {
    if (previous === tall) return
    previous = tall
    svg.innerHTML = style + mousePartsSheet(tall, { art, plan, groupAt, note, keySection })
  }
}

export function mountJoints(svg: SVGSVGElement) {
  let previous: boolean | undefined
  return (_: number, tall: boolean) => {
    if (previous === tall) return
    previous = tall
    svg.innerHTML = mouseJointsSheet(tall, { art, groupAt, note })
  }
}

// Offsets from the fitted position in each station. Units match cover.svg.
const install: Record<number, [number, number, number, number]> = {
  2: [0, -16, 2, 9],
  3: [0, 16, 2, 9],
  12: [0, -9, 9, 16],
  5: [6, 30, 18, 27],
  6: [-10, 34, 18, 27],
  7: [-13, -10, 26, 34],
  8: [21, -4, 25, 33],
  9: [13, -10, 26, 34],
  10: [-20, 1, 27, 35],
  11: [21, 23, 27, 35],
  13: [-20, -10, 35, 43],
  14: [0, -10, 35, 43],
  15: [23, -10, 35, 43],
  16: [19, -8, 55, 61],
  17: [-11, 0, 55, 61],
  21: [0, 0, 62, 71],
  19: [30, 0, 71, 75],
  18: [0, 0, 75, 81],
  20: [11, 0, 76, 82],
}
const stations = [
  { ids: chassis, title: '底壳与透镜' },
  { ids: board, title: '电路板与开关' },
  { ids: [...roller, ...power, 20], title: '滚轮与电池' },
  { ids: [21, 19], title: '内盖与螺钉' },
  { ids: [22, 23, 24], title: '磁吸上盖' },
]
function mountAssembly(svg: SVGSVGElement) {
  const ids = [...chassis, ...board, ...roller, 16, 17, 21, 19, 18, 20, 22, 23, 24]
  svg.innerHTML =
    style +
    `<g class="mb-plan">${ids.map((i) => `<g id="mb-fit-${i}">${partArt[i - 1]}</g>`).join('')}</g>
    <g id="mb-cut"></g><g id="mb-contacts"></g>` +
    stations.map((s, i) => `<g id="mb-title-${i}">${note(0, 0, s.title)}</g>`).join('') +
    `<g id="mb-after">${note(0, 0, '轴测装配图')}</g><g id="mb-before">${note(0, 0, '揭开上盖 · 俯视图')}</g>`
  const get = (id: string) => svg.querySelector<SVGGElement>('#mb-' + id)!
  const pieces = ids.map((id) => ({
    id,
    station: stations.findIndex((s) => s.ids.includes(id)),
    el: get('fit-' + id),
  }))
  const labels = stations.map((_, i) => get('title-' + i))
  const cut = get('cut'),
    contacts = get('contacts'),
    close = mountClosure(cut, plan),
    after = get('after'),
    before = get('before')
  return (p: number, tall: boolean) => {
    const cx = (i: number) => (tall ? [75, 225, 50, 150, 250][i] : 50 + i * 100)
    const cy = (i: number) => (tall ? (i < 2 ? 98 : 308) : 111)
    const scale = (i: number) => (tall ? (i < 2 ? 1.44 : 1.22) : 1.32)
    const boardFit = ease(p, 45, 55)
    const bodyFit = ease(p, 47, 62)
    const coverFit = ease(p, 62, 71)
    const final = ease(p, 76, 84)
    const magnify = mix(mix(scale(0), tall ? 1.44 : 1.54, bodyFit), tall ? 1.57 : 1.83, final)
    const dx = tall ? mix(cx(0), 150, bodyFit) : mix(mix(cx(0), 99, bodyFit), 125, final)
    const dy = mix(cy(0), tall ? 96 : 109, final)
    const alpha = ease(p, 84, 86)
    const bx = mix(cx(1), dx, boardFit)
    const by = mix(cy(1), dy, boardFit)
    // Let the inner cover pass above the parked battery. The two stations
    // occupy different rows in portrait and do not need this clearance.
    const lift = tall ? 0 : ease(p, 60, 64) * (1 - ease(p, 68, 71))
    const coverView = projectCover(tall, ease(p, 73, 84), scale(4))
    for (const { id, el, station } of pieces) {
      const [u, v, start, end] = install[id] ?? [0, 0, 0, 1]
      const loose = 1 - ease(p, start, end)
      let x = dx,
        y = dy,
        k = magnify
      if (station === 1 || roller.includes(id)) {
        const bring = station === 1 ? 1 : ease(p, 41, 47)
        x = mix(cx(station), bx, bring)
        y = mix(cy(station), by, bring)
        k = mix(scale(station), magnify, bring)
      } else if (station === 2) {
        x = mix(cx(station), dx, 1 - loose)
        y = mix(cy(station) + 44 * lift, dy, 1 - loose)
        k = mix(magnify, scale(station), loose)
      } else if (station === 3) {
        x = mix(cx(station), dx, coverFit)
        y = mix(cy(station), dy, coverFit) - 28 * lift
        k = mix(scale(station), magnify, coverFit) - 0.1 * lift
      } else if (station === 4) {
        el.setAttribute('transform', coverView)
        el.setAttribute('opacity', String(1 - alpha))
        continue
      }
      el.setAttribute(
        'transform',
        `translate(${x + u * loose * k} ${y + v * loose * k}) scale(${k})`,
      )
      if (id === 2 || id === 3) el.setAttribute('opacity', String(1 - ease(p, 9, 15)))
      if (id === 12) el.setAttribute('opacity', String(1 - ease(p, 49, 54)))
      if (id === 11) el.setAttribute('opacity', String(1 - ease(p, 43, 48)))
      const moving = id === 4 ? p > 46 && p < 55 : loose > 0 && loose < 1
      el.setAttribute('stroke', moving ? '#c34e19' : '#20343b')
    }
    labels.forEach((el, i) => {
      const end = [50, 45, 60, 65, 74][i]
      el.setAttribute('opacity', String(1 - ease(p, end - 6, end)))
      el.setAttribute('transform', `translate(${cx(i)} ${cy(i) + (tall && i < 2 ? 99 : 96)})`)
    })
    for (const el of [cut, before, after, contacts]) el.setAttribute('opacity', String(alpha))
    if (!alpha) return
    close(1 - ease(p, 88, 99), tall)
    contacts.innerHTML = closureLabels(dx, dy, magnify, tall)
    before.setAttribute('transform', `translate(${dx} ${tall ? 198 : 228})`)
    after.setAttribute('transform', `translate(${tall ? 150 : 371} ${tall ? 419 : 228})`)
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
    <path d="M-77-22H-15V-18H-77ZM15-22H77V-18H15Z" fill="#83b6a0"/>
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

// The shell is turned over lengthwise: the opening seen on the left from
// inside is on the right in the bottom view.
function underside() {
  return `<g class="mb-plan" transform="scale(-1 1)">
    <rect x="-29" y="-52" width="58" height="104" rx="28.8" fill="#d7e2e4"/>
    <rect x="-27.5" y="-50.5" width="55" height="101" rx="27.4" class="mb-case"/>
    <rect x="-23" y="-47" width="46" height="94" rx="22.9" fill="#e9eeee"/>
    <rect x="-22.1" y="-46" width="44.2" height="92" rx="22" class="mb-line"/>
    ${plan(2, 3, 11)}
    <circle cx="-10" cy="-13" r="2.55" fill="#afbcc0"/>
    <circle cx="-10" cy="-13" r="1.9" fill="#fafafa" stroke-width=".29"/>
    <circle cx="-10" cy="-18" r=".8" class="mb-ink"/>
    <path class="mb-line" d="M-11 -16.8h2M-1 -16v-2M-1.9 -17.7a1.5 1.5 0 1 0 1.8 0"/>
    <rect x="-13.6" y="-4.5" width="7.2" height="11" rx="3.5" class="mb-ink"/>
    <rect x="-12.8" y="-3.7" width="5.6" height="9.4" rx="2.8" fill="#9bbac0"/>
    <circle cx="-10" cy="-.6" r="1.88" fill="#c4eef1"/>
    <circle cx="-10" cy="-.6" r="1.06" fill="#344d56"/>
    <path d="M-12.8 1.4h5.6v1.1h-5.6z" class="mb-ink"/>
    <path d="M-11.4 3h2.8l-.5 1.6h-1.8z" fill="#94bec1" stroke-width=".34"/>
    <circle cx="-10" cy="1" r="7.2" class="mb-live"/>
  </g>`
}

function mountOperation(svg: SVGSVGElement) {
  svg.innerHTML =
    style +
    `
    <g id="mb-move">${underside()}</g>
    <g id="mb-section-art">${sensorSection()}</g>
    <g id="mb-screen">${computer()}</g>
    <g id="mb-head">${note(0, 0, '底视图 · 光学窗口')}</g>
    <g id="mb-caption">${note(0, 0, '底部光路 · 原理示意')}</g>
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
    radio = node('radio')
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
    opacity(radio, signal)
  }
}

export const plate: Plate = {
  title: '蓝牙鼠标',
  parts,
  joints: mountJoints,
  exterior: {
    mount: mountExterior,
    hint: '参考罗技 Pebble M350。点按键区对照三视图，向下滑动看零件。',
    notes: {
      1: '底壳向后逐渐升高，与倾斜的上盖贴合。',
      2: '贴在底壳前端，支撑按键这一头。',
      3: '与前脚贴一起支撑鼠标。',
      15: '从上方看，滚轮露在上盖的开口里。从侧面看，露出的是一道圆弧。',
      22: '在俯视图里它靠下。从按键端看，它在画面右边。',
      23: '在俯视图里它靠上。从按键端看，它在画面左边。',
      24: '从侧面看，这片上盖从按键端一直延伸到掌心。',
    },
  },
  notes: [
    '底壳内的筋条支撑电池仓，圆柱托住电路板。',
    '前脚贴靠近按键，和后脚贴一起支撑鼠标滑动。',
    '后脚贴靠近掌托，两片弧形脚贴让底壳与桌面保持间距。',
    '电路板中间留了一个方孔，给滚轮的下半圈腾出空间。',
    '光学传感器比较前后拍到的桌面纹理，算出鼠标的位移。',
    '沿着红边往下看，这束并排的细线把小板接到主板上。',
    '黄色按钮缩进开关壳，电路板和开关壳留在原位。',
    '按下滚轮，轮轴右端就会压到这个开关。',
    '右键区下方的小柱穿过内盖的开口，压到开关按钮。',
    '轮轴左端插入编码器。转动滚轮时，它把方向和转动量转换成电信号。',
    '从鼠标底部拨动开关，可以接通或关闭电源。',
    '透镜藏在传感器下方，把桌面纹理成像在传感器上。',
    '轮轴一端带动编码器，另一端还能压下中键。',
    '轮毂支撑轮套，转动时带着轮轴一起转。',
    '手指拨动轮套，带动轮毂和轮轴。',
    '弹簧抵住电池平的一端，帮助两极保持接触。',
    '金属片贴住电池凸起的一端。',
    '一节 AA 电池斜放在后半部。从上方看，凸起的正极朝左下。',
    '电池仓尾端的这颗螺钉把内盖固定在底壳上。',
    '接收器收在电池旁。用蓝牙连接时，无需插入接收器。',
    '内盖挡住电路板，通过开口露出滚轮和两颗黄色按钮。',
    '压柱随上盖左侧下移，压下黄色按钮。点空白处看它们回弹。',
    '中缝让左右两侧能分别按下，后半部仍连在一起。',
    '整片上盖靠磁力吸住。翻看内侧，能找到压柱和三个磁吸点。',
  ],
  scenes: {
    assembly: {
      cues: [
        [0, '零件分组', '参考罗技 Pebble M350，按功能分组展示。'],
        [2, '02 · 03  前后脚贴', '两片脚贴贴在底壳背面，鼠标靠它们在桌面滑动。'],
        [9, '12  光学透镜', '透镜对准底壳开口，让桌面纹理成像在传感器上。'],
        [17, '05 · 06  传感器与排线', '传感器对着底部的光窗，红边排线把两块电路板接起来。'],
        [26, '07 — 11  开关与编码器', '三个微动开关接收按压，编码器感知滚轮转动。'],
        [35, '13 — 15  滚轮', '轮轴穿过轮毂，橡胶轮套包住轮毂，方便手指拨动。'],
        [42, '10  滚轮编码器', '轮轴的一端接入编码器，另一端搭在中键微动上。'],
        [47, '04  电路板', '传感器随电路板落到透镜上方，光路与底壳开口对齐。'],
        [55, '16 · 17  电池触点', '弹簧和触片分列斜槽的两端。'],
        [62, '21  内盖', '看内盖上的开口怎样对准滚轮和两颗黄色按钮。'],
        [71, '19  内盖螺钉', '尾部这颗螺钉把内盖固定在底壳上。'],
        [75, '18 · 20  电池与接收器', '电池平头抵住弹簧。旁边的小槽用来收纳 USB 接收器。'],
        [86, '22 · 23  左右键区', '看上盖下的两根小柱，分别对准哪一颗黄色按钮？'],
        [90, '24  磁吸上盖', '上盖整片落下，滚轮从中间的开口露出来。'],
        [99, '装配完成', '左右键连在同一片上盖上，中间的细缝让它们可以分别按下。'],
      ],
      stops: [
        [0, '零件'],
        [15, '底壳'],
        [32, '电路'],
        [71, '内盖'],
        [82, '电池'],
        [100, '合盖'],
      ],
      mount: mountAssembly,
    },
    drawing: {
      cues: [[0, '蓝牙光电鼠标', '24 个标注包括零件和按键区。点 22 号试按，点空白处看回弹。']],
      stops: [],
      mount: mountDrawing,
    },
    operation: {
      cues: [
        [0, '鼠标怎样知道自己动了？', '橙圈标出了底部的光窗。传感器透过它观察桌面。'],
        [5, '照亮桌面', '光源斜着照向桌面，让细小的起伏更容易辨认。'],
        [16, '记住桌面纹理', '反射光经过透镜，在传感器上形成一幅小图像。'],
        [29, '向右移动鼠标', '跟着传感器看，固定在桌面上的橙色小点向左移动。'],
        [54, '对照前后两张图', '传感器比较纹理的位置变化，算出鼠标向右移了多少。'],
        [68, '蓝牙传送位移', '鼠标通过蓝牙把移动的方向和距离发给电脑。'],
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
