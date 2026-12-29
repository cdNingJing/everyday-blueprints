import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const TURN = Math.PI * 2
const INK = '#112339'
const ORANGE = '#ff551e'
const nickel = new THREE.MeshStandardMaterial({ color: 0xe6e7e9, metalness: 0.85, roughness: 0.24 })
const strip = new THREE.MeshStandardMaterial({ color: 0xd0b581, metalness: 0.77, roughness: 0.32 })
const insulator = new THREE.MeshStandardMaterial({ color: 0x1f2530, roughness: 0.46 })

// Coordinates on the unrolled sleeve are in millimetres, with the top at v = 0.5.
function printSleeve() {
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 1408
  const ctx = canvas.getContext('2d')!
  ctx.scale(canvas.width / 48, canvas.height / (TURN * 7))
  ctx.translate(24, Math.PI * 7)
  ctx.fillStyle = INK
  ctx.fillRect(-24, -22, 48, 44)
  ctx.fillStyle = ORANGE
  ctx.fillRect(15.1, -22, 8.9, 44)
  ctx.fillRect(13.75, -22, 0.46, 44)
  ctx.fillRect(-23.35, -22, 0.52, 44)
  ctx.fillStyle = '#91a7b9'
  ctx.fillRect(-22.4, -22, 0.12, 44)
  ctx.fillRect(12.87, -22, 0.13, 44)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const front of [false, true]) {
    ctx.save()
    ctx.translate(0, front ? -12.6 : 2.55)
    const sign = front ? -1 : 1
    if (front) ctx.rotate(Math.PI)
    ctx.fillStyle = '#f4f7fa'
    ctx.fillRect(-19.3 * sign - 1.9, -0.34, 3.8, 0.68)
    ctx.fillRect(19.45 * sign - 2.1, -0.36, 4.2, 0.72)
    ctx.fillRect(19.45 * sign - 0.36, -2.1, 0.72, 4.2)
    ctx.font = '900 7.6px Arial, sans-serif'
    ctx.fillText('AA', -9 * sign, 0.29)
    ctx.fillStyle = ORANGE
    ctx.fillRect(-1.7 * sign - 0.13, -2.5, 0.26, 5)
    ctx.font = 'bold 3.75px Arial, sans-serif'
    ctx.fillStyle = '#f4f7fa'
    ctx.fillText('1.5 V', 5.45 * sign, -0.78)
    ctx.font = 'bold 1.43px Arial, sans-serif'
    ctx.fillStyle = '#c2d1df'
    ctx.fillText('LR6   ALKALINE', 5.45 * sign, 1.79)
    ctx.restore()
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  return new THREE.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0.17 })
}

function createSleeve() {
  const points: number[] = [],
    uv: number[] = [],
    faces: number[] = []
  const segments = 96
  for (let i = 0; i <= segments; i++) {
    const t = i / segments,
      angle = TURN * (t - 0.5)
    const y = 7 * Math.cos(angle),
      z = 7 * Math.sin(angle)
    points.push(-24.42, y, z, 23.18, y, z)
    uv.push(0, 1 - t, 1, 1 - t)
    const a = 2 * i
    if (i < segments) faces.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
  }
  const sleeve = new THREE.BufferGeometry()
  sleeve.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  sleeve.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  sleeve.setIndex(faces)
  sleeve.computeVertexNormals()
  return new THREE.Mesh(sleeve, printSleeve())
}

function turnContact(profile: [number, number][], material: THREE.Material) {
  const geometry = new THREE.LatheGeometry(
    profile.map(([x, r]) => new THREE.Vector2(r, x)),
    64,
  )
  return new THREE.Mesh(geometry.rotateZ(-Math.PI / 2), material)
}

