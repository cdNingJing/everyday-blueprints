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

function impeller(m: Palette) {
  const a = new Assembly()
  a.repeat(m.blade, paddle(), 4, 0.95)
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
  return a.build()
}

function motor(m: Palette) {
  const a = new Assembly()
  a.add(m.steel, pin(3.2, -88, 23))
  a.add(m.dark, pin(13.5, -78, -45))
  a.add(m.brass, pin(6.5, -46, -37))
  a.add(m.steel, pin(9.9, -39, -23))
  for (let i = 0; i < 7; i++) a.add(m.wire, rim(10, 0.47, -32 + i * 1.35, 32))
  for (let i = 0; i < 5; i++) a.add(m.wire, rim(3.2, 0.32, 17 + i * 1.1, 24))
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
  const offsets: Point[] = []

  function add(object: THREE.Group, name: string, description: string, offset: Point) {
    object.name = name
    parts.push({ object, name, description })
    offsets.push(offset)
    root.add(object)
  }

  add(guard(m, true), '前网罩', '细金属丝围住扇叶，空气可以从缝隙里吹出来。', [0, 0, 342])
  add(spinner(m), '叶帽', '旋在电机轴前端，把扇叶压紧在轴上。', [0, 0, 169])
  const blades = impeller(m)
  add(blades, '扇叶', '四片弯曲的叶片一起转动，把空气推向前方。', [0, 0, 112])
  add(guardNut(m), '网罩锁母', '中间留有圆孔，拧紧后把后网罩固定在电机前面。', [0, 0, 32])
  add(guard(m, false), '后网罩', '从背面围住扇叶，边缘和前网罩扣在一起。', [0, 0, -34])
  add(motor(m), '电机与转轴', '线圈通电产生磁场，让中间的转子带着轴旋转。', [0, 0, -196])
  add(housing(m), '机壳与摇头钮', '机壳留有散热孔，顶部的小钮控制扇头是否左右摆动。', [0, 0, -316])
  add(stand(m), '支柱与转轴座', '上端的关节让扇头可以抬起或低下。', [0, -48, -180])
  add(base(m), '底座与调速钮', '宽底座让风扇站稳，转动旋钮可以改变风速。', [0, -84, -180])

  function pose(progress: number) {
    // Rotate the loose impeller to reveal the locknut. This is a display motion.
    blades.rotation.z = 0.68 * THREE.MathUtils.smoothstep(progress, 0.12, 0.64)
    parts.forEach(({ object }, index) => {
      object.position.fromArray(offsets[index]).multiplyScalar(progress)
    })
  }

  return { root, parts, pose, view: [0.86, 0.46, 1] }
}
