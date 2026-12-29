import * as THREE from 'three'

const TURN = 2 * Math.PI
const steel = new THREE.MeshStandardMaterial({ color: 0xe2e7ec, metalness: 0.87, roughness: 0.24 })
const shaft = new THREE.MeshStandardMaterial({ color: 0x818b95, metalness: 0.72, roughness: 0.33 })
const nylon = new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.36 })
const rubber = new THREE.MeshStandardMaterial({ color: 0xff461c, roughness: 0.59 })

type Section = [position: number, radius: number]

function turnProfile(profile: Section[], segments = 48) {
  return new THREE.LatheGeometry(
    profile.map(([p, r]) => new THREE.Vector2(r, p)),
    segments,
  )
}

function indexedGeometry(points: number[], faces: number[]) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

function createRubberTread() {
  // Each transverse groove tapers out at the two rounded shoulders of the tire.
  const profile: [x: number, radius: number, depth: number][] = [
    [-3.84, 8.36, 0],
    [-3.99, 8.5, 0],
    [-4.04, 9.1, 0],
    [-3.92, 9.57, 0.02],
    [-3.64, 9.93, 0.14],
    [-3.24, 10.15, 0.34],
    [-2.86, 10.24, 0.44],
    [0, 10.3, 0.44],
    [2.86, 10.24, 0.44],
    [3.24, 10.15, 0.34],
    [3.64, 9.93, 0.14],
    [3.92, 9.57, 0.02],
    [4.04, 9.1, 0],
    [3.99, 8.5, 0],
    [3.84, 8.36, 0],
    [3.68, 8.34, 0],
    [-3.68, 8.34, 0],
  ]
  const cut = [0, 0.015, 0.86, 1, 0.86, 0.015]
  const segments = 48 * cut.length
  const points: number[] = [],
    faces: number[] = []
  const width = profile.length
  for (let i = 0; i < segments; i++) {
    const theta = (i * TURN) / segments
    for (const [j, [x, radius, depth]] of profile.entries()) {
      const r = radius - depth * cut[i % cut.length]
      points.push(x, r * Math.cos(theta), r * Math.sin(theta))
      const a = i * width + j,
        b = ((i + 1) % segments) * width + j
      const c = i * width + ((j + 1) % width),
        d = ((i + 1) % segments) * width + ((j + 1) % width)
      faces.push(a, b, c, c, b, d)
    }
  }
  return new THREE.Mesh(indexedGeometry(points, faces), rubber)
}

function createSpokedHub() {
  const hub = new THREE.Group()
  const rim = turnProfile(
    [
      [-4.2, 7.6],
      [-4.2, 8.05],
      [-4.14, 8.19],
      [-4.01, 8.32],
      [-3.86, 8.34],
      [3.86, 8.34],
      [4.01, 8.32],
      [4.14, 8.19],
      [4.2, 8.05],
      [4.2, 7.6],
      [4.15, 7.48],
      [3.96, 7.3],
      [3.82, 7.28],
      [-3.82, 7.28],
      [-3.96, 7.3],
      [-4.15, 7.48],
      [-4.2, 7.6],
    ],
    72,
  )
  const insert = turnProfile(
    [
      [-3.12, 6.96],
      [-3.12, 7.2],
      [-3.04, 7.28],
      [3.04, 7.28],
      [3.12, 7.2],
      [3.12, 6.96],
      [3.02, 6.78],
      [2.9, 6.75],
      [-2.9, 6.75],
      [-3.02, 6.78],
      [-3.12, 6.96],
    ],
    72,
  )
  const bearing = turnProfile([
    [-3.9, 1.35],
    [-3.9, 2.24],
    [-3.84, 2.42],
    [-3.63, 2.58],
    [-2.1, 2.76],
    [2.1, 2.76],
    [3.63, 2.58],
    [3.84, 2.42],
    [3.9, 2.24],
    [3.9, 1.35],
    [3.77, 1.2],
    [-3.77, 1.2],
    [-3.9, 1.35],
  ])
  hub.add(new THREE.Mesh(rim, steel), new THREE.Mesh(insert, nylon), new THREE.Mesh(bearing, nylon))
  // A tapered spoke with a shallow rake, leaving open windows between spokes.
  const section = new THREE.Shape()
  section.moveTo(2.32, -0.8)
  section.quadraticCurveTo(4, -0.5, 6.82, 0.08)
  section.lineTo(6.72, 1.1)
  section.quadraticCurveTo(4.38, 0.62, 2.32, 0.74)
  section.closePath()
  const rib = new THREE.ExtrudeGeometry(section, {
    depth: 3.4,
    bevelThickness: 0.14,
    bevelSize: 0.11,
    bevelSegments: 2,
    curveSegments: 4,
  })
    .translate(0, 0, -1.7)
    .rotateX(Math.PI / 2)
  for (let i = 0; i < 7; i++) {
    const spoke = new THREE.Mesh(rib, nylon)
    spoke.rotation.y = (i * TURN) / 7
    hub.add(spoke)
  }
  return hub
}

