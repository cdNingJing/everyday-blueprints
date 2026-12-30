// MF-12FT17NB manual: parts and assembly order. Internal shapes, dimensions
// and clearances are schematic. The x axis goes from the spinner to the motor.
type Point = [number, number]

const SHELL = '#e0ebf0'
const STEEL = '#c0d2de'
const BLADE = '#b1e2e6'

function reflectAcrossShaft(markup: string) {
  return `${markup}<g transform="scale(1 -1)">${markup}</g>`
}

function repeat(count: number, draw: (index: number) => string) {
  return Array.from({ length: count }, (_, i) => draw(i)).join('')
}

// Clip 45° section lines to the material, including the steps and rebates.
// Plain paths keep the section and any number of enlargements independent.
function slice(polygon: Point[], color = SHELL, direction: 1 | -1 = 1, pitch = 4.6) {
  const offsets = polygon.map(([x, y]) => x + direction * y)
  const start = Math.ceil(Math.min(...offsets) / pitch)
  const end = Math.floor(Math.max(...offsets) / pitch)
  let cuts = ''
  for (let step = start; step <= end; step++) {
    const d = step * pitch
    const crossings: number[] = []
    polygon.forEach(([x], i) => {
      const j = (i + 1) % polygon.length
      const a = offsets[i],
        b = offsets[j]
      if (d < a === d < b) return
      crossings.push(x + ((polygon[j][0] - x) * (d - a)) / (b - a))
    })
    crossings.sort((a, b) => a - b)
    crossings.forEach((x, i) => {
      cuts += `${i % 2 ? 'L' : 'M'}${x.toFixed(2)} ${((d - x) * direction).toFixed(2)}`
    })
  }
  return `<path d="M${polygon.join(' ')}Z" fill="${color}"/>
    <path d="${cuts}" stroke-width=".46" stroke="#547484"/>`
}

function cage(front: boolean) {
  const [root, waist, bend] = front ? [-55, -54, -40] : [51, 45, 41]
  const y = front ? 52 : 51
  const wire = (k: number) =>
    `M${root} ${-y * k} C${waist} ${-110 * k} ${bend} ${-141 * k} 0 ${-168 * k}`
  const rings: Point[] = front
    ? [
        [-52, -80],
        [-40, -124],
        [-19, -153],
      ]
    : [
        [46, -96],
        [28, -142],
      ]
  const silk = repeat(10, (i) => wire(Math.cos(((i + 1) * Math.PI) / 24)))
  return reflectAcrossShaft(`
    <path d="${silk}" stroke="#8ca5b2" stroke-width=".62"/>
    <path d="M0 -168V-31" stroke="#8ca5b2" stroke-width=".54"/>
    <path d="${wire(1)}" stroke-width="2.65"/>
    <path d="${wire(1)}" stroke="white" stroke-width=".82"/>
    ${rings.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="#fff"/>`).join('')}
    <circle cx="${front ? -2.1 : 2.1}" cy="-167" r="2.25" fill="${STEEL}"/>`)
}

const frontGuard = `
  ${cage(true)}
  <path d="M-51 -54H-56Q-62 0 -56 54H-51V50H-54Q-58 0 -54 -50H-51Z" fill="${SHELL}"/>
  <path d="M-54 -50V50 M-56 -23V23" stroke-width=".68"/>
  ${reflectAcrossShaft('<rect x="-57" y="-54" width="5.5" height="4" rx="1.3" fill="#91afb9"/>')}`

// The cap bears against the hub, leaving clearance at the end of the shaft.
const spinner = `
  <path d="M-21 -22H-31C-39 -22 -43 -16 -43 -7V7 Q-43 22 -31 22H-21V18H-30
    Q-37 18 -37 10H-21V4.5H-39V-4.5H-21V-10H-37Q-37 -18 -30 -18H-21Z" fill="#d6e7ed"/>
  ${reflectAcrossShaft(`
    <path d="M-37 -11L-32 -18H-27L-30 -10H-37Z" fill="${SHELL}" stroke-width=".66"/>
    <path d="M-38 -7H-21 M-32 -20H-21 M-41 0L-37 -4 M-43 -4L-38 -9
      M-42 -11L-38 -15 M-38 -18L-35 -21 M-29 -18L-25 -22 M-24 -18L-21 -21"
      stroke-width=".52"/>`)}`

const hub = reflectAcrossShaft(`
  ${slice(
    [
      [-21, -4.5],
      [-21, -27],
      [-17, -33],
      [17, -33],
      [17, -29],
      [-10, -29],
      [-15, -24],
      [-15, -14],
      [17, -14],
      [17, -12],
      [10, -12],
      [10, -4.5],
    ],
    BLADE,
  )}
  <path d="M-15 -14V-24L-10 -29L9 -14Z" stroke-width=".62" fill="#e1f3f4"/>
  <path d="M14 -4.5V-12H17V-4.5Z" stroke-width=".55" stroke-dasharray="2 1.4"/>
