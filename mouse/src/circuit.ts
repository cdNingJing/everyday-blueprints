import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Part =
  | 'board'
  | 'radio'
  | 'sensor'
  | 'left'
  | 'right'
  | 'middle'
  | 'encoder'
  | 'lens'
  | 'power'
type Point = [number, number]
const TURN = Math.PI * 2
const finish = (color: number, metalness = 0, roughness = 0.45) =>
  new T.MeshStandardMaterial({ color, metalness, roughness })
const tin = finish(0xc7cdd4, 0.79, 0.27)
const gold = finish(0xe9b350, 0.68, 0.26)
const resin = finish(0x202830)
const caseBlack = finish(0x15181b)
const ivory = finish(0xeaece6)
const ceramic = finish(0xc79e69, 0.1)
const orange = finish(0xff5925)
const solderMask = finish(0x087361, 0.18)
const lensBlue = finish(0x0c8ab2, 0.32, 0.13)
const glass = new T.MeshStandardMaterial({
  color: 0x9cddea,
  roughness: 0.11,
  metalness: 0.1,
  transparent: true,
  opacity: 0.6,
  side: T.DoubleSide,
})

// Batch rigid details by material, preserving each independent part's own pivot.
class PartGeometry {
  private batches = new Map<T.Material, T.BufferGeometry[]>()
  add(material: T.Material, g: T.BufferGeometry) {
    if (!this.batches.has(material)) this.batches.set(material, [])
    this.batches.get(material)!.push(g.index ? g.toNonIndexed() : g)
  }
  box(
    material: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    const model = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d)
    this.add(material, model.translate(x, y, z))
  }
  disk(material: T.Material, x: number, y: number, z: number, r: number, h: number) {
    this.add(material, new T.CylinderGeometry(r, r, h, 24).translate(x, y, z))
  }
  finish() {
    const part = new T.Group()
    for (const [material, geometries] of this.batches) {
      part.add(new T.Mesh(mergeGeometries(geometries), material))
    }
    return part
  }
}

function circle(x: number, y: number, r: number) {
  const path = new T.Path()
  path.absarc(x, y, r, 0, TURN, false)
  return path
}
function roundedProfile(w: number, d: number, front: number, back = front, cy = 0) {
  const outline = new T.Shape()
  const top = cy + d / 2,
    bottom = cy - d / 2
  outline.moveTo(-w / 2 + front, top)
  outline.lineTo(w / 2 - front, top)
  outline.absarc(w / 2 - front, top - front, front, Math.PI / 2, 0, true)
  outline.lineTo(w / 2, bottom + back)
  outline.absarc(w / 2 - back, bottom + back, back, 0, -Math.PI / 2, true)
  outline.lineTo(-w / 2 + back, bottom)
  outline.absarc(-w / 2 + back, bottom + back, back, -Math.PI / 2, -Math.PI, true)
  outline.lineTo(-w / 2, top - front)
  outline.absarc(-w / 2 + front, top - front, front, Math.PI, Math.PI / 2, true)
  outline.closePath()
  return outline
}

// All artwork and holes are in board coordinates, origin at the laminate centre.
const BORES: [number, number, number][] = [
  [-19, 14, 1.23],
  [19, 14, 1.23],
  [0, 9, 2.8],
]
const PINS: Point[] = [
  ...[-16, 16].flatMap((x) => [-17, -12, -7].map((z) => [x, z] as Point)),
  [9.5, -14],
  [9.5, -10],
  [-6.5, -15],
  [-6.5, -12],
  [-6.5, -9],
]
const VIAS: Point[] = [
  [-19, -1],
  [-18, 4],
  [-20, -2],
  [-9, -4],
  [-2, -3],
  [0, -4],
  [2, -3],
  [4, -2],
  [6, -1],
  [18, 1],
  [16, 2],
  [14, 3],
  [6, 12],
  [-7, 12],
  [-16, 14],
  [-14, 14],
  [12, 15],
  [13, 15],
  [14, 15],
]
const PASSIVES: Point[] = [
  [-10, -18],
  [-10, -16],
  [-10, -14],
  [-10, -7],
  [-10, -5],
  [-20, 2],
  [-20, 4.1],
  [-20, 6.2],
  [-20, 8.3],
  [-13, -2.6],
  [-10, -2.6],
  [-4, 1],
  [-4, 2.8],
  [10, -6.5],
  [10, -4.6],
  [10, -2.7],
  [10, -0.8],
  [16, 5],
  [16, 7],
  [16, 9],
  [9, 9.2],
  [9, 11.2],
  [9, 13.2],
  [-11, 12.2],
  [-8, 12.2],
  [-5, 16],
  [-2, 16],
  [1, 16],
  [4, 16],
  [7, 16],
]