function createWheelAxle() {
  const axle = new THREE.Group()
  const round = turnProfile(
    [
      [-4.2, 0],
      [-4.2, 1.2],
      [11.57, 1.2],
      [11.73, 1.13],
      [11.8, 0.98],
      [11.8, 0],
    ],
    32,
  )
  const hex = turnProfile(
    [
      [-8.3, 0],
      [-8.3, 1.02],
      [-8.12, 1.2],
      [-4.2, 1.2],
    ],
    6,
  ).toNonIndexed()
  hex.computeVertexNormals()
  axle.add(new THREE.Mesh(round, shaft), new THREE.Mesh(hex, shaft))
  return axle
}

export function createWheel(): { tire: THREE.Group; hub: THREE.Group; axle: THREE.Group } {
  const tire = new THREE.Group()
  tire.add(createRubberTread())
  const hub = createSpokedHub()
  const axle = createWheelAxle()
  // Bake the lathe orientation into the children. All three assembly roots
  // can then be spun around X without resetting the orientation of the parts.
  const rotation = new THREE.Matrix4().makeRotationZ(-Math.PI / 2)
  for (const root of [hub, axle]) {
    for (const child of root.children) child.applyMatrix4(rotation)
  }
  return { tire, hub, axle }
}

function createThread() {
  const points: number[] = [],
    faces: number[] = []
  const section = [
    [0.93, -0.19],
    [1.1, -0.024],
    [1.1, 0.024],
    [0.93, 0.19],
  ]
  const steps = 6 * 24
  for (let i = 0; i <= steps; i++) {
    const turns = i / 24
    const theta = turns * TURN
    for (const [r, y] of section) {
      points.push(r * Math.cos(theta), -3.69 + turns * 0.55 + y, -r * Math.sin(theta))
    }
    if (i === steps) break
    for (let j = 0; j < 3; j++) {
      const k = i * 4 + j
      faces.push(k, k + 4, k + 1, k + 1, k + 4, k + 5)
    }
  }
  const end = 4 * steps
  faces.push(0, 1, 2, 0, 2, 3, end, end + 2, end + 1, end, end + 3, end + 2)
  return indexedGeometry(points, faces)
}

function createCrossDrive() {
  const outline = new THREE.Shape()
  for (let i = 0; i < 48; i++) {
    const theta = (i * TURN) / 48
    const x = 1.58 * Math.cos(theta),
      y = 1.58 * Math.sin(theta)
    if (i === 0) outline.moveTo(x, y)
    else outline.lineTo(x, y)
  }
  const a = 1.26,
    b = 0.26
  const hole = [
    [a, b],
    [b, b],
    [b, a],
    [-b, a],
    [-b, b],
    [-a, b],
    [-a, -b],
    [-b, -b],
    [-b, -a],
    [b, -a],
    [b, -b],
    [a, -b],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  outline.holes.push(new THREE.Path(hole))
  const surface = new THREE.ShapeGeometry(outline).rotateX(-Math.PI / 2).translate(0, 1.6, 0)
  const positions: number[] = []
  for (const [r, h, s, k] of [
    [1, 1.6, 0.9, 1.52],
    [0.9, 1.52, 0.65, 0.74],
    [0.65, 0.74, 0, 0.51],
  ]) {
    for (const [i, p] of hole.entries()) {
      const q = hole[(i + 1) % hole.length]
      positions.push(p.x * r, h, -p.y * r, q.x * r, h, -q.y * r, p.x * s, k, -p.y * s)
      if (s) positions.push(q.x * r, h, -q.y * r, q.x * s, k, -q.y * s, p.x * s, k, -p.y * s)
    }
  }
  const recess = new THREE.BufferGeometry()
  recess.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  recess.computeVertexNormals()
  return { surface, recess }
}

export function createScrew(): THREE.Group {
  const screw = new THREE.Group()
  const body = turnProfile([
    [-4.6, 0],
    [-4.02, 0.86],
    [-3.93, 0.94],
    [-0.12, 0.94],
    [-0.04, 0.96],
    [0, 1.05],
    [0, 2.09],
    [0.035, 2.2],
    [0.14, 2.25],
    [0.78, 2.25],
    [1.05, 2.21],
    [1.29, 2.08],
    [1.49, 1.87],
    [1.58, 1.67],
    [1.6, 1.58],
  ])
  const { surface, recess } = createCrossDrive()
  screw.add(
    new THREE.Mesh(body, steel),
    new THREE.Mesh(surface, steel),
    new THREE.Mesh(recess, shaft),
    new THREE.Mesh(createThread(), steel),
  )
  screw.scale.y = 4 / 4.6
  return screw
}