`)

// One blade intersects the section. The two lower blades are projected
// behind the cutting plane. Their tips do not reach the lower envelope.
const blades = `
  <path d="M-17 -33Q-27 -69 -20 -121 Q-18 -141 -8 -149 Q-5 -151 0 -149
    C12 -137 14 -105 10 -76Q8 -50 15 -33Z" fill="${BLADE}"/>
  <path d="M-12 -33Q-24 -92 -11 -132 Q-7 -145 0 -145 M-8 -33Q3 -77 1 -105"
    stroke="#4c8b96" stroke-width=".69"/>
  <path d="M-13 33Q-28 91 -14 118Q-9 126 1 122Q11 118 14 93L16 33Z" fill="#c9e9ed"/>
  <path d="M-16 33Q-24 63 -17 89Q-9 113 0 110Q18 105 11 78L4 33Z" fill="${BLADE}"/>
  <path d="M-12 33Q-23 83 -4 105 M1 119Q12 95 11 78" stroke="#4c8b96" stroke-width=".7"/>`

const guardNut = reflectAcrossShaft(`
  ${slice(
    [
      [29, -17],
      [29, -29],
      [31, -31],
      [37, -31],
      [37, -23],
      [43, -23],
      [43, -34],
      [47, -34],
      [47, -17],
    ],
    '#d4e4ed',
    -1,
  )}
  <path d="M30 -20H46 M30 -27H36 M30 -29H36 M44 -32H46" stroke-width=".64"/>
`)

const rearSeat = reflectAcrossShaft(`
  ${slice(
    [
      [47, -17],
      [47, -37],
      [49, -39],
      [52, -39],
      [52, -17],
    ],
    STEEL,
  )}
  <path d="M47 -34H53V-31H47Z" fill="#fff" stroke-width=".71"/>
`)

const rearMount = reflectAcrossShaft(`
  <path d="M47 -37V-51H52V-37Z M49 -45V-42H55V-45Z" fill="${STEEL}"/>
  <path d="M48 -48L51 -51 M48 -40L51 -43" stroke-width=".54"/>`)

const axle = (end: number) => `
  <path d="M-37 -3.5L-36 -4.5H141V-3H${end}V3H141V4.5H-36L-37 3.5Z" fill="#d7e7ed"/>
  <path d="M-36 -3H-22M-36 3H-22M-22 -4.5V4.5 M-18 -2.8H8
    M19 -2.8H62M77 -2.8H123 M132 -2.8H140" stroke-width=".54"/>
  <path d="${repeat(6, (i) => `M${-36 + i * 2.4} -4L${-33.7 + i * 2.4} 4`)}" stroke-width=".51"/>
  <rect x="10.1" y="-12" width="3.8" height="24" rx="1.1" fill="#ed893b"/>
  <path d="M11.1 -10V10" stroke="#ffe5be" stroke-width=".6"/>`

// The front bearing carrier continues forward as the threaded, fixed sleeve.
// Between the sleeve and the shaft there is an open annular space.
const endSupports = reflectAcrossShaft(`
  ${slice(
    [
      [28, -11],
      [28, -16],
      [29, -17],
      [52, -17],
      [52, -41],
      [56, -45],
      [84, -45],
      [84, -41],
      [58, -41],
      [58, -16],
      [66, -13],
      [74, -13],
      [74, -11],
      [62, -11],
      [62, -8],
      [56, -8],
      [56, -11],
    ],
    SHELL,
  )}
  ${slice(
    [
      [115, -45],
      [138, -45],
      [142, -41],
      [142, -10],
      [134, -10],
      [134, -11],
      [122, -11],
      [122, -14],
      [137, -14],
      [137, -41],
      [115, -41],
    ],
    SHELL,
  )}
  <path d="M29 -15H48 M60 -43H77 M119 -43H135" stroke-width=".56"/>
  <path d="${repeat(6, (i) => `M${31 + i * 2.7} -17l-2 2`)}" stroke-width=".66"/>
  <path d="M59 -38V-23M62 -40V-18M66 -41V-38M66 -18V-14" stroke-width=".65"/>
