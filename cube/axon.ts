// Parallel projection onto the drawing plane. These two-dimensional basis
// vectors also drive the top view's clockwise quarter-turn.
type Cell = [number, number, number]
type Point = [number, number]
const azimuth = (34 * Math.PI) / 180
const sine = 0.5
const vertical = Math.sqrt(1 - sine * sine)
const half = 20.65
const ink = '#182e3c'
const palette = [
  ['#38a18a', '#4384bd'], // left, right
  ['#ef9242', '#de5b43'], // back, front
  ['#f3c753', '#fffef8'], // bottom, top
]
const round = (n: number) => Math.round(n * 1000) / 1000
const pair = (a: Point) => a.map(round).join(' ')
const times = (v: Point, k: number): Point => [v[0] * k, v[1] * k]

function axes(degrees: number) {
  const a = azimuth + (degrees * Math.PI) / 180
  const c = Math.cos(a),
    s = Math.sin(a)
  const basis: Point[] = [
    [c, s * sine],
    [-s, c * sine],
    [0, -vertical],
  ]
  const toward = [s * vertical, c * vertical, sine]
  function project([x, y, z]: Cell): Point {
    return [c * x - s * y, (s * x + c * y) * sine - z * vertical]
  }
  const depth = ([x, y, z]: Cell) => x * toward[0] + y * toward[1] + z * toward[2]
  return { basis, toward, project, depth }
}
const rest = axes(0)
export const project = rest.project
const cells: Cell[] = []
for (const z of [-1, 0, 1])
  for (const y of [-1, 0, 1])
    for (const x of [-1, 0, 1]) {
      if (x || y || z) cells.push([x, y, z])
    }
const kind = ([x, y, z]: Cell) => Math.abs(x) + Math.abs(y) + Math.abs(z)
const paintOrder = (view: ReturnType<typeof axes>) => (a: Cell, b: Cell) =>
  view.depth(a) - view.depth(b)
cells.sort(paintOrder(rest))

const shell = ['#334756', '#263946', '#526774']
const track = `<circle r="6.4" fill="#fff" stroke="${ink}" stroke-width=".75"/><circle r="3.7" fill="${ink}"/>`
const recess = `<rect x="-17" y="-17" width="34" height="34" rx="5" fill="none" stroke="#8298a2" stroke-width=".52"/>`
const socket = `<circle r="14.8" fill="#142935" stroke="#b5c4c9" stroke-width=".8"/>
<circle r="9" fill="#546c7b" stroke="#0d222f"/><circle r="4" fill="#0d222f"/>`
const head = `<g class="insert-screw"><circle r="8" fill="#e9b974" stroke="#162d3c"/>
<path d="M-4 0H4M0-4V4" fill="none" stroke="#283c46" stroke-width="2.2"/></g>`

function insert(color: string) {
  return `<rect x="-18.85" y="-18.85" width="37.7" height="37.7" rx="3.7" fill="var(--cube-tile,${color})" stroke="var(--cube-line,${ink})" stroke-width="var(--cube-weight,.42)"/>
 <path d="M-17.25 12V-13.5Q-17.25-17.25-13.5-17.25H13.5" fill="none" stroke="white" stroke-opacity=".5" stroke-width=".6"/>
 <path d="M17.5-12V13Q17.5 17.5 13 17.5H-13" fill="none" stroke="#193448" stroke-opacity=".25" stroke-width=".65"/>`
}

// Each visible plane is a flat SVG symbol. The fourth symbol is needed when the
// back (orange) face of the top row comes into view during its turn.
export function axonDefs() {
  let defs = ''
  for (let i = 0; i < 3; i++) {
    const face = `<rect x="-20.65" y="-20.65" width="41.3" height="41.3" rx="3.2" fill="${shell[i]}" stroke="${ink}" stroke-width=".87"/>`
    defs += `<g id="mould-${i}">${face}${recess}</g><g id="boss-${i}">${face}${socket}</g>`
    for (const sign of [-1, 1]) {
      const tile = insert(palette[i][sign === 1 ? 1 : 0])
      defs += `<g id="face-${i}-${sign}">${face}${tile}</g><g id="lid-${i}-${sign}">${tile}</g>`
    }
  }
  return `<defs>${defs}</defs>`
}

