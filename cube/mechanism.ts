// Plane through the core, parallel to the front. Four edge pieces intersect it, no corners.
const ink = '#1e3444'
const sides = ['#fffef8', '#548cc5', '#ecc356', '#37a08d']
export const red = '#d95b40'
const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('')
const radial = (draw: (i: number) => string) =>
  repeat(4, (i) => `<g transform="rotate(${90 * i})">${draw(i)}</g>`)

export const defs = `<defs>
<pattern id="shell" width="2.1" height="2.1" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
  <rect width="2.1" height="2.1" fill="#e6edef"/><path d="M.3 0V2.1" stroke="#537080" stroke-width=".27"/>
</pattern>
<pattern id="core" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
  <rect width="2" height="2" fill="#b7ded9"/><path d="M1 0V2" stroke="#257770" stroke-width=".38"/>
</pattern>
</defs>`

export function makeAxle() {
  return `<g data-part="1">
  ${radial(
    () => `<path d="M-5.6 -8V-21.5L-6.7 -22.6V-25H6.7V-22.6L5.6 -21.5V-8Z" fill="url(#core)"/>
  <path d="M-2.6 -25V-12L0 -10.6L2.6 -12V-25" fill="#fff"/>
  <path d="M-5.5 -21.4H-2.8M2.8 -21.4H5.5" stroke-width=".36"/>`,
  )}
  <circle r="11" fill="#cae6e1"/><circle r="8.5" fill="url(#core)"/>
  <circle r="6" fill="#fff"/><circle r="3.4" fill="#407b7a"/><circle r="2.55" fill="white"/>
  </g>`
}

function coil(path: string, back = false) {
  return `<path d="${path}" stroke-width="1.5" fill="none"/>
    <path d="${path}" stroke="${back ? '#cd8246' : '#ffbc6d'}" stroke-width=".81" fill="none"/>`
}

// The lip flexes inwards until it has passed the rim of the center piece.
export function capProfile(gap = 0) {
  const flex = 1.15 * ease(gap, 0.1, 0.6) * (1 - ease(gap, 3.6, 5.4))
  const edge = 15.8 - flex,
    inner = 14 - flex,
    tip = 17.2 - flex
  return `M-20 -59V-60Q-20 -62.5 -17 -62.5H17Q20 -62.5 20 -60V-59
    H15.8L${edge} -55.4H${tip}L${edge} -53.6H${inner}L14 -59
    H-14L-${inner} -53.6H-${edge}L-${tip} -55.4H-${edge}L-15.8 -59Z`
}

export const looseWasher = `<ellipse cx="0" cy="-48" rx="7" ry="3" fill="#fff"/>
       <path d="M-7 -49.6V-48a7 3 0 0 0 14 0V-49.6a7 3 0 0 1 -14 0Z" fill="#d39749"/>
       <path d="M-7 -49.6a7 3 0 1 1 14 0a7 3 0 1 1 -14 0M-2.5 -49.6a2.5 1.2 0 1 0 5 0a2.5 1.2 0 1 0 -5 0" fill="#f7ce75" fill-rule="evenodd"/>`