`)

const housing = `
  ${reflectAcrossShaft(`
    <path d="M53 -40V-49 Q53 -55 62 -55 H131Q175 -55 191 -42
      Q202 -34 204 -10 L200 -10 Q198 -33 188 -39
      Q171 -50 131 -50H62 Q58 -50 58 -47V-41Z" fill="${SHELL}"/>
    <path d="M62 -55V-50 M65 -55V-50 M126 -55V-50 M128 -55V-50
      M69 -51L72 -54M79 -51L82 -54M89 -51L92 -54M99 -51L102 -54
      M109 -51L112 -54M119 -51L122 -54M134 -51L137 -54M144 -51L147 -54"
      stroke-width=".61"/>
    ${slice(
      [
        [56, -50],
        [66, -50],
        [66, -45],
        [56, -45],
      ],
      STEEL,
      -1,
    )}
    ${slice(
      [
        [125, -50],
        [135, -50],
        [135, -45],
        [125, -45],
      ],
      STEEL,
      -1,
    )}
    <path d="M88 -45V-48H111V-45 M58 -47H64 M128 -47H134" stroke-width=".79"/>
    <path d="M189 -41L186 -37 M195 -35L191 -32 M199 -28L195 -26
      M202 -21L198 -20 M203 -15L199 -14" stroke-width="2" stroke="#fff"/>
    <path d="M153 -52Q171 -50 182 -45" stroke-width=".6"/>
  `)}
  <path d="M200 -10H204V10H200Z" fill="${SHELL}"/>
  <path d="M193 -6H200V6H193Z M193 -3H203V3H193Z" fill="${STEEL}" stroke-width=".7"/>
  <path d="M203 -2L201 2" stroke-width=".74"/>`

const copperTurns = repeat(
  7,
  (i) => `
  <path d="M${76 + i * 1.4} -39 Q${68 + i} -31 ${76 + i * 1.4} -23"
    fill="none" stroke="#9e501e" stroke-width=".61"/>`,
)

const stator = reflectAcrossShaft(`
  ${slice(
    [
      [84, -45],
      [115, -45],
      [115, -21],
      [84, -21],
    ],
    '#c3d5df',
    -1,
    4.2,
  )}
  <path d="M84 -39H115M84 -24H115M87 -44V-22M112 -44V-22" stroke-width=".67"/>
  <path d="M84 -38H115V-26H84Z" fill="#f0cfad" stroke-width=".73"/>
  <path d="${repeat(5, (i) => `M84 ${-36 + i * 2}H115`)}" stroke="#ad683b" stroke-width=".54"/>
  <path d="M84 -39H76Q65 -39 65 -31Q65 -23 76 -23H84Z" fill="#edbc89"/>
  ${copperTurns}
  <path d="M115 -39H123Q134 -39 134 -31Q134 -23 123 -23H115Z" fill="#edbc89"/>
  <g transform="translate(199 0) scale(-1 1)">${copperTurns}</g>
  <path d="M83 -39H86V-23H83Z M113 -39H116V-23H113Z" fill="#eed8bc"/>
`)

const rotor = reflectAcrossShaft(`
  ${slice(
    [
      [84, -19.2],
      [115, -19.2],
      [115, -4.5],
      [84, -4.5],
    ],
    '#bbd4da',
    1,
    4,
  )}
  <path d="M84 -17H115V-13H84Z" fill="#9fbac4" stroke-width=".72"/>
  <path d="M80 -6V-17L84 -19V-6Z M119 -6V-17L115 -19V-6Z" fill="${STEEL}"/>
  <path d="M87 -11H112M87 -8H112" stroke-width=".58"/>`)

const bearings = reflectAcrossShaft(`
  ${[62, 122]
    .map(
      (x) => `
    <g transform="translate(${x} 0)">
      ${slice(
        [
          [0, -4.5],
          [0, -10],
          [2, -11],
          [10, -11],
          [12, -10],
          [12, -4.5],
        ],
        '#e6d5ae',
        -1,
        3.4,
      )}
      <path d="M2 -6H10M2 -10H10" stroke-width=".56"/>
      <path d="M-1.7 -8V-5H0V-8Z M12 -8V-5H13.7V-8Z" fill="${STEEL}"/>
    </g>`,
    )
    .join('')}
