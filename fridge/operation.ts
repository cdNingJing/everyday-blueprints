import { turns, compressor, pipe } from './hardware'
import { label, callout } from '../src/drawing-ink'
import { at, lineArt as d, smooth } from '../src/plate-views'
import type { Scene } from '../src/plate'

const cold = '#3997af',
  warm = '#d17840',
  liquid = '#dbab60',
  sheet = '#f8faf9',
  steel = '#c8d8dd'
const fine = (s: string) => d(s, 'none', 0.52)
function cutaway() {
  const panel =
    d('M-44-82H51V84H-44V74H12V48H40V-72H-44Z', steel) +
    d('M-41-79H48V45H44V-75H-41ZM-42 78H16V50H20V81H-42Z', '#eef4f3') +
    d('M-59-81H-48V82H-59ZM-61-49H-59V-13H-61Z', sheet) +
    d('M-48-79H-44V-73H-48ZM-48 74H-44V81H-48Z', '#637685') +
    d('M-44-72H40V47H11V74H-44Z', '#eaf5f6') +
    d('M-44-70H39V-37H-39V-42H34V-65H-44Z', '#8ec6d3') +
    d('M-40-65H-33V-42H-40Z', sheet) +
    fine('M-34-68H36V-40H-37M-35-63V-44') +
    [-18, 17, 43]
      .map(
        (y) => d(`M-19 ${y}H39v3h-58Z`, '#abcbd4') + d(`M-45 ${y - 8}h2v7h16v-8h2v12h-20Z`, sheet),
      )
      .join('') +
    d('M-21 47H9V73H-21Z', '#d5e7eb') +
    fine('M-17 50H6V69H-17ZM-16 52H5') +
    d('M-43 84H-33V88H-43ZM33 84H43V88H33Z', '#304653')
  const slats = Array.from({ length: 14 }, (_, i) =>
    d('M51 ' + (-66 + i * 8) + 'h6v3h-6z', '#bccbd0', 0.6),
  ).join('')
  return (
    panel +
    slats +
    pipe('M40 57H60V-65H55V39', warm, 1.45) +
    pipe('M55 39V44H48V-60H37', liquid, 0.84) +
    d('M53 33H57V42H53Z', '#eece9e', 0.68) +
    pipe('M26 57H23V52H43V-53H35', cold, 1.6) +
    at(33, 65, 0.65, compressor) +
    '<g id="heat-inside">' +
    [-10, 11, 29].map((x) => d(`M${x}-24v-10m-3 4l3-4 3 4`, 'none', 1.45, warm)).join('') +
    '</g>' +
    '<g id="heat-outside">' +
    [-49, -23, 3, 29]
      .map((y) => d(`M64 ${y}q5-4 10 0t10 0l-3 -2m3 2l-3 3`, 'none', 1.45, warm))
      .join('') +
    '</g>'
  )
}

// The colored tracer follows one circuit, while all heat exchangers operate
// together. Segment lengths on paper do not specify flow rates or tube sizes.
const sections = [
  { from: 0, to: 14, color: warm, route: 'M-10-78V-62H10V-78' },
  {
    from: 14,
    to: 42,
    color: warm,
    route:
      'M10-78H32Q38-78 38-72V-52Q38-46 44-46' + turns(39, 11, 7) + 'Q89 20 89 26V38Q89 46 81 46H60',
  },
  { from: 42, to: 51, color: liquid, route: 'M60 46H38L24 63' },
  {
    from: 51,
    to: 61,
    color: liquid,
    route:
      'M24 63H22q-4 0-4 5v9a3 3 0 0 1-6 0V65a3 3 0 0 0-6 0V77a3 3 0 0 1-6 0V65a3 3 0 0 0-6 0V77a3 3 0 0 1-6 0V65Q-12 63-16 63H-24',
  },
  {
    from: 61,
    to: 88,
    color: cold,
    route: 'M-24 63L-44 42V20' + turns(-39, -11, 7),
  },
  { from: 88, to: 100, color: cold, route: 'M-83-46V-68Q-83-78-73-78H-10' },
]
function loop() {
  const fins = Array.from({ length: 13 }, (_, i) => fine('M' + (45 + 3 * i) + '-51V25')).join('')
  return (
    d('M-94-52H-34V26H-94Z', '#e0f1f3', 0.75) +
    fins +
    sections.map(({ route, color }, i) => pipe(route, color, i === 3 ? 1.5 : 3.4)).join('') +
    at(0, -64, 1, compressor) +
    d('M58 43L55 41H41L38 43V49L41 51H55L58 49Z', '#efca91') +
    fine('M41 41V51M55 41V51M45 43V48M48 43V48M51 43V48') +
    sections
      .map(
        ({ route }, i) =>
          `<path id="line-${i}" d="${route}" stroke="white" stroke-width=".92" stroke-dasharray="1.35 7" fill="none"/>`,
      )
      .join('') +
    // A qualitative phase sample, linked to the tracer. No measured fill fraction.
    '<g transform="translate(0 -6)"><circle r="18" fill="#fcfdfd" stroke="#99afb5" stroke-width=".6"/>' +
    '<clipPath id="phase-window"><circle r="15.5"/></clipPath><g clip-path="url(#phase-window)">' +
    Array.from(
      { length: 12 },
      (_, i) =>
        '<circle cx="' +
        (-12 + ((i * 7) % 23)) +
        '" cy="' +
        (-12 + ((i * 13) % 25)) +
        '" r="' +
        (1 + (i % 3) * 0.4) +
        '" fill="white" stroke="#7294a1" stroke-width=".47"/>',
    ).join('') +
    '<rect id="liquid" width="32" height="32" x="-16"/>' +
    '</g><circle r="15.5" fill="none" stroke="#779098" stroke-width=".4"/>' +
    '<text id="phase" text-anchor="middle" y="32"></text></g>' +
    '<g id="parcel"><circle r="4.4" fill="#fff" stroke="#182f3b" stroke-width=".9"/><circle r="2.8" id="fluid"/></g>'
  )
}