function surfaceMap() {
  const art = document.createElement('canvas')
  art.width = 1024
  art.height = 2048
  const pen = art.getContext('2d')!
  for (const top of [true, false]) {
    pen.setTransform(1024 / 46, 0, 0, 1024 / 48, 512, top ? 512 : 1536)
    pen.fillStyle = top ? '#046055' : '#06574e'
    pen.fillRect(-23, -24, 46, 48)
    pen.lineCap = 'round'
    pen.lineJoin = 'round'
    const trace = (points: Point[], width = 0.18, color = top ? '#29917d' : '#23786b') => {
      pen.strokeStyle = color
      pen.lineWidth = width
      pen.beginPath()
      points.forEach(([x, z], i) => (i ? pen.lineTo(x, z) : pen.moveTo(x, z)))
      pen.stroke()
    }
    const pad = (x: number, z: number, w: number, d: number, color = '#dfb866') => {
      pen.fillStyle = color
      pen.fillRect(x - w / 2, z - d / 2, w, d)
    }
    const outline = (x: number, z: number, w: number, d: number) => {
      pen.strokeStyle = '#a7ddd1'
      pen.lineWidth = 0.105
      pen.strokeRect(x - w / 2, z - d / 2, w, d)
    }
    const label = (text: string, x: number, z: number, size = 1.25) => {
      pen.fillStyle = '#d0ede8'
      pen.font = '600 ' + size * 10 + 'px Consolas, monospace'
      pen.save()
      pen.translate(x, z)
      pen.scale(0.1, 0.1)
      pen.fillText(text, 0, 0)
      pen.restore()
    }
    for (let i = 0; i < 5; i++) {
      const x = 13 + i * 0.68
      trace([
        [x, -17],
        [x, -6 + i * 0.7],
        [x - 6, 0 + i * 0.7],
        [x - 6, 5.4 + i * 0.7],
        [4, 5.4 + i * 0.7],
      ])
      trace([
        [-x, -17],
        [-x, -5.4 + i * 0.72],
        [-x + 3, -2.4 + i * 0.72],
        [-x + 3, 3],
      ])
      trace(
        [
          [-14 + i, 4],
          [-14 + i, 12],
          [-8 + i, 18],
          [-8 + i, 23],
        ],
        0.2,
      )
      trace([
        [13 + i, 21],
        [13 + i, 19],
        [10 + i, 16],
        [10 + i, 10],
        [12 + i, 8],
      ])
      trace(
        [
          [-19 - i * 0.55, -7],
          [-19 - i * 0.55, 9],
          [-14 - i * 0.55, 14],
          [-14 - i * 0.55, 18],
        ],
        0.14,
      )
    }
    for (let i = 0; i < 4; i++) {
      trace([
        [-7.8 - i * 0.6, -12],
        [-7.8 - i * 0.6, -6],
        [-6 - i * 0.6, -4.2],
        [-6 - i * 0.6, 2],
      ])
      trace([
        [-7.7, 3 + i],
        [-5, 3 + i],
        [-3.5, 4.5 + i],
      ])
      trace([
        [17 + i, -7],
        [17 + i, -3],
        [14 + i, 0],
        [14 + i, 4],
        [17 + i, 7],
        [17 + i, 10.5],
      ])
    }
    trace(
      [
        [-16, -12],
        [-11, -17],
        [-11, -21],
        [11, -21],
        [11, -17],
        [16, -12],
      ],
      0.32,
    )
    trace(
      [
        [-16, -7],
        [-15, -6],
        [-15, -3],
        [-12, 0],
        [-12, 3],
      ],
      0.34,
    )
    trace(
      [
        [9.5, -10],
        [9.5, -4],
        [6, -0.5],
        [6, 7],
      ],
      0.29,
    )
    for (const [x, z] of [...PINS, ...VIAS]) {
      pen.fillStyle = '#cda656'
      pen.beginPath()
      pen.arc(x, z, PINS.some(([px, pz]) => x === px && z === pz) ? 0.98 : 0.36, 0, TURN)
      pen.fill()
      pen.fillStyle = '#163b36'
      pen.beginPath()
      pen.arc(x, z, 0.19, 0, TURN)
      pen.fill()
    }
    if (top) {
      for (const x of [-16, 16]) outline(x, -12, 6.6, 13.6)
      outline(9.5, -12, 5.1, 6.3)
      outline(-6.5, -12, 3.6, 11.1)
      outline(-12, 5, 10.1, 10.2)
      outline(0, 9, 12.2, 10.8)
      for (const [x, z] of PASSIVES) {
        for (const sign of [-1, 1]) pad(x + sign * 0.75, z, 0.68, 1.04)
      }
      for (let i = 0; i < 8; i++) {
        const pos = (i - 3.5) * 0.87
        for (const sign of [-1, 1]) {
          pad(-12 + pos, 5 + sign * 4.1, 0.54, 1.08)
          pad(-12 + sign * 4.1, 5 + pos, 1.08, 0.54)
        }
      }
      for (let i = 0; i < 5; i++) {
        for (const sign of [-1, 1]) pad(sign * 5.19, 5.4 + i * 1.8, 1.62, 0.85)
      }
      // Exposed meander and test pads are visual references, not a tuned RF design.
      pad(-1.5, 20.85, 21, 5, '#194945')
      trace(
        [
          [-11, 18.8],
          [-11, 22.7],
          [-8, 22.7],
          [-8, 19.5],
          [-5, 19.5],
          [-5, 22.7],
          [-2, 22.7],
          [-2, 19.5],
          [1, 19.5],
          [1, 22.7],
          [4, 22.7],
          [4, 19.5],
          [7, 19.5],
          [7, 22.7],
        ],
        0.49,
        '#edc16e',
      )
      for (let i = 0; i < 4; i++) pad(11 + 2.2 * i, 21.7, 1.42, 2.5)
      for (const x of [-19, 19]) pad(x, 19.3, 2.75, 2.6)
      label('SW1', -17.5, -19.2, 1.5)
      label('SW2', 14.6, -19.2, 1.5)
      label('SW3', 8.1, -15.9)
      label('ENC', -8, -18.3)
      label('U1', -14, 11.6)
      label('U2', -1, 3)
      label('BT   /   01', -4, -21.65, 1.28)
      label('J1', 10, 19.4)
      label('−', -16.4, 20.4, 2.5)
      label('+', 15.2, 20.1, 2.3)
    } else {
      for (const sign of [-1, 1]) pad(11 + sign * 3.45, 17, 1.4, 3.5)
      for (const x of [-19, 19]) pad(x, 23.35, 2.75, 1.1)
      label('ON', 5, 17.5)
      label('OFF', 16, 17.5)
      for (let i = 0; i < 8; i++) pad(-15 + i * 2.2, 21.7, 1.4, 2.6)
    }
  }
  const map = new T.CanvasTexture(art)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function createBoard() {
  const outline = roundedProfile(46, 48, 7, 3)
  // The bottom of the tyre travels 1 mm below the top copper surface.
  outline.holes.push(roundedProfile(9.4, 11.6, 1.6, 1.6, 12))
  for (const [x, z, r] of BORES) outline.holes.push(circle(x, -z, r))
  for (const [x, z] of PINS) outline.holes.push(circle(x, -z, 0.5))
  const pcb = new T.ExtrudeGeometry(outline, { depth: 1.4, bevelEnabled: false, curveSegments: 12 })
  pcb.rotateX(-Math.PI / 2).translate(0, -0.7, 0)
  const pos = pcb.getAttribute('position')
  const uv = pcb.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, 0.5 + pos.getX(i) / 46, (pos.getY(i) > 0 ? 0.75 : 0.25) - pos.getZ(i) / 96)
  }
  const assembly = new PartGeometry()
  for (const [x, z, r] of BORES) {
    for (const sign of [-1, 1]) {
      const band = new T.RingGeometry(r, r + (x === 0 ? 0.33 : 1.31), 48)
      assembly.add(gold, band.rotateX((-sign * Math.PI) / 2).translate(x, 0.712 * sign, z))
    }
  }
  for (const [i, [x, z]] of PASSIVES.entries()) {
    assembly.box(i % 3 ? ceramic : resin, x, 0.995, z, 1.04, 0.56, 0.85)
    for (const sign of [-1, 1]) {
      assembly.box(tin, x + sign * 0.74, 0.995, z, 0.45, 0.59, 0.9)
    }
  }
  assembly.box(tin, 14, 1.35, 2, 6, 1.3, 3.3, 0.32)
  assembly.box(resin, 14, 2.025, 2, 3.5, 0.06, 0.29)
  const board = assembly.finish()
  const copper = new T.MeshStandardMaterial({ map: surfaceMap(), roughness: 0.43, metalness: 0.17 })
  // Two separate draw objects keep the rim and both printed faces independently shaded.
  for (const region of pcb.groups) {
    const layer = pcb.clone().setIndex(null)
    layer.clearGroups()
    layer.setDrawRange(region.start, region.count)
    board.add(new T.Mesh(layer, region.materialIndex === 0 ? copper : solderMask))
  }
  return board
}