`)

// Closed casing rather than assuming a specific gear layout or reduction ratio.
const gearbox = `
  <path d="M142 -17H152V-27L156 -31H184L191 -24V25L184 32H158L152 26V17H142Z"
    fill="#dae7eb"/>
  <path d="M142 -10H155V10H142Z M152 -17V-1M152 3V17" fill="${SHELL}"/>
  <path d="M157 -19H186V25H157Z" fill="#f4f8fa" stroke-width=".72"/>
  <path d="M148 -4H167V4H148 M167 -4V4" stroke-dasharray="2 2" stroke-width=".65"/>
  <path d="M151 -26H189M151 28H188M156 -14H187M156 19H188" stroke-width=".63"/>
  ${[
    [161, -10],
    [182, -10],
    [161, 15],
    [182, 15],
  ]
    .map(
      ([x, y]) => `
    <circle cx="${x}" cy="${y}" r="2.3" fill="#fff" stroke-width=".78"/>
    <path d="M${x - 1.2} ${y + 1.2}l2.4 -2.4" stroke-width=".68"/>`,
    )
    .join('')}
  <path d="M163 32V39H176V32Z M165 39V44H170V39Z" fill="${STEEL}"/>
  <path d="M115 44L167 40L169 44L115 48Z" fill="${SHELL}" stroke-width=".85"/>
  <circle cx="167" cy="42" r="2.8" fill="#fff"/>`

const plunger = `
  <path d="M163 -69H171V-32H163Z" fill="#dce9ed"/>
  <path d="M159 -51H175V-48H159Z M159 -32H175V-29H159Z" fill="${STEEL}"/>
  <path d="M156 -74Q156 -77 159 -77H175Q178 -77 178 -74V-69H156Z" fill="#afcedb"/>
  <path d="M158 -73H176 M158 -71H176 M165 -68V-52" stroke-width=".67"/>`

const pivot = `
  <path d="M87 55H127V61H87Z M90 61V74H124V61Z" fill="${STEEL}"/>
  <path d="M95 55V47H119V55 M102 54V44H112V54" fill="${SHELL}"/>
  <circle cx="107" cy="72" r="17" fill="${SHELL}"/>
  <circle cx="107" cy="72" r="14.5" fill="#fff" stroke-width=".77"/>
  <circle cx="107" cy="72" r="11" fill="${STEEL}"/>
  <path d="M100 72L103.5 66H110.5L114 72L110.5 78H103.5Z" fill="#fff"/>
  <circle cx="107" cy="72" r="3.7" fill="#afc6d1" stroke-width=".7"/>
  <path d="M82 72H132M107 49V96" stroke-width=".5" stroke-dasharray="9 2 1 2"/>`

const post = `
  <path d="M88 70Q90 55 107 55T126 72V90L119 108L109 216
    Q105 240 129 252H45Q65 233 66 216L76 109Q78 93 88 80Z" fill="#f8fbfc"/>
  <path d="M89 83Q80 99 80 109L70 216Q70 234 55 249H45
    Q65 233 66 216L76 109Q78 93 88 80Z" fill="${SHELL}"/>
  <path d="M121 86L114 107L104 216Q101 235 116 248L129 252
    Q105 240 109 216L119 108L126 90Z" fill="${SHELL}"/>
  <path d="M87 89H123L121 96H83Z M76 107H119V111H76Z" fill="${STEEL}"/>
  <path d="M83 96H121L117 107H78Z" fill="${SHELL}"/>
  <path d="M90 109L80 223L82 242 M109 111L98 218Q97 238 101 248
    M80 122H91M104 122H116 M76 158H86M102 158H112
    M72 196H84M100 196H109 M68 221H107 M66 226H108" stroke-width=".76"/>
  <path d="M96 113Q91 157 90 176T84 222V249"
    stroke="#627f90" stroke-dasharray="6 3" stroke-width=".85"/>
  <path d="M46 249H124V252H46Z M65 252V259H70V252 M107 252V259H112V252" fill="${STEEL}"/>
  <path d="M82 103H117 M78 118L80 115 M73 166L75 163 M70 204L72 201
    M111 165L114 162M107 204L110 201M67 232L61 237M111 237L116 244" stroke-width=".61"/>`

