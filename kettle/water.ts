import { fmt } from '../src/drawing-ink'
import { smooth } from '../src/plate-views'

// The port stays above the free surface. The spout plume represents condensed
// droplets; the lines inside the tube are a transport diagram, not visible gas.
const surface = -18
const route = 'M-6-20C-5-37 16-45.5 36-45.5H41Q44-45.5 44-42V52'
const liquid = `<defs>
  <linearGradient id="kw-water" x2="0" y2="1">
    <stop stop-color="#9ec2d0" stop-opacity=".7"/>
    <stop offset=".05" stop-color="#d2e7eb" stop-opacity=".65"/>
    <stop offset=".63" stop-color="#9cc4d0" stop-opacity=".54"/>
    <stop offset="1" stop-color="#749fab" stop-opacity=".68"/>
  </linearGradient>
  <linearGradient id="kw-warm" x2="0" y2="1">
    <stop stop-color="#f2cf9d" stop-opacity="0"/>
    <stop offset=".79" stop-color="#f1be88" stop-opacity=".44"/>
    <stop offset="1" stop-color="#e78442" stop-opacity=".93"/>
  </linearGradient>
  <linearGradient id="kw-haze" x2="0" y2="1">
    <stop stop-color="#9daeb8" stop-opacity="0"/>
    <stop offset=".52" stop-color="#a8b8c2" stop-opacity=".4"/>
    <stop offset=".85" stop-color="#acbfc8" stop-opacity=".76"/>
    <stop offset="1" stop-color="#b6c7d0" stop-opacity="0"/>
  </linearGradient>
  <filter id="kw-diffuse" x="-40%" y="-20%" width="180%" height="140%"><feGaussianBlur stdDeviation="1.42"/></filter>
  <clipPath id="kw-bath"><path d="M-50-19H50L54 39H-54Z"/></clipPath>
  <mask id="kw-front" maskUnits="userSpaceOnUse" x="-44" y="-54" width="100" height="112">
    <path id="steam-front" pathLength="100" d="${route}" fill="none" stroke="white" stroke-width="9"/>
  </mask>
</defs>
<path id="kw-fill" stroke="#668592" stroke-width=".36" fill="url(#kw-water)"/>
<path id="kw-top" fill="none" stroke="#fff" stroke-width=".61"/>
<path id="heat-flow" fill="url(#kw-warm)" d="M-53 14H53L54 39H-54Z"/>
<g clip-path="url(#kw-bath)">
  <path d="M-49-17L-52 38M-44-17L-48 38M48-17L51 38" stroke="#f0faff" stroke-width=".32" opacity=".66"/>
  <g id="kw-foam">
    <path id="kw-edges" fill="#faffff" fill-opacity=".38" stroke="#547783" stroke-width=".2"/>
    <path id="kw-points" fill="none" stroke="white" stroke-width=".28" stroke-opacity=".94"/>
  </g>
</g>`
const beads = Array.from({ length: 28 }, (_, i) => {
  const x = fmt(-38 + i * 2.7 + Math.sin(i * 17))
  const r = fmt(0.24 + ((i * 11) % 17) * 0.037)
  return `<path d="M${x - r} -53a${r} ${r * 1.6} 0 0 0 ${2 * r} 0" stroke="#829ba6" stroke-width=".19" fill="#f3fafa"/>`
}).join('')
export const waterLayer = liquid + `<g id="kw-drops">${beads}</g>`
const streamlines = [
  'M-38-21C-32-39 0-35 24-43Q31-45 37-45',
  'M-20-19C-11-40 6-49 37-46',
  'M9-20Q17-38 38-44',
  'M28-20Q27-32 36-39',
]
export const steamLayer = `<g id="kw-rise" fill="none" stroke="#4d8696" stroke-width=".46">
 ${streamlines.map((line) => `<path d="${line}" pathLength="100" stroke-dasharray="58 42"/>`).join('')}
 </g>
 <g id="steam" mask="url(#kw-front)" fill="none">
 <path d="${route}" stroke="#8dc5ce" stroke-width="1.25" stroke-opacity=".38"/>
 <path d="${route}" id="kw-flow" pathLength="100" stroke="#397889" stroke-width=".65" stroke-dasharray="11 9 5 7"/>
 <path d="M36-46H41Q45-46 45-42V52" id="kw-eddy" pathLength="100" stroke="#438697" stroke-width=".39" stroke-dasharray="14 10 19 7"/>
 </g>
 <g id="kw-mist" fill="url(#kw-haze)" filter="url(#kw-diffuse)" stroke="none">
 ${'<path/>'.repeat(6)}
 </g>`
