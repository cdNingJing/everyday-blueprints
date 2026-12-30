const grilleSection = (front: boolean) => {
  const wire = [0.64, 0.79, 0.9, 0.97]
    .map((k) => `M-34 ${-20 * k} Q-36 ${-85 * k} -2 ${-97 * k}`)
    .join(' ')
  const half = `
    <path d="${wire}" stroke-width=".55" opacity=".47"/>
    <path d="M-35 -18Q-36 -85 -2 -97" stroke-width="1.45"/>
    <circle cx="-34.2" cy="-45" r="1.35" fill="#f9faf9"/>
    <circle cx="-21.7" cy="-77" r="1.35" fill="#f9faf9"/>
    <rect x="-3.5" y="-99" width="3.5" height="5" rx=".7" fill="#dfeae9"/>`
  return `<g transform="scale(${front ? 1 : -1} 1)">
    ${half}<g transform="scale(1 -1)">${half}</g>
    ${
      front
        ? `
      <path d="M-34 -22H-37 Q-44 0 -37 22H-34Z" fill="#f7fbfa"/>
      <path d="M-38 -17 Q-44 0 -38 17" stroke-width="2.6" stroke="#327473"/>
      <path d="M-6 -96V-101H6V-96 M-6 96V101H6V96" fill="#f7fbfa"/>`
        : `
      <path d="M-34 -25H-30V-12H-34Z M-34 25H-30V12H-34Z" fill="url(#fan-section)"/>`
    }
  </g>`
}

const fin = `
    <path d="M-11 -21Q-18 -46 -10 -78 Q-8 -88 0 -89 Q10 -90 11 -77 L7 -21Z"
      fill="#9bccca"/>
    <path d="M-7 -21Q-15 -48 -8 -78" stroke="#477c7d" stroke-width=".75"/>
`
const impellerSection = `
  ${fin}<g transform="rotate(180)">${fin}</g>
  <path d="M-16 -4V-17Q-16 -21 -12 -21H13V-17H-10V-10H13V-4Z
    M-16 4V17Q-16 21 -12 21H13V17H-10V10H13V4Z" fill="#9bccca"/>
  <path d="M7 -4V-8H13 M7 4V8H13" stroke-width="1.7"/>
`

const coil = `
    <rect x="43" y="-25" width="38" height="10" rx="4" fill="#f9cc9e"/>
    <path d="M51 -28H73V-14H51Z" fill="url(#fan-section)"/>
    <path d="M48 -24V-16 M46 -23V-17 M76 -24V-16 M78 -23V-17" stroke-width=".6"/>
    <path d="M35 -26V-7H41V-24H45V-26Z M89 -26V-7H83V-24H79V-26Z" fill="#e0e8e9"/>
    <path d="M31 -9V-4H42V-9Z M82 -9V-4H93V-9Z" fill="#ebae6a"/>
    <path d="M34 -12H16V-8H34 M16 -12V-8 M20 -12V-8 M24 -12V-8 M28 -12V-8"/>
`
const motorSection = `
  ${coil}<g transform="scale(1 -1)">${coil}</g>
  <path d="M-28 -3H96V3H-28Z" fill="#c7d9dc"/>
  <path d="M-25 -3L-27 3 M-22 -3L-24 3 M-19 -3L-21 3" stroke-width=".65"/>
  <rect x="7.5" y="-8" width="4.8" height="16" rx="1" fill="#e68b51"/>
  <rect x="50" y="-12" width="24" height="24" fill="#9bccca"/>
  <path d="M50 -8H74 M50 8H74 M50 -3H74 M50 3H74" stroke-width=".7"/>
`

const shellSection = `
  <path d="M34 -27V-31H89Q118 -31 118 0T89 31H34V27H89Q114 27 114 0T89 -27Z"
    fill="url(#fan-section)"/>
  <path d="M39 -30V-27 M39 30V27 M100 -25V25" stroke-width=".65"/>
  <g id="fan-switch">
    <path d="M92 -39V-16H98V-39Z" fill="#dbe8e7"/>
    <rect x="88" y="-45" width="14" height="6" rx="1.6" fill="#327473"/>
  </g>
  <path d="M91 -18H108V16H91Z" fill="#f7fbfa"/>
  <path d="M94 -14H105V12H94Z M99 -13V12" stroke-width=".68"/>
  <circle r="4" cx="100" fill="#e1eded"/>
`

const neckSection = `
  <path d="M51 31H77V43Q76 49 68 51 L61 122 Q60 129 70 136H26
    Q40 130 40 122 L50 63 Q52 57 57 50 L51 44Z" fill="#f7fbfa"/>
  <path d="M59 51L47 123 M65 52L55 123 M39 128H62 M37 131H64" stroke-width=".7"/>
  <path d="M43 106L63 108V112L42 110Z" fill="#327473"/>
  <circle cx="64" cy="40" r="10" fill="#e3eeed"/>
  <circle cx="64" cy="40" r="6.5" fill="#327473"/>
  <path d="M61 43L67 37" stroke="white"/>
`

const baseSection = `
  <path d="M-11 154V157H1V154 M96 154V157H108V154" fill="#20353d"/>
  <path d="M-18 154Q-18 135 26 135H70Q114 137 114 154Z" fill="#f7fbfa"/>
  <path d="M-15 145Q-8 138 7 137L9 145H-15Z" fill="#327473"/>
  <path d="M-18 150H114V154H-18Z" fill="#327473"/>
  <path d="M16 140Q65 136 97 143" stroke-width=".65"/>
`

// The outer sleeve and guard nut stay fixed while the shaft turns inside them.
const sectionParts = [
  grilleSection(true),
  `<path d="M-16 -13H-26Q-32 -12 -32 0T-26 13H-16V4H-28V-4H-16Z" fill="#327473"/>
    <path d="M-27 -9H-19 M-27 9H-19" stroke="#f7fbfa" stroke-width=".65"/>`,
  impellerSection,
  `<path d="M17 -12H30V-25H26V-19H17Z M17 12H30V25H26V19H17Z" fill="url(#fan-section)"/>`,
  grilleSection(false),
  motorSection,
  shellSection,
  neckSection,
  baseSection,
]

export const section = `
  <defs>
    <pattern id="fan-section" patternUnits="userSpaceOnUse" width="4" height="4">
      <rect width="4" height="4" fill="#e0ecec" stroke="none"/>
      <path d="M0 4L4 0" stroke="#487074" stroke-width=".62"/>
    </pattern>
  </defs>
  <g stroke="#20353d" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round">
    ${sectionParts.map((part, i) => `<g data-part="${i + 1}">${part}</g>`).join('')}
  </g>`
