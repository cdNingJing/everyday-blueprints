import * as T from 'three'
import { STLLoader } from 'three/addons/loaders/STLLoader.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import cornerSTL from '../models/corner.stl?url&inline'
import edgeSTL from '../models/edge.stl?url&inline'
import cornerFoot from '../models/corner-foot.stl?url&inline'
import edgeFoot from '../models/edge-foot.stl?url&inline'
import { createHardware } from './hardware'

const Z = new T.Vector3(0, 0, 1)
const Y = new T.Vector3(0, 1, 0)
const AXES = [
  new T.Vector3(1, 0, 0),
  new T.Vector3(-1, 0, 0),
  Y,
  new T.Vector3(0, -1, 0),
  Z,
  new T.Vector3(0, 0, -1),
]
const PALETTE = [0x1a6cf8, 0x00ad75, 0xf2f1e9, 0xffd72d, 0xf62c19, 0xff740b]
const makePlastic = (color: number, roughness = 0.35) =>
  new T.MeshStandardMaterial({ color, roughness })
const plastic = makePlastic(0x242931, 0.41)
const shellPlastic = plastic.clone()
shellPlastic.vertexColors = true
const core = makePlastic(0xf28317, 0.38)
const metal = new T.MeshStandardMaterial({ color: 0xbe8645, metalness: 0.72, roughness: 0.31 })
const tiles = PALETTE.map((c) => makePlastic(c, 0.27))

