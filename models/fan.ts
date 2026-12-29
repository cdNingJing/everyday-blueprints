import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Exhibit } from './types'

const TAU = Math.PI * 2
type Profile = [radius: number, height: number][]
type Point = [x: number, y: number, z: number]

function finish(color: number, metalness = 0.05, roughness = 0.4) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness })
}

function createPalette() {
  return {
    shell: finish(0xf5f0e3),
    enamel: finish(0x137b75, 0.12, 0.26),
    blade: finish(0x4fc1af, 0.08, 0.28),
    rubber: finish(0x223433),
    wire: finish(0xd3dcd9, 0.45, 0.31),
    steel: finish(0x829897, 0.62),
    brass: finish(0xe1aa62, 0.55, 0.32),
    copper: finish(0xd56e36, 0.47, 0.31),
    dark: finish(0x375050, 0.47),
  }
}

type Palette = ReturnType<typeof createPalette>

// The fan spindle runs along Z, the stand runs along Y.
function lathe(profile: Profile, segments = 64) {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  )
}

function turn(profile: Profile, segments = 64) {
  return lathe(profile, segments).rotateX(Math.PI / 2)
}

function rim(radius: number, wire: number, z: number, segments = 96) {
  return new THREE.TorusGeometry(radius, wire, 8, segments).translate(0, 0, z)
}

function pin(radius: number, from: number, to: number, segments = 32) {
  return new THREE.CylinderGeometry(radius, radius, to - from, segments)
    .rotateX(Math.PI / 2)
    .translate(0, 0, (from + to) / 2)
}

function pipe(points: Point[], radius: number, segments = 16) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)))
  return new THREE.TubeGeometry(curve, segments, radius, 6, false)
}

function box(x: number, y: number, z: number, radius = 0.6) {
  return new RoundedBoxGeometry(x, y, z, 1, radius)
}

// A cage contains dozens of wires, but needs only one draw per finish.
class Assembly {
  readonly pieces = new Map<THREE.Material, THREE.BufferGeometry[]>()

  add(material: THREE.Material, geometry: THREE.BufferGeometry) {
    geometry.deleteAttribute('uv')
    const list = this.pieces.get(material) ?? []
    if (!geometry.index) {
      geometry.setIndex(
        Array.from({ length: geometry.getAttribute('position').count }, (_, i) => i),
      )
    }
    list.push(geometry)
    this.pieces.set(material, list)
  }

  repeat(material: THREE.Material, geometry: THREE.BufferGeometry, count: number, start = 0) {
    for (let i = 0; i < count; i++) {
      this.add(material, geometry.clone().rotateZ(start + (i * TAU) / count))
    }
  }

  build() {
    const group = new THREE.Group()
    for (const [material, pieces] of this.pieces) {
      const geometry = pieces.length > 1 ? mergeGeometries(pieces) : pieces[0]
      group.add(new THREE.Mesh(geometry, material))
    }
    return group
  }
}

function guard(m: Palette, front: boolean) {
  const a = new Assembly()
  const s = front ? 1 : -1
  const wire = pipe(
    [
      [front ? 16 : 23, 0, 35 * s],
      [48, 2 * s, 33 * s],
      [81, 4 * s, 27 * s],
      [94, 3 * s, 20 * s],
      [99, 1 * s, 12 * s],
      [99, 0, 1.5 * s],
    ],
    0.53,
    19,
  )
  a.repeat(m.wire, wire, 56)
  a.add(m.wire, rim(48, 0.65, 32.1 * s))
  a.add(m.wire, rim(81, 0.78, 25.9 * s))
  a.add(m.wire, rim(99, 1.15, 10.5 * s))
  a.add(m.steel, rim(99.1, 1.68, 1.75 * s))
  if (front) {
    a.add(
      m.shell,
      turn([
        [0, 32],
        [16, 32],
        [18, 33],
        [18.5, 35],
        [18, 37],
        [16, 38],
        [0, 38],
      ]),
    )
    a.add(m.brass, rim(15.7, 0.69, 38))
    a.add(
      m.enamel,
      turn([
        [0, 37.5],
        [15, 37.5],
        [14.8, 38.4],
        [13.5, 39],
        [0, 39.4],
      ]),
    )
    for (const y of [-4, 0, 4]) {
      a.add(
        m.shell,
        pipe(
          [
            [-8, y - 0.8, 39.25],
            [-3, y, 39.5],
            [2, y + 1.3, 39.5],
            [7, y + 0.8, 39.25],
          ],
          0.8,
          10,
        ),
      )
    }
    a.repeat(m.shell, box(4.2, 10.5, 9.5, 1.4).translate(100.3, 0, 0), 6, Math.PI / 2)
    a.repeat(m.brass, pin(1.25, 4, 5.3, 12).translate(100.1, 0, 0), 6, Math.PI / 2)
  } else {
    a.add(
      m.steel,
      turn([
        [11, -37],
        [23, -37],
        [25, -36],
        [25, -34],
        [23, -33],
        [11, -33],
        [11, -37],
      ]),
    )
    a.add(m.wire, rim(22, 1, -33))
    a.repeat(m.rubber, pin(1.6, -33.5, -32.6, 16).translate(18, 0, 0), 3)
    a.repeat(m.wire, pin(1, -33, -32.4, 12).translate(18, 0, 0), 3)
  }
  return a.build()
}