// Seeded nucleation sites over the annular element. Group all outlines in
// two paths, so every pause and backwards seek reproduces the same water.
const bubbles = Array.from({ length: 160 }, (_, i) => {
  const random = (j: number) => (((i * 997 + j * 281) * (i + 83 + j)) % 1009) / 1009
  return {
    centre: (i % 2 ? 1 : -1) * (18 + random(1) * 22),
    rate: 0.044 + 0.033 * random(2),
    offset: random(4),
    radius: 0.29 + random(5) * 1.02,
    seed: random(6),
  }
})
export function mountWater(svg: SVGSVGElement) {
  const get = (id: string) => svg.querySelector<SVGElement>('#' + id)!
  const fill = get('kw-fill'),
    top = get('kw-top'),
    foam = get('kw-foam')
  const edges = get('kw-edges'),
    points = get('kw-points'),
    heat = get('heat-flow'),
    drops = get('kw-drops')
  const rise = get('kw-rise'),
    steam = get('steam'),
    front = get('steam-front')
  const flow = get('kw-flow'),
    eddy = get('kw-eddy'),
    mist = get('kw-mist')
  function fade(el: Element, n: number) {
    el.setAttribute('opacity', String(n))
  }
  return (p: number, watts: number) => {
    const boil = smooth(p, 27, 48) * (1 - smooth(p, 78, 93))
    const vapor = smooth(p, 40, 54) * (1 - smooth(p, 80, 100))
    const travel = smooth(p, 46, 65)
    const ripple = (x: number) =>
      fmt(
        surface +
          boil *
            (0.38 * Math.sin(0.41 * x + 0.94 * p) +
              0.19 * Math.sin(1.09 * x - p * 2.2) +
              0.46 * Math.sin(0.2 * x - p * 0.55)),
      )
    let line = 'M-50-19Q-49-18-48 ' + ripple(-48)
    for (let x = -46; x <= 48; x += 2) line += 'L' + x + ' ' + ripple(x)
    line += 'Q49-18 50-19'
    top.setAttribute('d', line)
    fill.setAttribute('d', line + 'L54 39H-54Z')
    fade(heat, 0.77 * smooth(p, 11, 30) * (watts * 0.56 + 0.44 * (1 - smooth(p, 76, 99))))
    fade(foam, smooth(p, 27, 36) * (1 - smooth(p, 81, 93)))
    let contours = '',
      glints = ''
    if (boil > 0) {
      for (const b of bubbles) {
        const t = (p * b.rate + b.offset) % 1
        const z = t * (0.55 + 0.45 * t)
        const x = fmt(
          b.centre +
            (b.seed - 0.5) * z * 21 +
            Math.sin(3 * p * b.rate + 10 * t + b.offset * 7) * (0.25 + t * 1.45),
        )
        const y = fmt(38.5 - z * 56 * boil)
        const r = fmt(b.radius * (0.33 + 0.74 * t) * Math.sqrt(boil))
        if (r < 0.12 || Math.abs(x) > 49) continue
        const h = fmt(r * (1 - 0.18 * t))
        contours += `M${x - r} ${y}a${r} ${h} 0 1 0 ${2 * r} 0a${r} ${h} 0 1 0 ${-2 * r} 0Z`
        glints += `M${x - 0.64 * r} ${y}q0 ${-0.64 * h} ${0.64 * r} ${-0.66 * h}`
      }
    }
    edges.setAttribute('d', contours)
    points.setAttribute('d', glints)
    fade(drops, smooth(p, 32, 66))
    fade(rise, vapor * 0.78)
    ;[...rise.children].forEach((el, i) =>
      el.setAttribute('stroke-dashoffset', String(i * 17 - p * (3.7 + i * 0.57))),
    )
    fade(steam, Math.min(1, travel * 4) * (1 - smooth(p, 80, 100)))
    front.setAttribute('stroke-dasharray', `${travel * 100} 101`)
    flow.setAttribute('stroke-dashoffset', String(-p * 3.1))
    eddy.setAttribute('stroke-dashoffset', String(-p * 4.7))
    fade(mist, vapor)
    ;[...mist.children].forEach((el, i) => {
      const x = fmt(-80 + Math.sin(i * 4 + p * 0.21) * 2 + i * 1.6)
      const dx = fmt(-7 + 5 * Math.sin(i * 1.5 + p * 0.14)),
        top = fmt(-91 - 5 * Math.sin(i + p * 0.25))
      const turn = fmt(4 * Math.sin(i * 3 + p * 0.44))
      el.setAttribute(
        'd',
        `M${x}-65 C${x + turn}-77 ${x + dx * 2}-72 ${x + dx + turn} ${top}L${x + dx + turn + 8} ${top}C${x + dx * 2 + 7}-74 ${x + turn + 4}-76 ${x + 2}-65Z`,
      )
      fade(el, 0.49 + 0.14 * Math.sin(i + p * 0.47))
    })
  }
}