function createCell() {
  const cell = new THREE.Group()
  const blue = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.34, metalness: 0.17 })
  const orange = new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.34, metalness: 0.17 })
  cell.add(
    createSleeve(),
    turnContact(
      [
        [-25, 0],
        [-25, 4.25],
        [-24.97, 4.49],
        [-24.81, 4.73],
        [-24.78, 5.77],
        [-24.83, 5.95],
        [-24.83, 6.29],
        [-24.75, 6.46],
        [-24.6, 6.5],
      ],
      nickel,
    ),
    turnContact(
      [
        [-24.6, 6.5],
        [-24.73, 6.53],
        [-24.75, 6.7],
        [-24.68, 6.9],
        [-24.54, 6.99],
        [-24.42, 7],
      ],
      blue,
    ),
    turnContact(
      [
        [23.18, 7],
        [23.31, 6.97],
        [23.46, 6.84],
        [23.51, 6.7],
        [23.51, 6.07],
        [23.43, 5.96],
        [23.33, 5.88],
      ],
      orange,
    ),
    turnContact(
      [
        [23.33, 5.88],
        [23.37, 5.66],
        [23.37, 4.68],
        [23.29, 4.51],
        [23.29, 4.11],
      ],
      insulator,
    ),
    turnContact(
      [
        [23.29, 4.11],
        [23.42, 4.02],
        [23.45, 3.18],
        [23.54, 2.91],
        [23.73, 2.79],
        [24.72, 2.73],
        [24.89, 2.64],
        [25, 2.4],
        [25, 0],
      ],
      nickel,
    ),
  )
  return cell
}

function createNegativeSpring() {
  // Compressed conical contact between the stamped plate and the flat cell end.
  const turns = 3.25,
    wire = 0.224
  const points: number[] = [],
    faces: number[] = []
  const steps = 130,
    sides = 12
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      theta = t * TURN * turns
    const x = 0.15 + wire + (2.3 - 0.15 - 2 * wire) * t
    for (let j = 0; j < sides; j++) {
      const phi = (TURN * j) / sides
      const radius = 2.89 - 1.16 * t + wire * Math.cos(phi)
      points.push(x + wire * Math.sin(phi), radius * Math.cos(theta), radius * Math.sin(theta))
      if (i === steps) continue
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      faces.push(a, a + sides, b, b, a + sides, b + sides)
    }
  }
  const last = steps * sides
  for (let i = 1; i < sides - 1; i++) faces.push(0, i, i + 1, last, last + i + 1, last + i)
  const spring = new THREE.BufferGeometry()
  spring.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  spring.setIndex(faces)
  spring.computeVertexNormals()
  return new THREE.Mesh(spring, nickel)
}

function createTerminal(positive: boolean) {
  const terminal = new THREE.Group()
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.3, 13.5, 7, 2, 0.145), nickel)
  plate.position.y = -1.75
  terminal.add(plate)
  if (positive) {
    terminal.add(
      turnContact(
        [
          [-1, 0],
          [-1, 1.33],
          [-0.94, 1.61],
          [-0.76, 1.87],
          [-0.38, 2.27],
          [-0.21, 2.53],
          [-0.15, 2.82],
        ],
        nickel,
      ),
    )
  } else {
    terminal.add(createNegativeSpring())
  }

  // Each strip leaves its own end plate and bends up at the board edge.
  const direction = positive ? -1 : 1
  const reach = positive ? 7 : 8.3
  const outline = new THREE.Shape()
  outline.moveTo(0, 1.03)
  outline.lineTo(2.1, 1.03)
  outline.lineTo(reach + 1.03, -5.43)
  outline.lineTo(reach + 1.03, -16.4)
  outline.lineTo(reach - 1.03, -16.4)
  outline.lineTo(reach - 1.03, -6.43)
  outline.lineTo(1.33, -1.03)
  outline.lineTo(0, -1.03)
  outline.closePath()
  const lead = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outline, {
      depth: 0.2,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    strip,
  )
  lead.position.y = -8.2
  lead.scale.x = direction
  const tab = new THREE.Mesh(new RoundedBoxGeometry(2.16, 1.7, 0.31, 2, 0.12), strip)
  tab.position.set(direction * reach, -7.65, -16.3)
  terminal.add(lead, tab)
  return terminal
}

export function createPowerKit(): {
  cell: THREE.Group
  positive: THREE.Group
  negative: THREE.Group
} {
  return { cell: createCell(), positive: createTerminal(true), negative: createTerminal(false) }
}
