import * as THREE from 'three'

const TURN = 2 * Math.PI
const HEAD_SEGMENTS = 48
const TOP = 1.37

// Radius and axial distance, in units of one piece pitch.
function createScrewBody() {
  const profile = [
    [0, 0.52],
    [0.041, 0.52],
    [0.057, 0.536],
    [0.058, 0.549],
    [0.058, 1.242],
    [0.06, 1.251],
    [0.067, 1.255],
    [0.166, 1.255],
    [0.176, 1.258],
    [0.18, 1.267],
    [0.18, 1.31],
    [0.177, 1.328],
    [0.165, 1.348],
    [0.15, 1.362],
    [0.134, 1.369],
    [0.12, TOP],
  ]
  return new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(r, z)),
    HEAD_SEGMENTS,
  ).rotateX(Math.PI / 2)
}

function createRecessedHead() {
  const outline = new THREE.Shape()
  for (let i = 0; i < HEAD_SEGMENTS; i++) {
    const a = (i * TURN) / HEAD_SEGMENTS
    const x = 0.12 * Math.cos(a),
      y = 0.12 * Math.sin(a)
    if (i === 0) outline.moveTo(x, y)
    else outline.lineTo(x, y)
  }
  const half = 0.022,
    arm = 0.099
  const cross = [
    [arm, half],
    [half, half],
    [half, arm],
    [-half, arm],
    [-half, half],
    [-arm, half],
    [-arm, -half],
    [-half, -half],
    [-half, -arm],
    [half, -arm],
    [half, -half],
    [arm, -half],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  outline.holes.push(new THREE.Path(cross))
  const face = new THREE.ShapeGeometry(outline).translate(0, 0, TOP)
  const vertices: number[] = []
  for (const [r, z, s, t] of [
    [1, TOP, 0.91, 1.364],
    [0.91, 1.364, 0.64, 1.309],
    [0.64, 1.309, 0, 1.294],
  ]) {
    for (let i = 0; i < cross.length; i++) {
      const a = cross[i],
        b = cross[(i + 1) % cross.length]
      vertices.push(a.x * r, a.y * r, z, b.x * r, b.y * r, z, a.x * s, a.y * s, t)
      if (s > 0) vertices.push(b.x * r, b.y * r, z, b.x * s, b.y * s, t, a.x * s, a.y * s, t)
    }
  }
  const recess = new THREE.BufferGeometry()
  recess.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  recess.computeVertexNormals()
  return { face, recess }
}

// The thread sweeps an open trapezoid, the spring a closed circular wire.
function sweepHelix(
  turns: number,
  section: number[][],
  height: (turn: number) => number,
  closed: boolean,
) {
  const positions: number[] = [],
    indices: number[] = []
  const count = section.length
  const steps = Math.round(turns * (closed ? 28 : 24))
  for (let i = 0; i <= steps; i++) {
    const u = (turns * i) / steps,
      angle = TURN * u
    for (const [r, dz] of section) {
      positions.push(r * Math.cos(angle), r * Math.sin(angle), height(u) + dz)
    }
    if (i === steps) break
    for (let j = 0; j < (closed ? count : count - 1); j++) {
      const a = i * count + j,
        b = i * count + ((j + 1) % count)
      indices.push(a, a + count, b, b, a + count, b + count)
    }
  }
  const last = count * steps
  for (let k = 1; k < count - 1; k++) {
    indices.push(0, k, k + 1, last, last + k + 1, last + k)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function createSpringWire(extension = 0) {
  const wire = 0.019
  const turns = 5.5
  const section = Array.from({ length: 12 }, (_, i) => {
    const a = (i * TURN) / 12
    return [0.15 - wire + wire * Math.cos(a), wire * Math.sin(a)]
  })
  // One closed turn at each seat, with pitch equal to the wire diameter.
  const travel = 1.255 + extension - 0.9 - 2 * wire
  const workingPitch = (travel - 4 * wire) / (turns - 2)
  return sweepHelix(
    turns,
    section,
    (u) => {
      const active = THREE.MathUtils.clamp(u - 1, 0, turns - 2)
      return 0.9 + wire + (u - active) * 2 * wire + active * workingPitch
    },
    true,
  )
}

export function createHardware(): { screw: THREE.Group; spring: THREE.Group } {
  const screw = new THREE.Group()
  const spring = new THREE.Group()
  const steel = new THREE.MeshStandardMaterial({
    color: 0xd8dfe8,
    metalness: 0.89,
    roughness: 0.26,
  })
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x59616b,
    metalness: 0.85,
    roughness: 0.38,
  })
  const { face, recess } = createRecessedHead()
  const thread = sweepHelix(
    7,
    [
      [0.057, -0.013],
      [0.071, -0.001],
      [0.071, 0.001],
      [0.057, 0.013],
    ],
    (u) => 0.554 + u * 0.036,
    false,
  )
  screw.add(
    new THREE.Mesh(createScrewBody(), steel),
    new THREE.Mesh(face, steel),
    new THREE.Mesh(recess, darkSteel),
    new THREE.Mesh(thread, steel),
  )
  const compressed = createSpringWire()
  // Blend only the helical pitch. End coils keep their wire diameter and contact faces.
  compressed.morphAttributes.position = [
    createSpringWire(0.116).getAttribute('position'),
    createSpringWire(-0.072).getAttribute('position'),
  ]
  spring.add(new THREE.Mesh(compressed, steel))
  return { screw, spring }
}
