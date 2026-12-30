// 蒸汽温控开关的原理剖面。沿推杆展开联动关系，省略锁扣和摇架，放大触点间隙。
// 所有运动都由同一时间轴控制，包括蒸汽迹线，暂停与反拖不依赖 CSS 时钟。
const edge = '#263b48'
const resin = '#374957'
const steel = 'url(#ks-steel)'
const copper = 'url(#ks-copper)'
const cut = 'url(#ks-cut)'

function path(d: string, fill: string, width = 0.55, stroke = edge) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
}
function hairline(d: string, color = '#6d8793', width = 0.31) {
  return path(d, 'none', width, color)
}
function mirrored(side: string) {
  return side + '<g transform="scale(-1 1)">' + side + '</g>'
}

function stock(name: string, colors: string[], vertical = false) {
  const axis = vertical ? 'x2="0" y2="1"' : 'x2="1" y2="0"'
  const stops = colors.map(
    (color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`,
  )
  return `<linearGradient id="ks-${name}" ${axis}>${stops.join('')}</linearGradient>`
}

const materials =
  '<defs>' +
  stock('steel', ['#768893', '#d9e0e1', '#fbfcf9', '#b0bfc5', '#627684', '#c2cdd0']) +
  stock('copper', ['#ae6a39', '#e0a468', '#f3ce96', '#e0a369', '#9c5730'], true) +
  stock('ceramic', ['#b2b2a4', '#f4f1e6', '#fffdf8', '#dfded4', '#aea999']) +
  stock('recess', ['#a3b3ba', '#e1e8e9', '#f9faf9', '#e0e7e8', '#afbdc4']) +
  stock('fog', ['#87beca', '#9acece', '#c8e1e0', '#88becb'], true) +
  `<pattern id="ks-cut" width="2.25" height="2.25" patternUnits="userSpaceOnUse"
       patternTransform="rotate(42)">
    <rect width="2.25" height="2.25" fill="#c7d1d5"/>
    <path d="M0 0V2.25" stroke="#677f8b" stroke-width=".61"/>
  </pattern></defs>`

function steamChamber() {
  return (
    // Back wall, the rolled lip and the section through the two sealing shoulders.
    path('M-47-10V-30L-16-41H-11V-63H11V-41H16L47-30V-10Z', 'url(#ks-recess)', 0) +
    mirrored(
      path('M8-63H11V-52H15V-43H11V-39H8Z', steel) +
        hairline('M9-62V-40M11-52V-43M11-49H15M11-46H15') +
        path(
          'M11-55H15Q17-55 17-53V-43L43-37Q47-36 47-32V-23H52V-15H42V-30L12-37V-42H15V-51H11Z',
          resin,
        ) +
        path(
          'M11-54H15Q16-54 16-53V-42L43-36Q46-35 46-32V-21H51V-16H43V-31L13-38V-41H16V-52H11Z',
          cut,
          0.35,
        ) +
        hairline('M14-39L42-32Q44-32 44-30V-18', '#f9fbfc') +
        path('M17-42V-46H22L23-42L37-39L38-38H34Z', resin) +
        hairline('M18-45H21L22-41L35-38', '#93a5ad') +
        path('M39-15V-18H43V-15H48V-13H37V-15Z', '#7d909a') +
        path('M33-11V-14Q33-16 35-16H39V-13H44V-10Z', resin),
    )
  )
}

function steamTraces() {
  const paths = [
    'M1-63C1-43 0-30 3-26S17-19 25-19Q30-19 30-22',
    'M3-63C3-47 2-33 7-29S29-27 34-22Q36-20 34-18',
    'M6-63C6-47 5-38 9-35S28-32 35-25',
  ]
  return (
    '<g id="vapor-detail" opacity="0">' +
    '<path id="ks-vapor-bed" opacity=".33" stroke="none" fill="url(#ks-fog)"/>' +
    mirrored(
      paths
        .map(
          (d, i) => `<path d="${d}" stroke="#3f8190" stroke-width="${0.54 - i * 0.1}"
      fill="none" pathLength="100" stroke-dasharray="25 12 13 50"/>`,
        )
        .join(''),
    ) +
    '</g>'
  )
}

function guideSeat() {
  return mirrored(
    path('M35-8H46V-12H52V1H16V4H10V13H4V-2H10V-4H32V-6H35Z', resin) +
      path('M36-8H47V-11H51V0H15V3H9V12H5V-1H11V-3H34V-5H36Z', cut, 0.36) +
      path('M3-2H7V0H5V10H7V12H3Z', steel, 0.44) +
      hairline('M8 3H14V2H27M12-1H34L37-5H46') +
      path('M36-10H46V-8H36Z', '#9babb0') +
      path('M47-12V-15H54V-12Z', steel) +
      path('M48-12H53V-4L51-2H48Z', steel) +
      hairline('M48-11L53-10M48-9L53-8M48-7L53-6M48-5L53-4', edge),
  )
}

function housing() {
  return (
    path('M-52-14H52V45H-52Z', 'url(#ks-recess)') +
    path(
      'M-56-10H-52V-2H-48V37L-42 43H42L48 37V-2H52V-10H56V44L53 49H29V52H16V49H-16V52H-29V49H-53L-56 44Z',
      resin,
    ) +
    path('M-55-9H-53V-1H-49V38L-44 44H44L49 38V-1H53V-9H55V43L52 47H-52L-55 43Z', cut, 0.36) +
    mirrored(
      hairline('M20 51H26M0 48H52L55 43', '#8ca4ae') +
        path('M40 43L45 37V20H48V37L43 43Z', '#9dabb4', 0.4) +
        hairline('M47 24V37L42 42', '#dfe7eb') +
        path('M44 5V1H53V7H49V5Z', resin),
    )
  )
}

function terminals() {
  return (
    // Folded brass lugs and the upset tails of the silver contact rivets.
    path('M-59 24H-46V27H-36V32H-47Q-51 32-51 28H-59Z', copper) +
    path('M-50 32H-32V36H-36V43H-47V36H-50Z', cut) +
    path('M-59 21H-31V26H-59Z', copper) +
    hairline('M-58 22H-32M-50 28H-37', '#fff5d9') +
    path('M-46 20V18H-36V20H-38V32L-40 34H-42L-44 32V20Z', steel) +
    path('M-47 18V15L-45 14H-37L-35 15V18Z', steel) +
    hairline(
      'M-42 14V16H-40V14M-44 21L-38 22M-44 23L-38 24M-44 25L-38 26M-44 27L-38 28M-44 29L-38 30',
      edge,
    ) +
    path('M28 9H46V6H59V11H51L48 14H28Z', copper) +
    hairline('M29 10H46L48 7H58', '#fff5dd') +
    path('M29 14H41V16Q41 18 38 18H32Q29 18 29 16Z', steel) +
    path('M32 14V9H30V8Q31 6 35 6T40 8V9H38V14Z', steel, 0.42) +
    hairline('M30 15H40M31 8H39', '#f9faf9')
  )
}

function actuator() {
  return (
    '<g id="ks-arm">' +
    path('M-32 22H43V26H-32Z', copper) +
    hairline('M-31 23H42', '#fff5cc') +
    path('M29 22V20Q29 18 32 18H38Q41 18 41 20V22Z', steel) +
    path('M32 22H38V26H40V27Q39 29 35 29T30 27V26H32Z', steel, 0.42) +
    hairline('M30 20H40M31 27H39', '#fafbf8') +
    '</g>' +
    '<g id="ks-pin">' +
    path('M-4-11.5H4V-9L2.6-8V18L4 19V21L2 22H-2L-4 21V19L-2.6 18V-8L-4-9Z', 'url(#ks-ceramic)') +
    hairline('M-4-9H4M-4 19H4M-3 20H3') +
    '</g>' +
    '<path id="disc" stroke="#253947" stroke-width=".56" fill="url(#ks-steel)"/>' +
    '<path id="ks-laminate" stroke="#6d4b39" stroke-width=".41" fill="#c88c54"/>' +
    '<path id="ks-current" stroke="#ad4817" stroke-width=".68" fill="none" d="M-59 24H35V11H47L50 8H59"/>'
  )
}

export function switchDetail() {
  return (
    '<g stroke-linejoin="round" stroke-linecap="round">' +
    materials +
    housing() +
    steamChamber() +
    steamTraces() +
    terminals() +
    actuator() +
    guideSeat() +
    '</g>'
  )
}

export function mountSwitch(svg: SVGSVGElement) {
  const get = (id: string) => svg.querySelector<SVGElement>('#' + id)!
  const arm = get('ks-arm'),
    pin = get('ks-pin'),
    disc = get('disc'),
    laminate = get('ks-laminate')
  const current = get('ks-current'),
    steam = get('vapor-detail'),
    fog = get('ks-vapor-bed')
  const traces = [...steam.querySelectorAll<SVGPathElement>('[pathLength]')]
  return (p: number, closed: number, trip: number, vapor: number) => {
    const displacement = 6 * trip
    // The centre of a quadratic arc follows half the control point displacement.
    const arch = -17 + 2 * displacement
    fog.setAttribute('d', `M-8-63H8V-39L41-31V-18L36-11Q0 ${arch}-36-11L-41-18V-31L-8-39Z`)
    disc.setAttribute('d', `M-36-11Q0 ${arch} 36-11V-8.5Q0 ${arch + 2.5}-36-8.5Z`)
    laminate.setAttribute('d', `M-36-11Q0 ${arch} 36-11V-9.8Q0 ${arch + 1.2}-36-9.8Z`)
    pin.setAttribute('transform', `translate(0 ${displacement})`)
    const angle = (Math.atan((6 * (1 - closed)) / 32) * 180) / Math.PI
    arm.setAttribute('transform', `rotate(${angle} -32 22)`)
    current.setAttribute('opacity', closed > 0.98 ? '1' : '0')
    steam.setAttribute('opacity', String(vapor))
    traces.forEach((trace, i) => {
      trace.setAttribute('stroke-dashoffset', String(-p * (3.1 + i * 0.24) + i * 37))
      trace.setAttribute('opacity', String(0.6 + 0.25 * Math.sin(i * 2 + p * 0.13)))
    })
  }
}
