import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const material = (color: number, roughness = 0.4, metalness = 0.03) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
const pearl = material(0xe5e6e2, 0.32),
  shell = material(0x444b54),
  inside = material(0x4b5159)
const gasket = material(0x171a21, 0.5),
  trim = material(0x92969c, 0.29, 0.77)
const pad = material(0xbcc4c6, 0.32)
const PI = Math.PI
const points = 144

function block(
  group: T.Group,
  mat: T.Material,
  w: number,
  h: number,
  d: number,
  r: number,
  x: number,
  y: number,
  z: number,
) {
  const part = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat)
  part.position.set(x, y, z)
  group.add(part)
  return part
}
function ring(
  group: T.Group,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  outer: number,
  bore: number,
  h: number,
) {
  const g = new T.LatheGeometry(
    [
      [bore, 0],
      [outer, 0],
      [outer, h - 0.18],
      [outer - 0.17, h],
      [bore + 0.09, h],
      [bore, h - 0.12],
      [bore, 0],
    ].map(([r, t]) => new T.Vector2(r, t)),
    40,
  )
  const part = new T.Mesh(g, mat)
  part.position.set(x, y, z)
  group.add(part)
}
function bodyWidth(z: number) {
  const v = z / 55
  return (
    32 *
    Math.pow(Math.max(0.000001, 1 - Math.abs(v) ** 3.45), 1 / 3.05) *
    (1 + 0.028 * Math.sin((v - 0.05) * 4.3))
  )
}
function waist(z: number) {
  return 9 + 6 * Math.exp(-(((z - 18) / 36) ** 2))
}
function crown(z: number) {
  const edge = Math.max(0, Math.abs(z) - 43) / 12
  // Leave room above the encoder housing on the inside of the key arch.
  const regular =
    14 + 20.8 * Math.exp(-(((z - 14) / 41) ** 2)) + 1.55 * Math.exp(-(((z + 32) / 10) ** 2))
  return waist(z) + (regular - waist(z)) * Math.sqrt(Math.max(0.001, 1 - edge ** 2))
}
function outline(t: number) {
  const z = 55 * Math.sin(t)
  return [Math.sign(Math.cos(t)) * bodyWidth(z), z]
}
function surface(vertices: number[], indices: number[], mat: T.Material) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const finish = mat.clone()
  finish.side = T.DoubleSide
  return new T.Mesh(geo, finish)
}
function band(profile: [number, number][], mat: T.Material) {
  const vertices: number[] = [],
    tri: number[] = []
  for (let i = 0; i < points; i++) {
    const [x, z] = outline((i * PI * 2) / points)
    for (const [scale, y] of profile) vertices.push(x * scale, y < 0 ? waist(z) + y : y, z * scale)
  }
  const n = profile.length
  for (let i = 0; i < points; i++)
    for (let j = 1; j < n; j++) {
      const a = i * n + j,
        b = ((i + 1) % points) * n + j
      tri.push(a - 1, a, b, b, b - 1, a - 1)
    }
  return surface(vertices, tri, mat)
}
function createBottom() {
  const base = new T.Group()
  const edge = new T.Shape()
  for (let i = 0; i < points; i++) {
    const [x, z] = outline((i * PI * 2) / points)
    if (i === 0) edge.moveTo(x * 0.935, -z * 0.935)
    else edge.lineTo(x * 0.935, -z * 0.935)
  }
  edge.closePath()
  const opticalWindow = new T.Path()
  opticalWindow.absarc(0, 10, 3.78, 0, PI * 2, false)
  const switchHole = new T.Path()
  switchHole.moveTo(6.8, -0.3)
  switchHole.lineTo(15.2, -0.3)
  switchHole.lineTo(15.2, 4.3)
  switchHole.lineTo(6.8, 4.3)
  switchHole.closePath()
  edge.holes.push(opticalWindow, switchHole)
  const floor = new T.ExtrudeGeometry(edge, {
    depth: 1.23,
    bevelThickness: 0.15,
    bevelSize: 0.12,
    bevelSegments: 3,
    curveSegments: 24,
  })
  floor.rotateX(-PI / 2)
  floor.translate(0, 0.62, 0)
  base.add(new T.Mesh(floor, shell))
  base.add(
    band(
      [
        [0.919, 1],
        [0.932, 0.52],
        [0.95, 0.69],
        [0.972, 1.4],
        [0.992, 3.6],
        [1, -1.2],
        [0.998, -0.74],
        [0.986, -0.48],
        [0.943, -0.48],
        [0.935, -1.1],
        [0.922, 2],
        [0.9, 1],
      ],
      shell,
    ),
  )
  base.add(
    band(
      [
        [0.991, -0.84],
        [1.001, -0.62],
        [1.001, -0.36],
        [0.992, -0.28],
      ],
      trim,
    ),
  )
  base.add(
    band(
      [
        [0.94, -0.43],
        [0.99, -0.46],
        [0.994, -0.01],
        [0.95, -0.01],
      ],
      gasket,
    ),
  )
  ring(base, gasket, 0, 2, -10, 6.2, 4.5, 0.955)
  ring(base, trim, 0, 0.35, -10, 4.5, 3.81, 0.29)
  for (const side of [-1, 1]) {
    ring(base, inside, side * 19, 2, -5, 2.9, 1.07, 2.7)
    ring(base, shell, side * 16, 2, -39, 2.4, 1, 2.7)
    for (const z of [-31, -13, 10, 34]) {
      const x = bodyWidth(z) * 0.91
      block(base, inside, 4, waist(z) - 4, 1.3, 0.33, x * side, waist(z) / 2, z)
    }
    block(base, inside, 1.5, 11, 19, 0.52, side * 28.5, 7.5, 21)
    block(base, inside, 1.2, 1, 7, 0.14, side < 0 ? -27.3 : 26, 2.5, 21)
    for (const z of [16.6, 25.4]) {
      block(base, inside, 3.2, 9, 1.18, 0.25, side * 27.5, 6.5, z)
    }
    block(base, inside, 2, 4.6, 10, 0.5, side * 18, 4.3, 39)
    block(base, inside, 2, 2.5, 13, 0.38, side * 16, 3.25, 21)
    ring(base, inside, side * 25.8, 2, 0, 2.33, 1.43, 9.2)
    for (const z of [-23, 28]) {
      block(base, gasket, 1.68, 2.35, 5.1, 0.29, side * bodyWidth(z) * 0.96, waist(z) - 2.6, z)
    }
  }
  block(base, inside, 27.5, 8, 1.5, 0.4, 0, 6, 12.2)
  block(base, inside, 52, 9, 1.6, 0.4, 0, 6.5, 30)
  block(base, inside, 31, 1.2, 1.2, 0.23, 0, 2.55, 40)
  for (let i = 0; i < 5; i++) block(base, gasket, 10 - i * 1.13, 0.45, 1, 0.15, 0, 2.1, 34 + i * 2)
  return base
}
// Sweep each moulded skin between the side seam and the wheel slot.
// Section thickness turns down at the outer edge and follows the same arch inside.
function createSkin(side: number) {
  const vertices: number[] = [],
    tri: number[] = []
  const rear = side === 0
  const rows = 160,
    columns = 52
  const width = columns + 1,
    layer = (rows + 1) * width
  for (const inner of [0, 1]) {
    for (let i = 0; i <= rows; i++) {
      const t = i / rows
      const z = rear
        ? -1.45 + 56.44 * Math.sin((t * PI) / 2)
        : -54.99 + 52.85 * (1 - Math.cos((t * PI) / 2))
      const outer = bodyWidth(z) - 0.15
      const wheelCut = 4.72 * Math.pow(Math.max(0, 1 - Math.abs((z + 32) / 10.55) ** 8), 0.32)
      const gap = Math.max(0.38, wheelCut)
      const edgeAngle = Math.asin(Math.min(0.99, gap / outer))
      for (let j = 0; j <= columns; j++) {
        const k = j / columns
        const phi = rear ? PI * (k - 0.5) : side * (edgeAngle + (PI * 0.5 - edgeAngle) * k)
        const s = Math.sin(phi),
          c = Math.max(0, Math.cos(phi))
        const tip = Math.min(1, (55 - Math.abs(z)) / 0.85)
        const x = s * (outer - inner * 1.48 * s ** 4 * tip)
        const border = rear
          ? Math.max(0, 1 - (z + 1.45) / 0.65)
          : Math.max(0, 1 - (-2.14 - z) / 0.65, 1 - j / 2)
        const y =
          waist(z) +
          0.02 +
          c ** 0.83 * (crown(z) - waist(z)) -
          inner * 1.55 * c * tip -
          (1 - inner) * border ** 2 * 0.28
        vertices.push(x, y, z)
      }
    }
  }
  function quad(a: number, b: number, c: number, d: number) {
    tri.push(a, b, d, b, c, d)
  }
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= columns; j++) {
      const a = i * width + j
      if (i < rows && j < columns) {
        quad(a, a + width, a + width + 1, a + 1)
        quad(layer + a, layer + a + 1, layer + a + width + 1, layer + a + width)
      }
      if (i < rows && (j === 0 || j === columns)) quad(a, layer + a, layer + a + width, a + width)
      if (j < columns && (i === 0 || i === rows)) quad(a, a + 1, layer + a + 1, layer + a)
    }
  const group = new T.Group()
  group.add(surface(vertices, tri, pearl))
  if (!rear) {
    const x = 16 * side,
      z = -31
    const y = waist(z) + (crown(z) - waist(z)) * Math.pow(1 - (x / bodyWidth(z)) ** 2, 0.415)
    block(group, inside, 3.3, y - 15.4, 3.2, 0.45, x, 14.28 + (y - 15.4) / 2, z)
    block(group, shell, 3.8, 2.35, 2.8, 0.4, x, 26.12, -4.85)
    // A dark inner lip behind the wheel blocks the line of sight into the case.
    block(group, gasket, 5.25, 4.4, 3.7, 0.23, side * 2.86, 19.9, -18.99)
  } else {
    for (const x of [-16, 16]) block(group, shell, 3.3, 4.7, 1.9, 0.32, x, 27.3, 2.2)
    for (const k of [-1, 0, 1]) {
      const x = k * 2.38,
        z = 17
      const mark = block(
        group,
        trim,
        1.13,
        0.38,
        k === 0 ? 7 : 4.4,
        0.17,
        x,
        crown(z) + 0.02 - x * x * 0.007,
        z,
      )
      mark.rotation.y = -0.33
    }
  }
  return group
}
function createBridge() {
  const bridge = new T.Group()
  for (const s of [-1, 1]) {
    block(bridge, shell, 3.6, 10.3, 5, 0.6, 25.8 * s, 16.35, 0)
    block(bridge, shell, 6.5, 3.55, 11, 0.5, 16 * s, 23.15, -1.8)
    block(bridge, trim, 4.6, 0.19, 2, 0.07, 16 * s, 24.92, -1.2)
    block(bridge, gasket, 1.87, 4, 1.87, 0.65, 25.8 * s, 9.6, 0)
  }
  block(bridge, shell, 51.6, 3.5, 4.5, 0.7, 0, 21, -0.4)
  block(bridge, inside, 32, 2, 3.5, 0.48, 0, 23.5, -0.4)
  for (let i = -2; i <= 2; i++) block(bridge, inside, 1.35, 4, 6, 0.25, i * 5, 19.8, -2.4)
  return bridge
}
function createFoot(width: number) {
  const foot = new T.Group()
  block(foot, pad, width, 0.67, 7, 0.33, 0, 0, 0)
  return foot
}
export function createBody() {
  return {
    base: createBottom(),
    bridge: createBridge(),
    keyL: createSkin(-1),
    keyR: createSkin(1),
    back: createSkin(0),
    frontPad: createFoot(35),
    rearPad: createFoot(36),
  }
}