function geometry(view: ReturnType<typeof axes>) {
  const [x, y, z] = view.basis
  const planes = [
    [times(y, -1), times(z, -1)],
    [x, times(z, -1)],
    [x, y],
  ]
  const signs = view.toward.map((v) => (v > 0 ? 1 : -1))
  const transforms = planes.map(
    ([u, v], i) => `matrix(${pair(u)} ${pair(v)} ${pair(times(view.basis[i], half * signs[i]))})`,
  )
  // A dark underlay closes the seams where the three rounded faces meet.
  const [a, b, c] = view.basis.map((v, i) => times(v, signs[i] * half))
  const rim = [
    [1, 1, -1],
    [1, -1, -1],
    [1, -1, 1],
    [-1, -1, 1],
    [-1, 1, 1],
    [-1, 1, -1],
  ]
  const outline = rim
    .map(([i, j, k]) => pair([a[0] * i + b[0] * j + c[0] * k, a[1] * i + b[1] * j + c[1] * k]))
    .join('L')
  return { signs, transforms, outline: 'M' + outline + 'Z' }
}
const fitted = geometry(rest)
function pieceFaces(
  cell: Cell,
  shape: ReturnType<typeof geometry>,
  tracked: boolean,
  assembly: boolean,
) {
  const center = kind(cell) === 1
  const follow = tracked && cell[0] === 1 && cell[1] === 0 && cell[2] === 1
  return (
    `<path d="${shape.outline}" fill="${ink}" stroke="${ink}" stroke-width=".8"/>` +
    shape.signs
      .map((sign, i) => {
        const outer = cell[i] === sign
        let key = outer ? 'face-' + i + '-' + sign : 'mould-' + i
        if (outer && center && assembly) key = 'boss-' + i
        const lid =
          outer && center && assembly
            ? `<g class="floating-cap" data-direction="${i}"><g transform="${shape.transforms[i]}"><use class="insert-cap" href="#lid-${i}-${sign}"/></g></g>`
            : ''
        return `<g transform="${shape.transforms[i]}"><use href="#${key}"/>${lid ? head : ''}${follow && outer ? track : ''}</g>${lid}`
      })
      .join('')
  )
}

// A shortened view of the rib and retaining shoulder on the inward diagonal.
// The shoulder vanishes behind the adjoining pieces as the gap closes.
function inwardShoulder(cell: Cell) {
  const [x, y] = project(cell)
  const angle = (Math.atan2(-y, -x) * 180) / Math.PI
  const n = kind(cell)
  const ratio = Math.hypot(x, y) / Math.sqrt(n)
  const edge = n === 2
  const profile = edge
    ? `<path d="M16 -8H37V8H16Z" fill="#b4c9d2"/>
       <path d="M17 3H37V8H17Z" fill="#698793"/>
       <path d="M25 -8V2L33 -8M27 -1H37" fill="none"/>
       <path d="M32 -14Q43 0 32 14L37 14Q48 0 37 -14Z" fill="#8babb6"/>
       <path d="M35 10L40 10M38 1H42" fill="none"/>`
    : `<path d="M23 -6L48 -5V5L23 6Z" fill="#c0d2d9"/>
       <path d="M23 1H48V5L23 6Z" fill="#7695a5"/>
       <path d="M41 -10L47 -11Q53 0 47 11L41 10Q45 0 41 -10Z" fill="#8babb6"/>
       <path d="M41 10L47 11L49 5L43 5Z" fill="#526b78"/>`
  return `<g transform="rotate(${round(angle)}) scale(${round(ratio)} 1)" stroke="${ink}" stroke-width="1">${profile}</g>`
}

function piece(
  cell: Cell,
  view: ReturnType<typeof axes>,
  shape: ReturnType<typeof geometry>,
  tracked = false,
  assembly = false,
) {
  const type = kind(cell)
  const id = type === 1 ? 2 : type === 2 ? 6 : 7
  const position = times(view.project(cell), 42)
  const foot = assembly && type > 1 ? inwardShoulder(cell) : ''
  const body = pieceFaces(cell, shape, tracked, assembly)
  const art = view.depth(cell) < 0 ? body + foot : foot + body
  return `<g class="cube-piece${type === 1 ? '' : ' block'}" data-cell="${cell}" data-part="${id}" transform="translate(${pair(position)})">${art}</g>`
}