function addPins(assembly: PartGeometry, locations: number[]) {
  for (const z of locations) assembly.box(tin, 0, -0.96, z, 0.61, 1.98, 0.45)
}
function createButton(small = false) {
  const a = new PartGeometry()
  const width = small ? 4.8 : 6,
    length = small ? 6 : 13
  a.box(caseBlack, 0, 0.81, 0, width, 1.62, length, 0.23)
  a.box(resin, 0, 3.81, 0, width - 0.26, 4.45, length - 0.25, 0.2)
  a.box(caseBlack, 0, 6.34, 0, width, 0.78, length, 0.2)
  a.box(ivory, 0, 6.99, 0, width - 0.48, 0.55, length - 0.57, 0.17)
  a.box(orange, 0, 7.59, 0, 2.5, 1.02, 2.14, 0.23)
  if (!small) {
    for (const sign of [-1, 1]) {
      a.disk(resin, 0, 7.275, sign * 4.2, 0.61, 0.07)
      a.box(caseBlack, sign * 2.93, 4, 2.8, 0.14, 3.96, 1.5)
      a.box(caseBlack, sign * 2.93, 4, -2.8, 0.14, 3.96, 1.5)
    }
  }
  addPins(a, small ? [-2, 2] : [-5, 0, 5])
  return a.finish()
}
function createChip(radio: boolean) {
  const a = new PartGeometry()
  const size = radio ? 8 : 10
  const h = radio ? 1.38 : 2.95
  a.box(resin, 0, h / 2 + 0.16, 0, size, h, size, 0.2)
  a.disk(caseBlack, -size * 0.36, h + 0.168, -size * 0.36, 0.37, 0.04)
  if (radio) {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const pos = (i - 3.5) * 0.87
        a.box(tin, pos, 0.21, sign * 3.99, 0.48, 0.42, 0.84)
        a.box(tin, sign * 3.99, 0.21, pos, 0.84, 0.42, 0.48)
      }
    }
  } else {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const z = (i - 2) * 1.8
        a.box(tin, sign * 5.05, 1.14, z, 0.63, 0.39, 0.63)
        a.box(tin, sign * 5.25, 0.67, z, 0.32, 1.23, 0.63)
        a.box(tin, sign * 5.51, 0.13, z, 0.79, 0.26, 0.65)
      }
    }
    a.disk(caseBlack, 0, -0.1, 0, 2.32, 0.51)
    a.disk(lensBlue, 0, -0.36, 0, 1.41, 0.14)
  }
  const part = a.finish()
  const art = document.createElement('canvas')
  art.width = 256
  art.height = 128
  const ctx = art.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.fillStyle = '#b2bcc0'
  ctx.font = '600 76px Consolas, monospace'
  ctx.fillText(radio ? 'BLE' : 'OPT', 128, 88)
  const map = new T.CanvasTexture(art)
  map.colorSpace = T.SRGBColorSpace
  const lettering = new T.Mesh(
    new T.PlaneGeometry(size * 0.72, size * 0.36).rotateX(-Math.PI / 2).translate(0, h + 0.18, 0),
    new T.MeshStandardMaterial({ map, alphaTest: 0.36 }),
  )
  part.add(lettering)
  return part
}
function createEncoder() {
  const a = new PartGeometry()
  const frame = roundedProfile(10, 12.45, 3.76, 0.42, 6.225)
  frame.holes.push(circle(0, 9.3, 2.67))
  const panel = new T.ExtrudeGeometry(frame, {
    depth: 2.55,
    bevelEnabled: false,
    curveSegments: 14,
  })
  a.add(resin, panel.rotateY(Math.PI / 2).translate(-1.28, 0, 0))
  for (const sign of [-1, 1]) {
    const face = new T.ExtrudeGeometry(frame, {
      depth: 0.28,
      bevelEnabled: false,
      curveSegments: 14,
    })
    a.add(tin, face.rotateY(Math.PI / 2).translate(sign * 1.405 - 0.14, 0, 0))
    for (const z of [-3.65, 3.65]) {
      a.add(
        gold,
        new T.CylinderGeometry(0.54, 0.54, 0.18, 16)
          .rotateZ(Math.PI / 2)
          .translate(sign * 1.51, 3.47, z),
      )
    }
  }
  const bushing = new T.Shape()
  bushing.absarc(0, 0, 2.61, 0, TURN, false)
  const socket = Array.from(
    { length: 6 },
    (_, i) => new T.Vector2(1.235 * Math.cos((i * TURN) / 6), 1.235 * Math.sin((i * TURN) / 6)),
  )
  bushing.holes.push(new T.Path(socket))
  const collar = new T.ExtrudeGeometry(bushing, {
    depth: 3.15,
    bevelEnabled: false,
    curveSegments: 20,
  })
  addPins(a, [-3, 0, 3])
  const frameGroup = a.finish()
  const rotor = new T.Mesh(collar.rotateY(Math.PI / 2).translate(-1.575, 0, 0), gold)
  rotor.position.y = 9.3
  rotor.name = 'encoder-rotor'
  frameGroup.add(rotor)
  return frameGroup
}