// Sweep a closed, thin section along a curved span. The pitch varies from root to tip.
function paddle() {
  const points: number[] = []
  const indices: number[] = []
  const rows = 36
  const columns = 28
  for (let i = 0; i <= rows; i++) {
    const u = Math.sin((Math.PI * 0.5 * i) / rows)
    const r = 12 + 77 * u
    const width = (0.4 + 0.28 * u) * Math.sqrt(1 - Math.pow(u, 4))
    for (let j = 0; j < columns; j++) {
      const phase = (TAU * j) / columns
      const v = Math.cos(phase)
      const angle = 0.26 - 0.88 * u + width * v
      const z = ((11.4 * v + 3.4 * (1 - v * v)) * width) / 0.59 + Math.sin(phase) * (1.2 - 0.56 * u)
      points.push(r * Math.cos(angle), r * Math.sin(angle), z)
      if (i === rows) continue
      const p = i * columns + j
      const q = i * columns + ((j + 1) % columns)
      indices.push(p, q, p + columns, q, q + columns, p + columns)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const PIN_ANGLE = -Math.PI / 3.8
const HUB_TURNS = 3
const CAP_TURNS = 2

// Two half rings on the back of the hub leave a slot across the bore.
function driveSlotHalf() {
  const halfWidth = 2.6
  const arc = (r: number) => Math.acos(halfWidth / r)
  const half = new THREE.Shape()
  half.absarc(0, 0, 12, -arc(12), arc(12), false)
  half.absarc(0, 0, 3.65, arc(3.65), -arc(3.65), true)
  half.closePath()
  return new THREE.ExtrudeGeometry(half, {
    depth: 4,
    bevelThickness: 0.16,
    bevelSize: 0.15,
    bevelSegments: 2,
  }).translate(0, 0, -18)
}

function impeller(m: Palette) {
  const a = new Assembly()
  a.repeat(m.blade, paddle(), 4, 0.95)
  a.repeat(m.shell, driveSlotHalf(), 2, PIN_ANGLE)
  a.add(
    m.enamel,
    turn([
      [3.4, -14],
      [17.5, -14],
      [19, -12],
      [19, 9],
      [18, 12],
      [15, 14],
      [3.4, 14],
      [3.4, -14],
    ]),
  )
  a.add(m.blade, rim(17.8, 0.65, 12.4))
  a.add(
    m.brass,
    turn([
      [3.3, 13],
      [6, 13],
      [6, 14.4],
      [3.3, 14.4],
      [3.3, 13],
    ]),
  )
  return a.build()
}

function spinner(m: Palette) {
  const a = new Assembly()
  a.add(
    m.shell,
    turn([
      [3.4, 14.5],
      [14, 14.5],
      [15, 16],
      [15, 21],
      [14, 23],
      [10, 25],
      [5, 26],
      [0, 26.25],
      [0, 24],
      [3.4, 24],
      [3.4, 14.5],
    ]),
  )
  a.add(m.brass, rim(14.6, 0.5, 22.2))
  a.repeat(m.shell, box(1.9, 2.6, 6, 0.9).translate(15, 0, 18.8), 12)
  a.add(m.enamel, rim(6.3, 0.55, 25.8))
  a.add(
    m.steel,
    thread(3.4, 0.3, 15, 23.5, -CAP_TURNS).rotateZ(Math.PI - (TAU * CAP_TURNS * 0.5) / 8.5),
  )
  a.add(m.enamel, box(1.85, 4.2, 1.1, 0.5).rotateX(-0.32).translate(0, 10, 24.9))
  return a.build()
}

function guardNut(m: Palette) {
  const a = new Assembly()
  a.add(
    m.enamel,
    turn([
      [10.5, -33],
      [16, -33],
      [16, -31],
      [14, -30],
      [14, -25],
      [13, -24],
      [10.5, -24],
      [10.5, -33],
    ]),
  )
  a.repeat(m.enamel, box(3, 2, 6).translate(14.5, 0, -28), 16)
  a.add(m.brass, rim(11.4, 0.58, -24))
  // The inner ridge runs halfway between adjacent turns on the motor sleeve.
  a.add(m.enamel, thread(10.46, 0.47, -33, -24, HUB_TURNS * 0.9).rotateZ(Math.PI))
  a.add(m.brass, box(2.4, 1.1, 4.3, 0.5).translate(0, 15.9, -28))
  return a.build()
}

// Exaggerated pitch so the two opposite thread directions remain visible on a small screen.
function thread(radius: number, wire: number, from: number, to: number, turns: number) {
  const count = Math.ceil(Math.abs(turns) * 32)
  const path: Point[] = Array.from({ length: count + 1 }, (_, i) => {
    const angle = (TAU * turns * i) / count
    return [radius * Math.cos(angle), radius * Math.sin(angle), from + ((to - from) * i) / count]
  })
  return pipe(path, wire, count)
}

function motor(m: Palette) {
  const a = new Assembly()
  a.add(m.steel, pin(3, -88, 23))
  a.add(
    m.brass,
    pin(2.1, -9.7, 9.7, 20)
      .rotateX(-Math.PI / 2)
      .rotateZ(PIN_ANGLE)
      .translate(0, 0, -16.2),
  )
  a.add(m.dark, pin(13.5, -78, -45))
  a.add(m.brass, pin(6.5, -46, -37))
  a.add(m.steel, pin(9.9, -39, -23))
  a.add(m.wire, thread(9.9, 0.55, -33, -23, HUB_TURNS))
  a.add(m.wire, thread(3.05, 0.23, 14.5, 23, -CAP_TURNS))
  a.add(m.dark, pin(27, -72, -53))
  for (let i = 0; i < 10; i++) a.add(m.steel, rim(26.9, 0.53, -71 + i * 1.85, 48))

  // Expose the stator end turns on both sides of the lamination stack.
  for (const end of [-72, -53]) {
    const s = end === -72 ? -1 : 1
    for (let i = 0; i < 6; i++) {
      const x = 17.2 + i * 1.35
      const arc = pipe(
        [
          [x, -6, end - s],
          [x, -5, end + 4 * s],
          [x, 0, end + 6 * s],
          [x, 5, end + 4 * s],
          [x, 6, end - s],
        ],
        0.85,
        10,
      )
      a.repeat(m.copper, arc, 8)
    }
  }

  for (const face of [-80, -45]) {
    const s = face === -80 ? -1 : 1
    a.add(m.steel, pin(10, face - 2, face + 2))
    a.add(m.steel, rim(26.6, 1.8, face, 56))
    a.repeat(m.steel, box(20, 5, 3, 1).translate(17, 0, face), 4, Math.PI / 8)
    a.repeat(m.dark, pin(2.25, face - 2.2, face + 2.2, 6).translate(25, 0, 0), 4, Math.PI / 8)
    a.repeat(m.wire, pin(1.2, face - 2.4, face + 2.4, 12).translate(25, 0, 0), 4, Math.PI / 8)
    a.add(m.brass, rim(7.8, 0.72, face + 2 * s, 32))
  }
  a.repeat(m.steel, pin(1.65, -80, -45, 12).translate(26, 0, 0), 4, Math.PI / 8)
  a.add(
    m.shell,
    turn([
      [27, -46],
      [30, -46],
      [33, -44],
      [33, -40],
      [32, -38],
      [29, -37],
      [27, -37],
      [27, -46],
    ]),
  )
  a.add(m.shell, pin(13, -45, -37))
  a.repeat(m.shell, box(17, 6.5, 7, 1.3).translate(20, 0, -41), 4, Math.PI / 8)
  a.repeat(m.dark, pin(1.6, -38, -36.5, 8).translate(29, 0, 0), 4, Math.PI / 8)
  a.repeat(m.wire, box(1.8, 0.45, 0.3, 0.1).translate(29, 0, -36.5), 4, Math.PI / 8)
  a.add(m.enamel, rim(32.5, 0.75, -40))
  return a.build()
}

function housing(m: Palette) {
  const a = new Assembly()
  a.add(
    m.shell,
    turn([
      [0, -109],
      [12, -108],
      [23, -105],
      [29, -100],
      [31, -96],
      [31, -94],
      [28, -94],
      [26, -99],
      [19, -103],
      [0, -106],
    ]),
  )
  a.add(
    m.shell,
    turn([
      [31.8, -83],
      [33, -53],
      [33, -46.2],
      [30, -46.2],
      [30, -53],
      [28.8, -83],
      [31.8, -83],
    ]),
  )
  const slotCount = 40
  const vent = new THREE.LatheGeometry(
    [
      [31, -94],
      [31.8, -83],
      [28.8, -83],
      [28, -94],
      [31, -94],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    3,
    0,
    (TAU * 0.56) / slotCount,
  ).rotateX(Math.PI / 2)
  a.repeat(m.shell, vent, slotCount)
  a.add(m.dark, pin(27.5, -96, -82))
  a.add(m.brass, rim(32.95, 0.67, -51))
  a.add(m.steel, rim(32.6, 0.47, -46.1))

  const button = lathe([
    [0, 0],
    [4, 0],
    [4, 8],
    [6, 9],
    [6, 14],
    [5, 15],
    [0, 15],
  ])
  a.add(m.enamel, button.translate(0, 30, -75))
  a.add(
    m.brass,
    lathe([
      [0, 0],
      [6.1, 0],
      [6.1, 0.8],
      [0, 0.8],
    ]).translate(0, 41, -75),
  )
  a.add(m.shell, box(22, 14, 23, 3).translate(0, -35, -64))
  return a.build()
}

function stand(m: Palette) {
  const a = new Assembly()
  a.add(
    m.shell,
    lathe([
      [0, -141],
      [17, -141],
      [17, -136],
      [15, -131],
      [13, -126],
      [11.2, -116],
      [10.5, -67],
      [12, -61],
      [13, -58],
      [13, -52],
      [0, -52],
    ]).translate(0, 0, -64),
  )
  a.add(
    m.enamel,
    lathe([
      [0, -134],
      [16.6, -134],
      [16.5, -131],
      [0, -131],
    ]).translate(0, 0, -64),
  )
  a.add(
    m.brass,
    lathe([
      [0, -62],
      [12.5, -62],
      [12.5, -60],
      [0, -60],
    ]).translate(0, 0, -64),
  )
  a.add(
    m.steel,
    lathe([
      [0, -147],
      [10, -147],
      [10, -141],
      [0, -141],
    ]).translate(0, 0, -64),
  )
  a.add(
    m.shell,
    pin(13, -15, 15)
      .rotateY(Math.PI / 2)
      .translate(0, -45, -64),
  )
  for (const s of [1, -1]) {
    a.add(
      m.enamel,
      pin(11, 15, 17)
        .rotateY((s * Math.PI) / 2)
        .translate(0, -45, -64),
    )
    a.add(
      m.brass,
      pin(5, 17, 18.5)
        .rotateY((s * Math.PI) / 2)
        .translate(0, -45, -64),
    )
    a.add(
      m.dark,
      box(1, 1.2, 6)
        .rotateX(-0.6)
        .translate(18.3 * s, -45, -64),
    )
  }
  return a.build()
}

function base(m: Palette) {
  const a = new Assembly()
  const offset = -37
  a.add(
    m.rubber,
    lathe([
      [0, -160],
      [56, -160],
      [58, -159],
      [58, -155],
      [0, -155],
    ])
      .scale(1, 1, 1.13)
      .translate(0, 0, offset),
  )
  a.add(
    m.enamel,
    lathe([
      [0, -158],
      [58, -158],
      [60, -156],
      [59.85, -152.6],
      [0, -152.6],
    ])
      .scale(1, 1, 1.13)
      .translate(0, 0, offset),
  )
  a.add(
    m.shell,
    lathe([
      [0, -153],
      [59.4, -153],
      [60, -150],
      [59, -148],
      [57, -146],
      [52, -144],
      [42, -142],
      [38, -141],
      [0, -141],
    ])
      .scale(1, 1, 1.13)
      .translate(0, 0, offset),
  )
  a.add(
    m.steel,
    lathe([
      [0, -141],
      [18, -141],
      [18, -140],
      [0, -140],
    ]).translate(0, 0, -64),
  )
  a.add(
    m.dark,
    lathe([
      [0, -140],
      [10, -140],
      [10, -139.9],
      [0, -139.9],
    ]).translate(0, 0, -64),
  )
  a.add(
    m.brass,
    lathe([
      [0, -141],
      [16, -141],
      [16, -139],
      [15, -138],
      [0, -138],
    ]).translate(0, 0, -8),
  )
  a.add(
    m.enamel,
    lathe([
      [0, -139],
      [13.7, -139],
      [14, -131],
      [13, -130],
      [11, -129.5],
      [0, -129.5],
    ]).translate(0, 0, -8),
  )
  for (let i = 0; i < 32; i++) {
    a.add(
      m.enamel,
      box(0.75, 6, 0.75, 0.3)
        .translate(13.75, -134.6, 0)
        .rotateY((i * TAU) / 32)
        .translate(0, 0, -8),
    )
  }
  a.add(
    m.shell,
    box(1.4, 0.8, 8)
      .translate(0, -129.55, -8)
      .rotateY(Math.PI + 0.44)
      .translate(0, 0, -8),
  )
  for (let i = -6; i <= 6; i++) {
    const major = Math.abs(i % 4) === 2
    const tick = box(major ? 1.6 : 0.8, 0.65, major ? 4 : 2, 0.28)
    a.add(
      m.dark,
      tick
        .translate(0, -140.95, -20)
        .rotateY(Math.PI + i * 0.22)
        .translate(0, 0, -8),
    )
  }
  return a.build()
}

export function createFan(): Exhibit {
  const root = new THREE.Group()
  const m = createPalette()
  const parts: Exhibit['parts'] = []

  function add(object: THREE.Group, name: string, description: string) {
    object.name = name
    parts.push({ object, name, description })
    root.add(object)
    return object
  }

  const front = add(guard(m, true), '前网罩', '金属丝围住扇叶，空气从缝隙里吹出来。')
  const cap = add(spinner(m), '叶帽', '旋在转轴尖端，压住扇叶，阻止它向前滑。')
  const blades = add(impeller(m), '扇叶', '中心的凹槽卡住轴上的横销，转轴就能带着扇叶转。')
  const nut = add(guardNut(m), '网罩锁母', '拧在电机前端的固定套筒上，把后网罩压紧。')
  const back = add(guard(m, false), '后网罩', '中间的圆孔套在电机前端，外圈和前网罩扣在一起。')
  const drive = add(motor(m), '电机与转轴', '通电后，线圈产生的磁场带动转子和轴一起旋转。')
  const cover = add(housing(m), '机壳与摇头钮', '机壳留有散热孔，顶部的小钮控制扇头是否左右摆动。')
  const post = add(stand(m), '支柱与转轴座', '上端的关节让扇头可以抬起或低下。')
  const foot = add(base(m), '底座与调速钮', '宽底座让风扇站稳，转动旋钮可以改变风速。')

  function pose(progress: number) {
    // The eight stops in fanStudy run from loose parts (0) to the assembled fan (7).
    const p = 1 - progress
    const step = 7 * p
    const ease = (start: number, end: number) => THREE.MathUtils.smoothstep(step, start, end)
    const remaining = (start: number, end: number) => 1 - ease(start, end)

    // Keep the motor spindle as our datum. The stand engages the foot before the
    // trunnion comes up under the motor. The shell slides over the stator from behind.
    const origin = -196 * remaining(0.36, 2.9)
    const standZ = origin + 16 * remaining(0.1, 0.72)
    const standY = -60 * remaining(0.56, 1.02) - 24 * remaining(2.38, 2.63)
    foot.position.set(0, standY, standZ)
    post.position.set(0, standY + 36 * remaining(0.72, 1.34), standZ)
    drive.position.z = origin
    cover.position.z = origin - 52 * remaining(0.89, 1.92) - 68 * remaining(2.03, 2.4)

    // Seat the rear cage, then thread its nut onto the fixed sleeve, clockwise
    // looking at the fan. The pin and spindle pass freely through the large bore.
    back.position.z = origin + 162 * remaining(2.59, 3.26)
    const onSleeve = remaining(4.12, 4.45)
    nut.position.z =
      origin + 124 * remaining(2.68, 3.28) + 94 * remaining(3.64, 4.12) + 10 * onSleeve
    nut.rotation.z = TAU * HUB_TURNS * onSleeve

    // Expose the slot, align it to the cross pin, then engage it along the spindle.
    blades.position.z = origin + 203 * remaining(3.1, 4.73) + 105 * remaining(4.93, 5.42)
    blades.rotation.z = 0.68 * remaining(4.56, 4.93)

    // The spinner has the opposite thread. It approaches only after the blade is seated.
    const onShaft = remaining(6.18, 6.49)
    cap.position.z =
      origin +
      153 * remaining(3.25, 4.78) +
      118 * remaining(4.72, 5.54) +
      85.5 * remaining(5.92, 6.18) +
      8.5 * onShaft
    cap.rotation.z = -TAU * CAP_TURNS * onShaft
    front.position.z = origin + 336 * remaining(3.85, 5.9) + 202 * remaining(6.55, 6.98)
  }

  return { root, parts, pose, view: [0.86, 0.46, 1] }
}
