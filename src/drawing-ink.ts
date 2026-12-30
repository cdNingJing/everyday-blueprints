export type Point = [number, number]
export const ink = '#193548',
  paper = '#fcfdfd',
  orange = '#c65b26'
export const fmt = (n: number) => Math.round(n * 100) / 100
export function xy([x, y]: Point) {
  return fmt(x) + ' ' + fmt(y)
}
export function line(points: Point[], closed = false) {
  return 'M' + points.map(xy).join('L') + (closed ? 'Z' : '')
}
export function path(d: string, fill = 'none', stroke = ink, width = 1.12, extra = '') {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`
}
export function part(n: number, content: string) {
  return `<g data-part="${n}">${content}</g>`
}

export function label(x: number, y: number, title: string, anchor = 'middle', extra = '') {
  return `<text x="${fmt(x)}" y="${fmt(y)}" text-anchor="${anchor}" ${extra}>${title}</text>`
}
export function callout(
  point: [number, number],
  x: number,
  y: number,
  caption: string,
  anchor: 'start' | 'end' | 'middle' = 'middle',
  active = false,
  { clearance = 8, via = [] }: { clearance?: number; via?: Point[] } = {},
) {
  const color = active ? orange : '#476679'
  const side = anchor === 'start' ? 1 : anchor === 'end' ? -1 : 0
  const bend = y < point[1] ? y + 4 : y - clearance
  const end = x + side * 9
  return (
    path(line([point, ...via, [end, bend], [x, bend]]), 'none', color, active ? 0.75 : 0.42) +
    `<circle cx="${fmt(point[0])}" cy="${fmt(point[1])}" r="1.42" fill="${active ? orange : ink}" stroke="${paper}" stroke-width=".45"/>` +
    label(x, y, caption, anchor, active ? 'style="fill:#af4216;font-weight:650"' : '')
  )
}
