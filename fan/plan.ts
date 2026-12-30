import {
  circleAt,
  fmt,
  ink,
  paper,
  part,
  path,
  rad,
  repeat,
  sea,
  silver,
  steel,
} from './projection'

// Orthographic plan. X = lateral position, Y = -depth from the grille joint.
// The post and hinge are entirely behind the motor at this viewing angle.
const rounded = (
  x: number,
  y: number,
  width: number,
  height: number,
  r: number,
  fill: string,
  stroke = ink,
  weight = 1.15,
) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${r}"
    fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`

const base = part(
  9,
  rounded(-90, -197, 180, 258, 23, sea) +
    rounded(-89, -195, 178, 255, 22, '#5b98b4', '#9bc2d4', 0.85) +
    rounded(-80, -181, 160, 226, 19, '#80b6cb') +
    rounded(-72, -173, 144, 210, 17, '#75abc3', '#dff2f7', 1) +
    path('M-81 -175L-84 -182 M81 -175L84 -182 M-81 39L-84 46 M81 39L84 46', 'none', '#4385a2', 0.8),
)

const controls = part(
  16,
  path('M-54 7L-42 -93H42L54 7Z', paper) +
    repeat(4, (i) => {
      const x = (i - 1.5) * 24
      return (
        circleAt([x, -20], 11.5, steel) + circleAt([x, -20], 10, i === 0 ? sea : paper, ink, 0.9)
      )
    }),
)

const ventRows = repeat(15, (i) => {
  const x = fmt(54 * Math.cos((23 + i * 9.5) * rad))
  return `M${x} -125V-142` + (Math.abs(x) < 15 ? '' : `M${x} -148V-166`)
})

// The diameters step down towards the rear cap. The gaps between the
// ventilation slots narrow at the curved sides of the motor casing.
const casing = part(
  7,
  rounded(-42, -201, 84, 25, 5, steel) +
    rounded(-49, -196, 98, 24, 5, silver) +
    rounded(-54, -187, 108, 97, 5, '#e7eff2') +
    path('M-49 -184H49V-94H-49Z', '#f7fafb', 'none') +
    path('M-52 -178V-99 M52 -178V-99 M-51 -181H51', 'none', '#8ba5b3', 0.72) +
    path(ventRows, 'none', ink, 2.95) +
    path(ventRows, 'none', '#557585', 1.15) +
    rounded(-55, -94, 110, 27, 2, steel) +
    rounded(-55, -88, 110, 35, 1.8, silver) +
    path('M-51 -87H51V-54H-51Z', paper, 'none') +
    path('M-55 -85H55 M-55 -57H55 M-51 -92H51', 'none', '#7293a4', 0.84),
)

const clutch = part(
  14,
  circleAt([0, -167], 13.5, silver) +
    circleAt([0, -167], 11, sea, ink, 1.3) +
    circleAt([0, -167], 8.7, 'none', '#a7c5d2', 0.84),
)

const mount = part(
  5,
  rounded(-55, -53, 110, 5, 1.8, silver) + path('M-41 -52V-48 M41 -52V-48', 'none', ink, 3),
)

const nut = part(
  4,
  rounded(-28, -48, 56, 19, 1.6, silver) +
    path('M-27 -45H27V-30H-27Z', paper, ink, 0.85) +
    path(
      repeat(11, (i) => `M${fmt(28 * Math.sin((i - 5) * 15 * rad))} -43V-32`),
      'none',
      '#607d8e',
      0.88,
    ),
)

const shaft = part(6, path('M-5 -29H5V-14H-5Z', steel))

// The three curved vanes overlap in the axial band. From above, the
// upward-pointing vane occludes the other two along its entire chord.
const impeller = part(
  3,
  path(
    'M-9 10 C-30 16 -79 17 -121 15 Q-140 14 -144 11 C-153 5 -146 -8 -127 -10 Q-102 -16 -76 -15 C-52 -16 -29 -16 -25 -9Z',
    '#a7d8e5',
  ) +
    path('M-144 11Q-110 8 -76 -2Q-41 -11 -25 -9 M-138 13Q-93 14 -41 10', 'none', '#497e97', 0.78) +
    path(
      'M22 10 C62 16 109 17 119 15 Q131 14 108 11 C78 6 29 -6 8 -10 Q-4 -14 3 -15 C9 -16 25 -16 2 -9Z',
      '#8bc4d7',
    ) +
    path('M43 12Q85 15 113 14', 'none', paper, 0.79) +
    rounded(-32, -16, 64, 38, 2.2, '#8bc4d7') +
    path('M-29 -15V20 M29 -15V20 M-32 17H32', 'none', '#397d98', 0.86) +
    path(
      'M-18 10 C-45 16 -35 17 2 15 Q13 14 36 11 C67 7 112 -6 118 -10 Q120 -14 97 -15 C69 -16 42 -16 23 -9Z',
      '#a7d8e5',
    ) +
    path('M30 -8Q57 -15 97 -15 Q116 -14 118 -10 Q57 -7 30 -8Z', '#6fb4ce', '#397d98', 0.78) +
    path('M-11 12Q-18 14 -3 14Q27 12 57 5', 'none', paper, 1.25),
)

const spinner = part(
  2,
  rounded(-21, 22, 42, 16, 1.7, silver) +
    path(
      repeat(9, (i) => `M${fmt(21 * Math.sin((i - 4) * 20 * rad))} 25V36`),
      'none',
      '#6a8897',
      0.88,
    ) +
    rounded(-11, 38, 22, 5, 1.5, sea),
)

function mesh(front: boolean) {
  const intervals = front ? 52 : 32
  const sign = front ? 1 : -1
  const inner = front ? 52 : 53
  const depth = front ? 56 : -51
  // Each upper meridian hides its matching lower meridian in plan.
  const ribs = repeat(intervals + 1, (i) => {
    const k = Math.cos((Math.PI * i) / intervals)
    const r = (radius: number) => fmt(k * radius)
    return `M${r(inner)} ${depth}C${r(117)} ${depth} ${r(151)} ${sign * 43} ${r(168)} ${sign * 2}`
  })
  const outline = `M${-inner} ${depth}C-117 ${depth} -151 ${sign * 43} -168 ${sign * 2}
    M${inner} ${depth}C117 ${depth} 151 ${sign * 43} 168 ${sign * 2}`
  return part(
    front ? 1 : 5,
    path(ribs, 'none', front ? '#365368' : '#627f90', front ? 0.88 : 0.84) +
      path(outline, 'none', ink, 1.48) +
      path(
        front ? 'M-106 51.4H106M-151 28.6H151' : 'M-96 -49H96 M-142 -35H142',
        'none',
        ink,
        1.15,
      ) +
      rounded(-169, front ? 0 : -4, 338, 4, 1.7, sea, sea, 0.68) +
      path(`M-168 ${sign * 2}H168`, 'none', '#58a8c7', 1.2),
  )
}

const badge = part(
  1,
  rounded(-54, 54, 108, 5, 1.15, silver) +
    path('M-50 57H50', 'none', paper, 0.82) +
    path('M-22 58.4H22', 'none', sea, 1.7),
)

const latches = part(
  17,
  [-166, -84, 84, 166]
    .map((x) => {
      const w = Math.abs(x) > 100 ? 7 : 13
      return (
        rounded(x - w / 2, -6, w, 12, 1.4, silver) +
        path(`M${x - w / 2} 3H${x + w / 2} M${x - w / 2} -3H${x + w / 2}`, 'none', sea, 0.83)
      )
    })
    .join(''),
)

export const plan = `<g fill="none" stroke-linejoin="round" stroke-linecap="round">
  ${base}${controls}${casing}${clutch}${mount}${nut}${shaft}${impeller}${spinner}
  ${mesh(false)}${part(5, path('M-48 -40Q-50 -64 -35 -64H35Q50 -64 48 -40', 'none', ink, 6) + path('M-48 -40Q-50 -64 -35 -64H35Q50 -64 48 -40', 'none', steel, 4))}${mesh(true)}${badge}${latches}
</g>`