function createLens() {
  const a = new PartGeometry()
  a.box(glass, 0, -0.48, 0, 11, 0.96, 10, 0.35)
  for (const x of [-4.25, 4.25]) a.box(glass, x, -1.24, 0, 1.35, 1.01, 8, 0.16)
  a.disk(glass, 0, -2.15, 0, 3.32, 3.2)
  a.disk(lensBlue, 0, -2.31, 0, 2.04, 2.81)
  a.add(glass, new T.SphereGeometry(2.6, 32, 16).scale(1, 0.23, 1).translate(0, -3.502, 0))
  return a.finish()
}
function createPowerSwitch() {
  const a = new PartGeometry()
  a.box(tin, 0, -0.92, 0, 7, 1.84, 4, 0.16)
  a.box(caseBlack, 0, -1.91, 0, 5.9, 0.18, 3, 0.06)
  a.box(resin, 0, -3.16, 0, 2.85, 2.5, 2.1, 0.12)
  for (const x of [-0.97, -0.48, 0, 0.48, 0.97]) a.box(caseBlack, x, -4.43, 0, 0.25, 0.14, 2.05)
  for (const x of [-2.38, 0, 2.38]) a.box(gold, x, -0.17, 1.99, 0.5, 0.25, 1.21)
  return a.finish()
}

export function createCircuit(): Record<Part, T.Group> {
  const left = createButton()
  return {
    board: createBoard(),
    radio: createChip(true),
    sensor: createChip(false),
    left,
    right: left.clone(),
    middle: createButton(true),
    encoder: createEncoder(),
    lens: createLens(),
    power: createPowerSwitch(),
  }
}
