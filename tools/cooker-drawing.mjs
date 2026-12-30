// A3 drawing in paper millimetres. The assembly's nominal scale is 1:2.
// Rebuild with node tools/cooker-drawing.mjs. No meshes or rendered images.
import { mkdir, writeFile } from 'node:fs/promises'
import { getSpringSection } from '../rice-cooker-drawing/pot-geometry.ts'

const path = (d, style = 'edge') => '<path class="' + style + '" d="' + d + '"/>'
const line = (d) => path(d, 'fine')
const axis = (d) => path(d, 'axis')
const rect = (x, y, w, h, r = 0, style = 'edge') =>
  `<rect class="${style}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`
const circle = (x, y, r, style = 'edge') =>
  `<circle class="${style}" cx="${x}" cy="${y}" r="${r}"/>`
const text = (x, y, label, size = 3.5, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}">${label}</text>`
const group = (transform, content) => `<g transform="${transform}">${content}</g>`
const move = (x, y, content) => group(`translate(${x} ${y})`, content)
// Keep hatching parallel on both sides of one part.
const both = (s) => s + group('scale(-1 1)', s.replaceAll('url(#h', 'url(#mirror-h'))
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const part = (id, s) => `<g data-item="${id}">${s}</g>`
const dim = (x1, x2, y, y1, y2, value) => {
  const ext = (x, y0) => `M${x} ${y0}V${y + 2 * Math.sign(y - y0)}`
  return (
    line(ext(x1, y1) + ext(x2, y2)) +
    `<path class="dimension" marker-start="url(#arrow)" marker-end="url(#arrow)" d="M${x1} ${y}H${x2}"/>` +
    text((x1 + x2) / 2, y - 1.3, value, 3.8)
  )
}
const leader = (id, x, y, end, level, side = 1) => {
  const stem = end - side * 10
  return part(
    id,
    `<g class="call"><path class="fine" d="M${x} ${y}L${stem} ${level}H${end}"/>` +
      circle(x, y, 0.69, 'solid') +
      rect(Math.min(stem, end) - 1, level - 8, 12, 10, 1, 'hit') +
      text((end + stem) / 2, level - 1.2, id, 5) +
      '</g>',
  )
}
const screw = (x, y, r = 1.3) =>
  move(x, y, circle(0, 0, r, 'fine') + line('M-.82 0H.82M0 -.82V.82'))
const contour = (d, n, detail) =>
  `<path class="edge" fill="url(#h${n}${detail ? 'd' : ''})" d="${d}"/>`

const DETAIL_RADIUS = 46
const DETAIL_SCALE = 4
const DETAIL_Y = 85.5
const PICK_RADIUS = DETAIL_RADIUS / DETAIL_SCALE
const PICK_OFFSET = PICK_RADIUS / Math.SQRT2
const SPRING_TIP_Y = getSpringSection(0, true).labelY

