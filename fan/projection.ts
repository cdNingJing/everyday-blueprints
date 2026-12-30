// Two-point perspective. X runs across the guard, Y points down and Z runs along the shaft.
// Vertical lines remain vertical. The two horizontal directions meet at the eye level.
export type Point = [number, number]
export type Project = (x: number, y: number, z: number) => Point
export const rad = Math.PI / 180
export const ink = '#193548',
  sea = '#266782',
  paper = '#fcfdfd',
  silver = '#e3ecf0',
  steel = '#a9bec8',
  orange = '#c65b26'
export const fmt = (n: number) => Math.round(n * 100) / 100
export const repeat = (count: number, draw: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join('')
export function perspective(azimuth: number, origin: number, distance = 2350, eye = 390): Project {
  const a = azimuth * rad,
    c = Math.cos(a),
    s = Math.sin(a)
  return (x, y, z) => {
    const t = z - origin,
      k = distance / (distance + t * c - x * s)
    return [(t * s + x * c) * k, (y + eye) * k - eye]
  }
}
export const frontProjection: Project = (x, y) => [x, y]
export const overProjection: Project = (x, _y, z) => [x, -z]
export function turnHead(view: Project, degrees: number, offset = 0): Project {
  const a = degrees * rad,
    c = Math.cos(a),
    s = Math.sin(a)
  return (x, y, z) => view(x * c + (z - 107) * s, y - offset, 107 + (z - 107) * c - x * s)
}
export const shift =
  (view: Project, depth: number): Project =>
  (x, y, z) =>
    view(x, y, z - depth)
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
export function circleAt([x, y]: Point, r: number, fill: string, stroke = ink, width = 0.8) {
  return `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
}
export function at(view: Project, a: number, r: number, z: number) {
  return view(Math.sin(a) * r, -Math.cos(a) * r, z)
}
// Four cubic arcs keep each ring editable and compact in the SVG.
export function ring(view: Project, r: number, z: number) {
  const t = 0.55228475 * r
  const p = (x: number, y: number) => xy(view(x, y, z))
  return `M${p(0, -r)}C${p(t, -r)} ${p(r, -t)} ${p(r, 0)}S${p(t, r)} ${p(0, r)}C${p(-t, r)} ${p(-r, t)} ${p(-r, 0)}S${p(-t, -r)} ${p(0, -r)}Z`
}
export function barrel(
  view: Project,
  front: number,
  rear: number,
  r: number,
  face = paper,
  wall = silver,
) {
  const a = xy(at(view, Math.PI, r, rear)),
    b = xy(at(view, 0, r, front))
  const t = 0.55228475 * r
  const p = (x: number, y: number) => xy(view(x, y, rear))
  const side = `M${b}L${p(0, -r)}C${p(t, -r)} ${p(r, -t)} ${p(r, 0)}S${p(t, r)} ${a}L${xy(at(view, Math.PI, r, front))}Z`
  return path(side, wall) + path(ring(view, r, front), face)
}
export const ease = (p: number, from: number, to: number) => {
  const k = Math.max(0, Math.min(1, (p - from) / (to - from)))
  return k * k * (3 - 2 * k)
}