export function makeCenter(i: number, exploded = false) {
  const washer = exploded
    ? looseWasher
    : '<path d="M-7 -50H-2.5V-48.4H-7ZM2.5 -50H7V-48.4H2.5Z" fill="#f7ce75"/>'
  const windings = repeat(6, (j) => `M-6 ${-35.6 - 2.35 * j}l12 -1.4`)
  const returns = repeat(5, (j) => {
    const y = -37 - 2.35 * j
    // The shank hides the middle of the rear half of each turn.
    return exploded ? `M6 ${y}l-12 -.95` : `M6 ${y}l-3.5 -.28m-5 -.39l-3.5 -.28`
  })
  return `<g data-part="2" class="housing">
  <path d="M-19.9 -59H19.9V-36Q19.9 -34 18 -33L9 -29V-25.6H-9V-29L-18 -33Q-19.9 -34 -19.9 -36Z" fill="url(#shell)"/>
  <path d="M-16.3 -59V-37L-7 -33L-3.1 -33V-25.6H3.1V-33H7L16.3 -37V-59" fill="#fff"/>
  <path d="M-16.3 -56H-18.2V-53H-16.3M16.3 -56H18.2V-53H16.3M-7 -33V-35H7V-33" fill="#cee0e5"/>
  <path d="M-12 -56V-37L-8.5 -35.3V-56M12 -56V-37L8.5 -35.3V-56" stroke-width=".3"/>
  </g>
  <g data-part="4" class="screw">
  <path d="M-2.1 -50V-14L0 -12.3L2.1 -14V-50Z" fill="#c3d3db"/>
  <path d="${repeat(7, (j) => `M-2.3 ${-14 - j * 1.48}l4.6 -1`)}" stroke-width=".36"/>
  <path d="M-6.5 -50V-52.4Q-5 -54 -1.2 -54V-52H1.2V-54Q5 -54 6.5 -52.4V-50Z" fill="#8196a5"/>
  </g>
  <g data-part="3" class="spring" stroke="#763c10" stroke-linecap="round">
  ${coil(returns, true)}${coil(windings)}
  </g>
  <g data-part="8" class="washer">
  ${washer}
  </g>
  <g data-part="5" class="cap">
  <path d="${capProfile()}" fill="${sides[i]}"/>
  </g>`
}
function makeEdge(i: number) {
  return `<g data-part="6" class="wing">
    <path d="M22 -58Q22 -62.5 26.5 -62.5H57Q62.5 -62.5 62.5 -57V-26.5Q62.5 -22 58 -22H36L28 -16L26.6 -12L23 -10Q20.2 -20.2 10 -23L12 -26.6L16 -28L22 -36Z" fill="url(#shell)"/>
    <path d="M25.3 -57.5H57.5V-25.3H37Q33 -32 25.3 -37Z" fill="white"/>
    <path d="M25.3 -52H52V-25.3M37 -25.3V-34L34 -37H25.3M52 -52L57.5 -57.5M52 -52L39 -39" stroke-width=".36"/>
    <circle cx="37" cy="-37" r="4.5" fill="url(#shell)"/><circle cx="37" cy="-37" r="2.1" fill="white"/>
    <path d="M23.6 -61Q24 -62.5 27 -62.5H56Q59 -62.5 60.5 -60.2H23.6Z" fill="${sides[i]}"/>
    <path d="M61 -23.6Q62.5 -24 62.5 -27V-56Q62.5 -59 60.2 -60.5V-23.6Z" fill="${sides[(i + 1) % 4]}"/>
    <path d="M15.5 -24.8Q21 -23 24.8 -15.5" stroke-width=".35"/>
  </g>`
}
export const mechanism = `<g stroke="${ink}" stroke-width=".64">
  ${makeAxle()}
  <g class="right-branch" transform="rotate(90)">${makeCenter(1)}</g>
  <g class="other-branches">
    ${radial((i) => (i === 1 ? '' : makeCenter(i)))}${radial(makeEdge)}
  </g>
  <path class="axis" d="M-69 0H69M0 -69V69" opacity=".65"/>
</g>`

export function tile(color: string) {
  return `<rect x="-20.5" y="-20.5" width="41" height="41" rx="4.5" fill="${ink}" stroke="${ink}" stroke-width=".5"/>
  <rect x="-18.8" y="-18.8" width="37.6" height="37.6" rx="3.2" fill="${color}"/>
  <path d="M-17 13V-13Q-17 -17 -13 -17H12" stroke="white" stroke-opacity=".35" stroke-width=".35" />`
}
export function makeFace(color: string) {
  return repeat(9, (i) => {
    const x = (i % 3) - 1,
      y = Math.floor(i / 3) - 1
    const part = x && y ? 7 : x || y ? 6 : 2
    return `<g class="block" data-part="${part}" transform="translate(${x * 42} ${y * 42})">${tile(color)}</g>`
  })
}
export function ease(p: number, a: number, b: number) {
  const k = Math.min(1, Math.max(0, (p - a) / (b - a)))
  return k * k * (3 - 2 * k)
}
export function setGroupPosition(node: Element, x: number, y: number, scale = 1) {
  node.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`)
}