type Ring = [z: number, halfWidth: number, radius: number]
// Join successively smaller or larger rounded sections. Returning to a bore
// instead of a point leaves a through hole for the screw.
function loftRings(sections: Ring[], segments = 13, section = false) {
  const points: number[] = [],
    faces: number[] = []
  const count = 4 * segments
  for (const [z, half, r] of sections) {
    const d = half - r
    for (let i = 0; i < count; i++) {
      const corner = Math.floor(i / segments)
      const theta = ((corner + (i % segments) / (segments - 1)) * Math.PI) / 2
      points.push(
        (corner === 0 || corner === 3 ? d : -d) + r * Math.cos(theta),
        (corner < 2 ? d : -d) + r * Math.sin(theta),
        z,
      )
    }
  }
  for (let k = 0; k < sections.length - 1; k++) {
    for (let i = section ? 6 : 0; i < (section ? 32 : count); i++) {
      const a = k * count + i,
        b = k * count + ((i + 1) % count)
      faces.push(a, b, b + count, a, b + count, a + count)
    }
  }
  // Close both newly exposed walls of the half-section.
  if (section) {
    for (const side of [6, 32]) {
      const contour = sections.slice(0, -1).map((_, i) => {
        const offset = (i * count + side) * 3
        return new T.Vector2(Math.hypot(points[offset], points[offset + 1]), points[offset + 2])
      })
      const start = points.length / 3
      for (let i = 0; i < contour.length; i++) {
        const offset = (i * count + side) * 3
        points.push(...points.slice(offset, offset + 3))
      }
      for (const triangle of T.ShapeUtils.triangulateShape(contour, [])) {
        if (side === 32) triangle.reverse()
        faces.push(...triangle.map((n) => n + start))
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}
function revolveProfile(points: number[][]) {
  const geometry = new T.LatheGeometry(
    points.map(([z, r]) => new T.Vector2(r, z)),
    48,
  )
  return geometry.rotateX(Math.PI / 2)
}

const tile = loftRings([
  [0, 0, 0],
  [0, 0.416, 0.092],
  [0.002, 0.427, 0.103],
  [0.008, 0.431, 0.107],
  [0.015, 0.429, 0.105],
  [0.021, 0.422, 0.098],
  [0.023, 0.413, 0.089],
  [0.025, 0, 0],
])
const cap = loftRings([
  [1.405, 0, 0],
  [1.405, 0.464, 0.079],
  [1.406, 0.478, 0.093],
  [1.412, 0.482, 0.097],
  [1.431, 0.482, 0.097],
  [1.458, 0.475, 0.09],
  [1.477, 0.455, 0.07],
  [1.483, 0.432, 0.047],
  [1.483, 0.416, 0.04],
  [1.483, 0, 0],
])
const seatProfile: Ring[] = [
  [0.823, 0.079, 0.079],
  [0.823, 0.2, 0.2],
  [0.83, 0.22, 0.22],
  [0.88, 0.23, 0.23],
  [0.99, 0.252, 0.252],
  [1.033, 0.263, 0.263],
  [1.04, 0.28, 0.28],
  [1.012, 0.385, 0.385],
  [1.003, 0.46, 0.33],
  [1.054, 0.478, 0.2],
  [1.12, 0.484, 0.107],
  [1.38, 0.484, 0.107],
  [1.397, 0.475, 0.098],
  [1.397, 0.453, 0.087],
  [1.397, 0.261, 0.261],
  [1.392, 0.241, 0.241],
  [1.379, 0.235, 0.235],
  [0.917, 0.218, 0.218],
  [0.9, 0.202, 0.202],
  [0.9, 0.08, 0.08],
  [0.898, 0.079, 0.079],
  [0.823, 0.079, 0.079],
]
const housing = loftRings(seatProfile)
const halfHousing = loftRings(seatProfile, 13, true)
const arm = revolveProfile([
  [0.17, 0.19],
  [0.22, 0.192],
  [0.26, 0.165],
  [0.295, 0.148],
  [0.54, 0.142],
  [0.555, 0.148],
  [0.562, 0.17],
  [0.575, 0.176],
  [0.595, 0.176],
  [0.606, 0.168],
  [0.608, 0.152],
  [0.725, 0.152],
  [0.732, 0.179],
  [0.743, 0.188],
  [0.797, 0.188],
  [0.81, 0.181],
  [0.817, 0.16],
  [0.817, 0.121],
  [0.806, 0.11],
  [0.5, 0.11],
  [0.49, 0],
])
const insert = revolveProfile([
  [0.499, 0.108],
  [0.805, 0.108],
  [0.813, 0.115],
  [0.82, 0.115],
  [0.82, 0.082],
  [0.81, 0.073],
  [0.5, 0.073],
])
function createCore() {
  const frame = new T.Group()
  frame.add(new T.Mesh(new T.SphereGeometry(0.296, 40, 28), core))
  for (const axis of AXES) {
    const end = new T.Group()
    end.add(new T.Mesh(arm, core), new T.Mesh(insert, metal))
    end.quaternion.setFromUnitVectors(Z, axis)
    frame.add(end)
  }
  return frame
}
function readShell(url: string) {
  const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))
  const surface = new STLLoader().parse(bytes.buffer)
  // Scale the metre-independent model up for the normal welder's spatial hash.
  return toCreasedNormals(surface.scale(100, 100, 100), 0.51).scale(0.01, 0.01, 0.01)
}
const edge = readShell(edgeSTL),
  cornerShell = readShell(cornerSTL)
function createMovablePiece(cell: T.Vector3) {
  const group = new T.Group()
  const corner = cell.lengthSq() === 3
  const outward = cell.clone().normalize()
  const shell = corner ? cornerShell : edge
  if (!shell.hasAttribute('color')) {
    const points = shell.getAttribute('position')
    const tint = new Float32Array(points.count * 3)
    const v = new T.Vector3()
    for (let i = 0; i < points.count; i++) {
      const accent = 1 - ease(v.fromBufferAttribute(points, i).length(), 1.044, 1.055)
      tint.set([1 + accent * 5.5, 1 + accent * 5.6, 1 + accent * 5.7], 3 * i)
    }
    shell.setAttribute('color', new T.BufferAttribute(tint, 3))
  }
  const block = new T.Mesh(shell, shellPlastic)
  const [i, j, k] = AXES.filter((axis) => axis.dot(cell) === 1)
  const cross = new T.Vector3().crossVectors(i, j)
  // A signed permutation maps the canonical solid to each grid position.
  if (k && cross.dot(k) < 0)
    block.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(j, i, k))
  else block.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(i, j, cross))
  group.add(block)
  AXES.forEach((axis, i) => {
    if (cell.dot(axis) !== 1) return
    const face = new T.Mesh(tile, tiles[i])
    face.position.copy(cell).addScaledVector(axis, 0.483)
    face.quaternion.setFromUnitVectors(Z, axis)
    group.add(face)
  })
  return { group, outward, corner, cell, block }
}
function createCenters() {
  const hardware = createHardware()
  return AXES.map((axis, i) => {
    const unit = new T.Group()
    unit.quaternion.setFromUnitVectors(Z, axis)
    const lid = new T.Group()
    const face = new T.Mesh(tile, tiles[i])
    face.position.z = 1.483
    lid.add(new T.Mesh(cap, plastic), face)
    const cup = new T.Mesh(housing, plastic)
    const screw = hardware.screw.clone(),
      spring = hardware.spring.clone()
    const halfCup = new T.Mesh(halfHousing, plastic)
    const frontCup = halfCup.clone()
    frontCup.rotation.z = Math.PI
    if (axis === Y) unit.add(frontCup)
    halfCup.visible = false
    unit.add(lid, cup, spring, screw, halfCup)
    return { unit, lid, cup, spring, screw, axis, halfCup, frontCup }
  })
}
export function ease(p: number, a: number, b: number) {
  const t = T.MathUtils.clamp((p - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

export function topAngle(p: number) {
  return 45 * (ease(p, 0, 14.3) + ease(p, 14.3, 22))
}

const depthOnly = new T.MeshBasicMaterial({ colorWrite: false })
// A depth pass keeps only the foremost surface of each fading set.
// Parts in one dissolve share materials. Opaque states stay in the normal depth pass.
function createFader(objects: T.Object3D[]) {
  const masks: T.Mesh[] = []
  const depthSources: T.Mesh[] = []
  const materials = new Map<T.Material, T.Material>()
  for (const object of objects)
    object.traverse((child) => {
      if (!(child instanceof T.Mesh)) return
      depthSources.push(child)
      const source = child.material as T.Material
      if (!materials.has(source)) materials.set(source, source.clone())
      child.material = materials.get(source)!
    })
  for (const source of depthSources) {
    const mask = new T.Mesh(source.geometry, depthOnly)
    mask.renderOrder = 10
    mask.morphTargetInfluences = source.morphTargetInfluences
    source.add(mask)
    masks.push(mask)
  }
  return (alpha: number) => {
    for (const mask of masks) mask.visible = alpha > 0.001 && alpha < 0.999
    for (const object of objects) object.visible = alpha > 0.001
    if (alpha <= 0.001) return
    for (const material of materials.values()) {
      const fading = alpha < 0.999
      if (material.transparent !== fading) {
        material.transparent = fading
        material.needsUpdate = true
      }
      material.opacity = alpha
    }
  }
}
export function createModel() {
  const root = new T.Group()
  const upper = new T.Group()
  const centers = createCenters()
  const hub = createCore()
  root.add(hub, upper, ...centers.map((c) => c.unit))
  const movable: ReturnType<typeof createMovablePiece>[] = []
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const cell = new T.Vector3(x, y, z)
        if (cell.lengthSq() < 2) continue
        const piece = createMovablePiece(cell)
        movable.push(piece)
        const layer = y === 1 ? upper : root
        layer.add(piece.group)
      }
  const pair = movable.filter(({ cell }) => cell.z === 1 && cell.y === -1 && cell.x <= 0)
  const adjustPair = createFader(pair.map((o) => o.group))
  const adjustRest = createFader(movable.filter((o) => !pair.includes(o)).map((o) => o.group))
  const top = centers[2]
  const otherCenters = centers.filter((c) => c !== top)
  const adjustCovers = createFader(otherCenters.flatMap((c) => [c.lid, c.cup]))
  const adjustHardware = createFader(otherCenters.flatMap((c) => [c.screw, c.spring]))
  const adjustHub = createFader([hub])
  const adjustSeat = createFader([top.cup])
  const adjustFront = createFader([top.frontCup])
  const adjustSection = createFader([top.halfCup])
  const adjustBolt = createFader([top.spring, top.screw])
  const adjustLid = createFader([top.lid])
  const inspectRotation = new T.Quaternion().setFromEuler(new T.Euler(0.89, 0.23, -0.15, 'YXZ'))
  const pivot = new T.Vector3(-0.5, -0.88, 0.87)
  const offset = new T.Vector3()
  const springMesh = top.spring.children[0] as T.Mesh
  // The inspection view uses the very same CAD bodies before their union with the neck.
  // Omit selected lower front sectors so the hub stays legible through the opening.
  const upperFeet = new T.Group(),
    fixedFeet = new T.Group()
  const shellFoot = readShell(edgeFoot),
    cornerPad = readShell(cornerFoot)
  const moving = makePlastic(0x2773f5, 0.34),
    fixed = makePlastic(0x858e9a, 0.42)
  for (const { cell, corner, block } of movable) {
    if (cell.y === -1 && (cell.x === 1 || cell.z === 1)) continue
    const pad = new T.Mesh(corner ? cornerPad : shellFoot, cell.y === 1 ? moving : fixed)
    pad.quaternion.copy(block.quaternion)
    const layer = cell.y === 1 ? upperFeet : fixedFeet
    layer.add(pad)
  }
  upper.add(upperFeet)
  root.add(fixedFeet)
  const adjustFeet = createFader([upperFeet, fixedFeet])
  function positionAllComponents(p: number, inside = 0) {
    const angle = (-topAngle(p) * Math.PI) / 180
    upper.rotation.y = angle
    const open = ease(p, 22, 29)
    const clear = ease(p, 30, 35)
    const inspect = ease(p, 31, 41) - ease(p, 47, 55)
    const reveal = ease(p, 51, 56)
    const base = 1 - clear + reveal
    const isolate = ease(p, 60, 65)
    const detail = ease(p, 64, 71)
    const section = ease(p, 75, 79)
    const close = ease(p, 76, 84)
    const press = ease(p, 86, 89) - ease(p, 89, 92)
    const bare = ease(p, 93, 97)
    const slide = 0.34 * (ease(p, 56, 60) - close)
    const lens = inside * (1 - ease(p, 22, 26))
    const shell = 1 - 0.945 * lens
    adjustFeet(lens)
    adjustRest((1 - clear) * shell)
    adjustPair((1 - ease(p, 53, 57)) * shell)
    adjustCovers(base * (1 - isolate) * shell)
    adjustHardware(base * (1 - isolate))
    adjustHub(base)
    adjustLid(base * (1 - ease(p, 73, 76)) * shell)
    adjustSeat(p < 75 ? base * shell : 0)
    adjustSection(p >= 75 ? 1 - bare : 0)
    adjustFront(p >= 75 ? 1 - section : 0)
    adjustBolt(base * (1 - bare))
    root.position.y = -1.66 * detail + 1.39 * close + 0.27 * ease(p, 93, 99)
    for (const piece of movable) {
      const { group, corner, outward } = piece
      group.position.copy(outward).multiplyScalar((corner ? 1.31 : 0.88) * open)
      if (pair.includes(piece)) {
        group.quaternion.identity().slerp(inspectRotation, inspect)
        offset.copy(pivot).negate()
        offset.x += (corner ? -1 : 1) * (0.235 - 0.235 * ease(p, 43, 47))
        offset.applyQuaternion(group.quaternion)
        group.position.multiplyScalar(1 - 0.81 * ease(p, 47, 54)).lerp(offset, inspect)
      }
    }
    // An axial layout, not a wrench trajectory. Once the head clears the spring,
    // the free spring leaves its pocket. During the press the screw stays fixed.
    const lift = 1.91 * (ease(p, 63, 71) - ease(p, 76, 84))
    const expansion = Math.min(0.116, lift)
    springMesh.morphTargetInfluences![0] = expansion / 0.116
    springMesh.morphTargetInfluences![1] = press
    for (const { cup, lid, spring, screw, axis, halfCup, frontCup } of centers) {
      const isTop = axis === Y
      lid.rotation.z = cup.rotation.z = isTop && p < 22 ? angle : 0
      cup.position.z = halfCup.position.z = frontCup.position.z = slide + 0.072 * press
      spring.position.z = cup.position.z + 0.827 * ease(lift, 0.53, 1.91)
      screw.position.z = slide + lift
      lid.position.z = slide + 0.65 * ease(p, 57, 62) + (isTop ? 1.72 * ease(p, 62, 71) : 0)
    }
    return (
      1 +
      0.56 * open -
      0.92 * ease(p, 35, 42) +
      0.37 * ease(p, 47, 54) +
      0.12 * ease(p, 57, 62) -
      0.56 * close -
      0.22 * ease(p, 94, 100)
    )
  }
  return { root, top, pair, movable, centers, hub, upperFeet, fixedFeet, positionAllComponents }
}