export const mountOperation: Scene['mount'] = (svg) => {
  svg.innerHTML =
    '<g id="slice">' + cutaway() + '</g><g id="loop">' + loop() + '</g><g id="notes"/>'
  const get = (id: string) => svg.querySelector('#' + id)!
  const tube = sections.map((_, i) => get('line-' + i) as SVGPathElement)
  const lengths = tube.map((t) => t.getTotalLength())
  let last: boolean | undefined
  return (p, tall) => {
    if (last !== tall) {
      last = tall
      const x = tall ? 138 : 103,
        y = tall ? 97 : 107,
        k = tall ? 0.97 : 1.1
      const bx = tall ? 150 : 367,
        by = tall ? 320 : 114,
        bk = tall ? 0.91 : 1.06
      get('slice').setAttribute('transform', `translate(${x} ${y}) scale(${k})`)
      get('loop').setAttribute('transform', `translate(${bx} ${by}) scale(${bk})`)
      const l = tall ? 9 : 239,
        r = tall ? 291 : 493
      const mark = (a: number, b: number, v: number, text: string, right = false) =>
        callout(
          [bx + a * bk, by + b * bk],
          right ? r : l,
          by + v,
          text,
          right ? 'end' : 'start',
          false,
          { clearance: 11 },
        )
      get('notes').innerHTML =
        callout([x + 15 * k, y - 39 * k], 9, 38, '箱内吸热', 'start') +
        callout([x + 57 * k, y - 48 * k], tall ? 291 : 222, 28, '向外放热', 'end') +
        label(x, tall ? 202 : 229, '箱体侧剖 · 热量的去向') +
        mark(0, -64, -88, '8 压缩机', true) +
        mark(73, -33, -50, '9 冷凝器', true) +
        mark(49, 46, 68, '10 过滤器', true) +
        mark(-10, 69, 74, '11 毛细管') +
        mark(-61, -12, 13, '5 蒸发器') +
        mark(-81, -61, -83, '12 回气管') +
        label(bx, tall ? 419 : 229, '圆点处的制冷剂 · 状态示意')
    }
    const index = sections.findIndex((s) => p <= s.to)
    const { from, to, color } = sections[index]
    const { x, y } = tube[index].getPointAtLength(((p - from) / (to - from)) * lengths[index])
    get('parcel').setAttribute('transform', `translate(${x} ${y})`)
    get('fluid').setAttribute('fill', index === 0 && p < 7 ? cold : color)
    const phase =
      p < 4
        ? '低压气体'
        : p < 12
          ? '气体压缩'
          : p < 21
            ? '高压气体'
            : p < 40
              ? '逐渐液化'
              : p < 52
                ? '高压液体'
                : p < 62
                  ? '降压汽化'
                  : p < 85
                    ? '吸热汽化'
                    : '低压气体'
    if (get('phase').textContent !== phase) get('phase').textContent = phase
    const fraction = smooth(p, 21, 40) - 0.28 * smooth(p, 52, 61) - 0.72 * smooth(p, 61, 85)
    get('liquid').setAttribute('y', String(16 - 32 * fraction))
    get('liquid').setAttribute('fill', p < 59 ? '#f0c793' : '#95d4e5')
    svg.dataset.segment = String(index)
    tube.forEach((t) => t.setAttribute('stroke-dashoffset', String(-p * 2.1)))
    const drift = (p % 8) / 8
    get('heat-inside').setAttribute('transform', `translate(0 ${-2 * drift})`)
    get('heat-outside').setAttribute('transform', `translate(${drift * 6} 0)`)
    for (const [name, a, b] of [
      ['inside', 61, 88],
      ['outside', 14, 42],
    ] as const) {
      get('heat-' + name).setAttribute(
        'opacity',
        String(0.45 + 0.55 * smooth(p, a, a + 2) * (1 - smooth(p, b, b + 2))),
      )
    }
  }
}