// Separate rear details, looking at the inner shoulder of an edge and a corner.
// The foot is hidden when the piece is seen from the outside of a fitted cube.
export function looseBlock(corner: boolean) {
  const cell: Cell = corner ? [-1, 1, 1] : [1, 0, 1]
  const neck = corner
    ? `<path d="M-8 -2L-43 21L-34 36L-6 16Z" fill="#a2b8c2"/>
   <path d="M-8 -2L-16 -7L-47 15L-43 21Z" fill="#e6eef1"/>
   <path d="M-46 12L-54 17Q-51 34-35 41L-26 35Q-42 27-46 12Z" fill="#90aeb9"/>
   <path d="M-46 12L-54 17Q-51 34-35 41L-33 33Q-45 26-46 12Z" fill="#526b78"/>
   <path d="M-45 18Q-42 27-30 34M-40 23L-23 12" fill="none"/>`
    : `<path d="M-18 -5L-42 10Q-44 12-40 17L-30 28L-3 16Z" fill="#a1b9c4"/>
   <path d="M-16 -11L-46 6L-41 12L-17 1Z" fill="#eff4f5"/>
   <path d="M-52 6Q-52 24-29 34L-20 28Q-38 20-41 1Z" fill="#7697a7"/>
   <path d="M-52 6L-45 9Q-43 22-25 32L-29 34Q-50 26-52 6Z" fill="#415c6c"/>
   <path d="M-44 8L-30 1M-38 16L-21 8M-29 24L-12 15" fill="none"/>`
  return (
    `<g stroke="#213a47" stroke-width=".9" transform="scale(${corner ? -1 : 1} 1)">${neck}</g>` +
    pieceFaces(cell, fitted, false, false)
  )
}
export function assembledCube() {
  return cells.map((cell) => piece(cell, rest, fitted)).join('')
}

export function turnCube(svg: SVGElement) {
  const top = cells.filter((c) => c[2] === 1)
  svg.innerHTML =
    cells
      .filter((c) => c[2] !== 1)
      .map((c) => piece(c, rest, fitted))
      .join('') + '<g class="upper-row"/>'
  const layer = svg.querySelector('.upper-row')!
  let last = -1
  return (degrees: number) => {
    if (degrees === last) return
    last = degrees
    const view = axes(degrees)
    const shape = geometry(view)
    layer.innerHTML = top
      .sort(paintOrder(view))
      .map((c) => piece(c, view, shape, true))
      .join('')
  }
}

function frame() {
  const branches = ([-1, 1] as const).flatMap((sign) =>
    rest.basis.map((v) => {
      const end = pair(times(v, sign * 29))
      return `<path d="M0 0L${end}" stroke="${ink}" stroke-width="12"/><path d="M0 0L${end}" stroke="#8dbeb8" stroke-width="10"/>`
    }),
  )
  return `<g data-part="1" stroke-linecap="round">${branches.join('')}<circle r="12" fill="#accfca" stroke="${ink}"/></g>`
}
export function assembleCube(svg: SVGElement) {
  const back = cells.filter((c) => rest.depth(c) < 0).length
  const parts = cells.map((c) => piece(c, rest, fitted, false, true))
  parts.splice(back, 0, frame())
  svg.innerHTML = parts.join('')
  const pieces = Array.from(svg.querySelectorAll('.cube-piece')).map((node, i) => ({
    node,
    dir: rest.project(cells[i]),
    type: kind(cells[i]),
  }))
  const heads = svg.querySelectorAll('.insert-screw')
  const caps = Array.from(svg.querySelectorAll<SVGGElement>('.floating-cap'), (group) => ({
    group,
    tile: group.querySelector('.insert-cap')!,
    dir: rest.basis[Number(group.dataset.direction)],
  }))
  return (body: number, edge: number, corner: number, screw: number, cap: number) => {
    const distances = [0, 42 + body, 42 + edge, 42 + corner]
    for (const item of pieces)
      item.node.setAttribute(
        'transform',
        `translate(${pair(times(item.dir, distances[item.type]))})`,
      )
    for (const bolt of heads) bolt.setAttribute('opacity', String(1 - screw))
    for (const { group, tile, dir } of caps) {
      group.setAttribute('transform', `translate(${pair(times(dir, 20 * cap))})`)
      tile.setAttribute('opacity', String(Math.min(1, 2 * (1 - cap))))
    }
  }
}