function sectionBase(detail = false) {
  const section = (d, h) => contour(d, h, detail)
  // The aluminum pan contacts both the plate annulus and the movable central head.
  const pan = part(
    3,
    section(
      'M-60 23H-55Q-53.4 23 -53.4 25L-51.4 67Q-51 78.5 -40 78.5H40Q51 78.5 51.4 67L53.4 25Q53.4 23 55 23H60V24.5H55L53 67Q52.5 80 40 80H-40Q-52.5 80 -53 67L-55 24.5H-60Z',
      1,
    ),
  )
  const plate = part(
    6,
    both(
      section('M9.5 80H40L43 79.72V84L40 86H36V87H24V85.5H13V87H9.5Z', 2) +
        circle(30, 83.4, 1.84, 'paper') +
        circle(30, 83.4, 1.12, 'fine') +
        circle(30, 83.4, 0.35, 'solid') +
        section('M35 86H39V92H35Z', 2) +
        line('M36.2 87.5H37.8V92H36.2Z'),
    ),
  )
  const thermostat = part(
    7,
    path(
      'M-7 80H7L7.6 80.6V82.5H5V89.3L4 90.3H2V96.5H3.3V97.3H-3.3V96.5H-2V90.3H-4L-5 89.3V82.5H-7.6V80.6Z',
      'paper',
    ) +
      line('M-7.6 81.3H7.6M-5 83.4H5M-5 88.3H5M-4 89.2H4M-2 94.2H2') +
      both(section('M5.4 80H7L7.6 80.6V82.5H5.4Z', 3)),
  )
  const { turns, radius } = getSpringSection(0, detail)
  const coil = part(
    8,
    turns
      .map(
        ({ left, right, wire }) =>
          path(wire, detail ? 'paper' : 'fine') +
          circle(-6.6, left, radius, 'solid') +
          circle(6.6, right, radius, 'solid'),
      )
      .join(''),
  )
  const bracket = part(
    9,
    both(section('M2.6 92H39V93.5H2.6Z', 3)) +
      both(
        path('M35.6 92V89H38.4V92M34.9 93.5V94.5Q37 96.2 39.1 94.5V93.5') +
          line('M36.7 95V94.2H37.3V95'),
      ),
  )
  return pan + plate + bracket + thermostat + coil
}
function handle() {
  return part(
    4,
    both(
      path('M63.9 31H68Q70 31 71 32H80Q82 32 82 34V40Q82 42 80 42H74L69 46H64Z', 'paper') +
        line('M64 33H68L70 34H82M64 43H68L73 40H82M68 31V43') +
        repeat(5, (i) => line(`M${71 + 2 * i} 34.5v3.5`)),
    ),
  )
}
const grip = 'M-21 13V4Q-21 0 -17 0H17Q21 0 21 4V13H15V6Q15 5 14 5H-14Q-15 5 -15 6V13Z'
function topShell(cut) {
  const lid = 'M-57 23V21H-54Q-52 12 0 12Q52 12 54 21H57V23H-55Z'
  return (
    part(
      2,
      cut
        ? contour(
            'M-57 23V21H-54Q-52 12 0 12Q52 12 54 21H57V23H54Q52 13.3 0 13.3Q-52 13.3 -54 23Z',
            2,
            false,
          )
        : path(lid, 'paper') +
            line('M-54 21H54M-52 19.4H52') +
            path('M30 14V12.6H37V15.4M31 12.6V12H36V12.6', 'paper'),
    ) +
    part(
      1,
      (cut
        ? contour(grip, 3, false)
        : path(grip, 'paper') + line('M-19.6 11V4Q-19.6 1.5 -17 1.5H17Q19.6 1.5 19.6 4V11')) +
        both(
          rect(14.2, 11.6, 7.6, 1.8, 0.42, 'paper') +
            (cut
              ? path('M17.1 13.4V8H18.9V13.4M16.2 13.4V14.7Q18 16 19.8 14.7V13.4', 'paper') +
                axis('M18 5V17')
              : ''),
        ),
    )
  )
}
const casing = 'M-64 30H64V94Q64 101 57 101H-57Q-64 101 -64 94Z'
const trim = 'M-65 26Q-65 24.5 -63.5 24.5H63.5Q65 24.5 65 26V29Q65 30 64 30H-64Q-65 30 -65 29Z'
const sole = 'M-58 101H58V103L55 105H-55L-58 103Z'
const foot = 'M39 105H50L49 109L48 110H40Z'
function elevation() {
  const switchPanel = part(
    10,
    rect(-20, 47, 40, 46, 4, 'paper') +
      rect(-18.5, 48.5, 37, 43, 3, 'fine') +
      rect(-16, 51, 32, 18, 2, 'fine') +
      both(circle(8.5, 56.5, 2.95) + circle(8.5, 56.5, 1.9, 'fine')) +
      text(-8.5, 65, '煮饭', 3.1) +
      text(8.5, 65, '保温', 3.1) +
      rect(-12, 72, 24, 16, 2) +
      rect(-8.5, 74, 17, 12, 1, 'fine') +
      rect(-9.8, 77, 19.6, 6, 0.9, 'paper') +
      repeat(8, (i) => line('M' + (i * 2 - 7) + ' 78v4')) +
      both(screw(15.5, 85) + screw(15.5, 74)),
  )
  return (
    part(
      5,
      path(casing, 'paper') +
        path(trim, 'paper') +
        line('M-65 27.7H65M-64 32H64M-64 94H64M-63.8 96H63.8M-62 99H62') +
        both(screw(58, 38, 1.55) + screw(58, 87, 1.55)),
    ) +
    handle() +
    part(3, rect(-60, 23, 120, 1.5, 0.5)) +
    topShell(false) +
    part(9, path(sole) + line('M-57 103H57') + both(path(foot) + line('M40 108H49'))) +
    switchPanel +
    axis('M0 -4V-0.2M0 5.6V46M0 94V111M-84 37H-56M56 37H84') +
    dim(-82, 82, -9, 31, 31, '328') +
    group('rotate(-90)', dim(-110, 0, -91, 51, 22, '220')) +
    dim(-64, 64, 116, 95, 95, '⌀256') +
    leader(10, 18.6, 79.2, 91, 68) +
    leader(9, 45, 107.5, 91, 103)
  )
}
function section() {
  return (
    part(
      5,
      both(
        contour('M64 29V94Q64 101 57 101H52V99.7H57Q62.7 99.7 62.7 94V29Z', 1, false) +
          contour('M65 30H61V27H59V31H56.6V26L57.4 24.5H64Q65 24.5 65 26Z', 2, false) +
          contour('M56.6 31H57.6V87Q57.6 92 52.6 92H39V93.5H53Q59 93.5 59 87V31H57.6Z', 3, false),
      ),
    ) +
    part(
      4,
      both(
        contour(
          'M64 31H68Q70 31 71 32H80Q82 32 82 34V40Q82 42 80 42H74L69 46H64V43H68L73 40H80V34H70L68 33H64Z',
          2,
          false,
        ) +
          contour('M64 33H68L70 34H72V40H64V39.2H70L71 38L70 36.8H64Z', 2, false) +
          path('M61 36H62.7V36.8H69.4V39.2H62.7V40H61Z', 'paper') +
          line('M64 37.2H69.4M64 38.8H69.4') +
          axis('M59.8 38H74'),
      ),
    ) +
    part(
      9,
      contour('M-58 101H58V103L55 105H-55L-58 103Z', 2, false) +
        both(contour(foot, 3, false) + path('M53 99.7V94H55V99.7M51 94H56') + screw(54, 97, 0.9)),
    ) +
    sectionBase() +
    topShell(true) +
    axis('M0 -4V114') +
    leader(1, -18.6, 3, -98, 1, -1) +
    leader(2, -36, 15, -98, 14, -1) +
    leader(3, -53.5, 42, -98, 57, -1) +
    leader(4, 77, 33, 99, 26) +
    leader(5, 63.4, 66, 99, 57) +
    leader(6, 30, 81, 99, 74) +
    leader(7, 3.5, 86, 99, 90) +
    leader(8, 6.6, SPRING_TIP_Y, 99, 105) +
    circle(0, DETAIL_Y, PICK_RADIUS, 'fine') +
    line(`M${-PICK_OFFSET} ${DETAIL_Y + PICK_OFFSET}L-26 113H-36`) +
    text(-31, 111, 'Ⅰ', 4.8)
  )
}
function plan() {
  return (
    part(
      4,
      both(
        path('M61.4 -17H78Q82 -17 82 -13V13Q82 17 78 17H61.4Z', 'paper') +
          line('M65 -15H78Q80 -15 80 -13V13Q80 15 78 15H65') +
          repeat(6, (i) => line('M68 ' + (i * 4 - 10) + 'h10')),
      ),
    ) +
    part(
      10,
      path('M-20 59H20V68Q20 70 18 70H-18Q-20 70 -20 68Z', 'paper') +
        rect(-9.8, 69, 19.6, 4, 0.9, 'paper') +
        line('M-18 67H18'),
    ) +
    part(5, circle(0, 0, 65, 'paper') + circle(0, 0, 63.4, 'fine')) +
    part(3, circle(0, 0, 60, 'paper') + circle(0, 0, 58.5, 'fine')) +
    part(
      2,
      circle(0, 0, 57, 'paper') +
        circle(0, 0, 54, 'fine') +
        circle(0, 0, 51.6, 'fine') +
        circle(33.5, -16, 3.5) +
        circle(33.5, -16, 2.5, 'fine') +
        circle(33.5, -16, 0.6, 'solid') +
        repeat(6, (i) =>
          move(33.5, -16, group('rotate(' + i * 60 + ')', circle(1.6, 0, 0.46, 'solid'))),
        ),
    ) +
    part(
      1,
      both(rect(14.2, -6, 7.6, 12, 1.5, 'paper')) +
        rect(-21, -3.3, 42, 6.6, 2, 'paper') +
        rect(-19.5, -2, 39, 4, 1.2, 'fine'),
    ) +
    axis('M-87 0H87M0 -67V74') +
    both(path('M83 0H90', 'cut') + '<path class="fine" d="M87 14V.3" marker-end="url(#arrow)"/>') +
    text(-87, 19, 'A', 5) +
    text(87, 19, 'A', 5)
  )
}
function detail() {
  const labels = [
    ['内锅底', -18, -25, -49, -37],
    ['发热盘', 40.5, -13, 53, -32],
    ['感温头', -11, -18, -54, -27],
    ['外弹簧', 6.6 * DETAIL_SCALE, (SPRING_TIP_Y - DETAIL_Y) * DETAIL_SCALE, 48, 35],
  ]
  return (
    circle(0, 0, DETAIL_RADIUS, 'fine') +
    `<g clip-path="url(#enlarged)" class="enlarged"><g transform="scale(${DETAIL_SCALE}) translate(0 -${DETAIL_Y})">${sectionBase(true)}</g>${axis('M0 -50V50')}</g>` +
    text(0, -53, 'Ⅰ   2∶1', 4.5) +
    labels
      .map(([name, x, y, to, level], i) => {
        const sign = Math.sign(to)
        return part(
          [3, 6, 7, 8][i],
          line(`M${x} ${y}L${to - sign * 12} ${level}H${to}`) +
            circle(x, y, 0.7, 'solid') +
            text(to - sign * 6, level - 1.1, name, 3.4),
        )
      })
      .join('')
  )
}
function schedule() {
  const entries = [
    ['锅盖提手', 1, '隔热件'],
    ['锅盖', 1, '带排气孔'],
    ['内锅', 1, '铝制'],
    ['侧把手', 2, '左右对称'],
    ['锅身组件', 1, '含内罩'],
    ['发热盘', 1, '铸入式'],
    ['中央温控器', 1, '含感温头'],
    ['外弹簧', 1, '圆柱压簧'],
    ['底座组件', 1, '含支承件'],
    ['开关组件', 1, '含面板'],
  ]
  const row = ([name, count, info], id, y) =>
    part(
      id,
      rect(0, y - 8, 108, 8, 0, 'hit') +
        text(6, y - 2.4, id) +
        text(34, y - 2.4, name) +
        text(62, y - 2.4, count) +
        text(89, y - 2.4, info, 3.2),
    )
  return (
    '<g id="schedule">' +
    rect(0, 0, 108, 88) +
    line('M12 0V88M56 0V88M68 0V88') +
    repeat(10, (i) => line('M0 ' + (8 + i * 8) + 'H108')) +
    entries.map((entry, i) => row(entry, i + 1, 80 - i * 8)).join('') +
    text(6, 85.4, '序号') +
    text(34, 85.4, '名  称') +
    text(62, 85.4, '数量') +
    text(89, 85.4, '备  注') +
    '</g>'
  )
}
function titleBlock() {
  return (
    rect(0, 0, 180, 37) +
    path('M52 0V37M130 0V37M52 24H180') +
    line('M0 12H52M0 24H52M17 0V37M130 12H180M155 0V12M155 24V37') +
    text(8.5, 7.8, '图别') +
    text(34.5, 7.8, '装配图', 4) +
    text(8.5, 19.5, '用途') +
    text(34.5, 19.5, '教学示意', 4) +
    text(8.5, 32, '单位') +
    text(34.5, 32, 'mm', 4) +
    text(91, 11.4, '机械式电饭煲', 6.5) +
    text(91, 19.1, '总装配图', 4) +
    text(91, 32.3, '万物图纸', 4.4) +
    text(142.5, 4.5, '比例', 3) +
    text(142.5, 10, '1∶2', 4.1) +
    text(167.5, 4.5, '图幅', 3) +
    text(167.5, 10, 'A3', 4.1) +
    text(155, 20.2, 'RC-01-00', 5) +
    text(142.5, 32, '第 1 张') +
    text(167.5, 32, '共 1 张')
  )
}
const hatches = [1, 2, 3]
  .flatMap((i) =>
    [false, true].map((detail) => {
      const k = detail ? 0.25 : 1
      const step = (i === 3 ? 3 : 1.95) * k
      return [1, -1]
        .map((direction) => {
          const prefix = direction === 1 ? '' : 'mirror-'
          const angle = (i === 2 ? 45 : -45) * direction
          return `<pattern id="${prefix}h${i}${detail ? 'd' : ''}" patternUnits="userSpaceOnUse" width="${step}" height="${step}" patternTransform="rotate(${angle})"><path d="M0 ${step / 2}H${step}" stroke="#152029" stroke-width="${0.25 * k}"/></pattern>`
        })
        .join('')
    }),
  )
  .join('')