const foundation = `
  <path d="M-61 283V279Q-60 274 -47 264L-32 254H45V252H128V254H172
    L190 270Q197 276 197 283Z" fill="#f7fafb"/>
  <path d="M-61 283V279L-32 254H8V258H-31L-56 280V283Z
    M33 254H45V252H128V254H172L197 279V283H192V280L170 258H33Z" fill="${SHELL}"/>
  <path d="M-60 279H-55 M191 279H197 M-52 273L-44 266 M178 266L187 275"
    stroke-width=".72"/>
  ${slice(
    [
      [-61, 283],
      [197, 283],
      [197, 288],
      [193, 290],
      [-57, 290],
      [-61, 288],
    ],
    SHELL,
    -1,
    6.8,
  )}
  <path d="M-20 290H-4V293L-6 295H-18L-20 293Z
    M140 290H156V293L154 295H142L140 293Z" fill="#4a6778"/>
  <path d="M-47 281H-26V258H-22V283 M166 283V258H170V281H179
    M-5 258V272H-1V258 M143 258V274H147V258" fill="${SHELL}" stroke-width=".77"/>
  <path d="M29 282L33 275H144L149 282Z" fill="#acc1cd"/>
  <path d="M39 279H140 M-53 286H-30 M168 286H190" stroke-width=".58"/>
  ${[65, 107]
    .map(
      (x) => `<g transform="translate(${x} 0)">
    <path d="M-3 257V270H8V257Z M-1 270V258H6V270Z" fill="${STEEL}"/>
    <path d="M-2 270H7V273H-2Z M2 271V273 M3 271V273" fill="#f8fafb" stroke-width=".75"/>
    <path d="M0 260L5 262M0 263L5 265M0 266L5 268" stroke-width=".57"/>
  </g>`,
    )
    .join('')}
  <path d="M186 275H196V281H192 M182 278H185" fill="#8ba6b5" stroke-width=".74"/>`

// The four keys are side by side. A longitudinal cut shows one push-button.
const pushKey = `
  <path d="M6 254H34V258H6Z" fill="${STEEL}"/>
  <rect x="7" y="258" width="26" height="16" rx="2" fill="#ecf4f6"/>
  <path d="M12 260V270H28V260 M13 269L27 267L13 265L27 263L13 261" stroke-width=".78"/>
  <path d="M15 249H25V262H15Z" fill="${STEEL}"/>
  <path d="M9 253V242Q9 239 12 239H28Q31 239 31 242V253Z" fill="#c4dce6"/>
  <path d="M12 242H28 M11 250H29" stroke-width=".64"/>`

const clips = `
  <path d="M-7 -163V-168L-5 -170H5L7 -168V-163H5V-166L4 -168H-4L-5 -166V-163Z"
    fill="${STEEL}"/>
  <path d="M-7 162H-5V166H5V162H7V168L5 171H-5L-7 168Z" fill="#b7d4de"/>
  <path d="M-8 166H8V168H-8Z M-9 165H-7V169H-9Z" fill="#f8fafb" stroke-width=".74"/>
  <path d="M-3 169H3" stroke-width=".69"/>`

function composeSection(close: boolean) {
  const parts = [
    close ? '' : frontGuard,
    spinner,
    close ? hub : blades + hub,
    guardNut,
    close
      ? rearSeat
      : cage(false) +
        '<path d="M39 -113L52 -130Q55 -137 64 -137V-131Q59 -131 57 -126L44 -110Z" fill="#abbdc8"/>' +
        rearMount +
        rearSeat,
    axle(close ? 146 : 167),
    close ? endSupports : endSupports + housing,
    close ? '' : post,
    close ? '' : foundation,
    stator,
    rotor,
    bearings,
    close ? '' : gearbox,
    close ? '' : plunger,
    close ? '' : pivot,
    close ? '' : pushKey,
    close ? '' : clips,
  ]
  // Put the projected rear wires behind the impeller, and the shaft above
  // the cut hub. In the enlargement, trim the shaft at the rear bearing.
  const order = [5, 1, 9, 8, 7, 10, 11, 12, 4, 3, 2, 6, 13, 14, 15, 16, 17]
  return `<g fill="none" stroke="#193548" stroke-width="1.12"
    stroke-linecap="round" stroke-linejoin="round">
    ${order.map((id) => (parts[id - 1] ? `<g data-part="${id}">${parts[id - 1]}</g>` : '')).join('')}
    <path d="M${close ? -48 : -67} 0H${close ? 146 : 212}" stroke="#537789" stroke-dasharray="14 3 2 3"
      stroke-width=".54" pointer-events="none"/>
  </g>`
}

export const section = composeSection(false)
export const driveCut = composeSection(true)
