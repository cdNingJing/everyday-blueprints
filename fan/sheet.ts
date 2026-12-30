import { section, driveCut } from './section'
import { callout, label, makeProduct, parts } from './product'
import { plan } from './plan'
import { frontProjection, ink, path, part, type Point } from './projection'

const anchors: Point[] = [
  [-52, -80],
  [-34, 15],
  [-8, -115],
  [37, 23],
  [46, -96],
  [12, -9],
  [98, -53],
  [95, 178],
  [145, 263],
  [81, -31],
  [99, 13],
  [69, 9],
  [174, 21],
  [167, -73],
  [107, 72],
  [20, 245],
  [0, 169],
]
const thin = (d: string) => path(d, 'none', '#486376', 0.34)
const axes = (w: number, h: number) =>
  path(
    `M${-w} 0H${w}M0 ${-h}V${h}`,
    'none',
    '#50697c',
    0.76,
    'stroke-dasharray="13 3 2 3" pointer-events="none"',
  )
const group = (x: number, y: number, k: number, body: string) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`

function dimension(
  x: number,
  y: number,
  width: number,
  depth: number,
  caption: string,
  vertical = false,
) {
  return `<g transform="translate(${x} ${y}) rotate(${vertical ? -90 : 0})" pointer-events="none">
 ${thin(`M0 ${depth}V-2M${width} ${depth}V-2M0 0H${width}`)}
 ${path(`M0 0l4 -0.72v1.44ZM${width} 0l-4 -.72v1.44Z`, ink, 'none')}
 ${label(width / 2, -2, caption, 'middle', 'style="font-size:calc(var(--legend)*.88)"')}</g>`
}

function identify(
  origin: Point,
  k: number,
  id: number,
  x: number,
  y: number,
  end = false,
  short = false,
) {
  const [a, b] = anchors[id - 1]
  const text = String(id) + (short ? '' : ' ' + parts[id - 1])
  return part(
    id,
    callout([origin[0] + k * a, origin[1] + k * b], x, y, text, end ? 'end' : 'start'),
  )
}

export function mountDrawing(svg: SVGSVGElement) {
  const front = makeProduct(frontProjection).svg.replace('id="fan-product"', 'id="elevation"')
  const top = plan
  return (_p: number, tall: boolean) => {
    const center = tall ? 73 : 84
    const y = tall ? 80 : 84
    const s = tall ? 0.313 : 0.355
    const sx = tall ? 191 : 220
    const sectionTag = (id: number, x: number, v: number, right = false) =>
      identify([sx, y], s, id, x, v, right, tall)
    const motor: Point = tall ? [100, 260] : [379, 63]
    const mag = tall ? 1.02 : 0.726
    const driveTag = (id: number, x: number, v: number, right = false) =>
      identify(motor, mag, id, x, v, right)
    const topX = tall ? 77 : 411,
      topY = tall ? 381 : 184
    const cut = tall ? 190 : 210
    const frame = `${group(center, y, s, front + axes(187, 184))}
  ${dimension(center - 170 * s, 15, 340 * s, y - 16, '⌀340')}
  ${dimension(tall ? 13 : 12, y + 295 * s, 465 * s, center - (tall ? 14 : 13), '465', true)}
  ${label(center, cut, '正视图')}
  ${group(sx, y, s, section)}
  ${label(sx + 70 * s, cut, '纵剖视图')}
  ${sectionTag(1, tall ? 152 : 154, 40)}
  ${sectionTag(3, tall ? 171 : 176, 22)}
  ${sectionTag(2, 151, 103)}
  ${sectionTag(5, tall ? 234 : 250, 21, true)}
  ${sectionTag(7, tall ? 259 : 278, 38, true)}
  ${sectionTag(8, tall ? 282 : 310, 149, true)}
  ${sectionTag(9, tall ? 285 : 329, tall ? 171 : 186, true)}
  ${sectionTag(13, tall ? 291 : 331, 95, true)}
  ${sectionTag(14, tall ? 291 : 331, 53, true)}
  ${sectionTag(15, tall ? 291 : 329, 127, true)}
  ${sectionTag(16, tall ? 154 : 153, tall ? 174 : 186)}
  ${sectionTag(17, tall ? 155 : 155, tall ? 147 : 153)}
  ${dimension(sx - 61 * s, cut - 11, 258 * s, cut - 11 - (y + 295 * s), '258')}
  ${group(motor[0], motor[1], mag, driveCut)}
  ${driveTag(4, tall ? 11 : 343, tall ? 209 : 17)}
  ${driveTag(10, tall ? 287 : 493, tall ? 209 : 20, true)}
  ${driveTag(6, tall ? 10 : 343, tall ? 319 : 108)}
  ${driveTag(11, tall ? 285 : 489, tall ? 319 : 108, true)}
  ${driveTag(12, tall ? 179 : 431, tall ? 322 : 119, true)}
  ${label(tall ? 137 : 407, tall ? 207 : 10, '轴端局部放大')}
  ${group(topX, topY, tall ? 0.278 : 0.285, top + axes(184, 0))}
  ${label(topX, tall ? 415 : 211, '俯视图')}
  ${
    tall
      ? label(152, 356, '三叶台扇 · 总装配图', 'start') +
        label(152, 379, '名义叶径 12 英寸', 'start') +
        label(152, 402, '参考尺寸 / mm', 'start')
      : thin('M10 216H490') +
        label(12, 231, '三叶台扇 · 总装配图', 'start') +
        label(250, 231, '名义叶径 12 英寸') +
        label(488, 231, '教学复原 · 参考尺寸 / mm', 'end')
  }
  `
    svg.innerHTML = frame
  }
}