const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" aria-label="机械式电饭煲教学总装配图">
<title>机械式电饭煲 · 总装配图 RC-01-00</title>
<defs>
<style>
 .edge,.paper,.axis,.dimension,.fine,.cut{stroke:#152029;stroke-width:.5;stroke-linecap:round;stroke-linejoin:round}
 .paper{fill:#fff}.solid{fill:#152029}.axis,.dimension,.fine{stroke-width:.25}.axis{stroke-dasharray:11 2 .5 2}
 .cut{stroke-width:1}.hit{fill:transparent;stroke:none}
 .enlarged .edge,.enlarged .paper{stroke-width:.125}.enlarged .fine{stroke-width:.0625}
 text{fill:#152029;stroke:none;font-family:'Microsoft YaHei','Noto Sans CJK SC',sans-serif;letter-spacing:.08px}
</style>
<marker id="arrow" viewBox="0 0 4 1.2" markerWidth="4" markerHeight="1.2" markerUnits="userSpaceOnUse" refX="4" refY=".6" orient="auto-start-reverse"><path fill="#152029" d="M0 0L4 .6L0 1.2Z"/></marker>
<clipPath id="enlarged"><circle r="${DETAIL_RADIUS}"/></clipPath>
${hatches}
</defs>
<rect width="420" height="297" fill="white"/>
<g fill="none">
<g id="frame">${rect(10, 10, 400, 277, 0, 'cut')}</g>
${move(109, 27, `<g id="front">${elevation()}</g>`)}
${move(109, 212, `<g id="top">${plan()}</g>`)}
${move(303, 27, `<g id="section">${section()}${text(0, -8, 'A—A', 5)}</g>`)}

${move(245, 197, `<g id="detail">${detail()}</g>`)}
${move(302, 162, schedule())}
<g id="notes-block">${text(302, 146, '图样说明', 3.8, 'start')}
${text(302, 152, '1. 尺寸为教学设计值，非实物实测值。', 3.2, 'start')}
${text(302, 157.5, '2. 省略电路、连杆及部分紧固件。', 3.2, 'start')}
${move(230, 250, titleBlock())}</g>
</g></svg>`
await mkdir('rice-cooker-drawing', { recursive: true })
await writeFile('rice-cooker-drawing/assembly.svg', drawing)
