import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Exhibit } from './types'

// Traditional mechanical cooker. Heater, pan and outer spring relationship:
// https://static-pt.com/modelManual/PAN-SRGA321FH_sm.pdf?v=1670975718320#page=7
// Illustrative proportions; the thermostat's inner mechanism and the wiring are omitted.
type Profile = [radius: number, y: number][]
const TAU = Math.PI * 2
const VIEW: [number, number, number] = [1.92, 3.6, 8]
const CONTACT = 0.62
const TRAVEL = 0.104

function finish(color: number, metalness = 0, roughness = 0.36) {
  return new T.MeshStandardMaterial({ color, metalness, roughness })
}
function createPalette() {
  return {
    ivory: finish(0xffefd8, 0.09, 0.24),
    enamel: finish(0xd53a13, 0.19, 0.19),
    red: finish(0xf34a12, 0.04, 0.29),
    brass: finish(0xd1aa72, 0.72, 0.34),
    polished: finish(0xf5f6fb, 0.87, 0.18),
    silver: finish(0xdcdad7, 0.71, 0.28),
    spun: finish(0xbebfc3, 0.57, 0.4),
    shadow: finish(0x141315, 0.02, 0.78),
    obsidian: finish(0x3a3738, 0.03, 0.36),
    grip: finish(0x292728, 0.03, 0.39),
    graphite: finish(0x545256, 0.57, 0.32),
    lining: finish(0x29292b, 0.1, 0.58),
  }
}
type Palette = ReturnType<typeof createPalette>
function attach(
  parent: T.Group,
  material: T.Material,
  geometry: T.BufferGeometry,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
function mount(parent: T.Group, x = 0, y = 0, z = 0) {
  const child = new T.Group()
  child.position.set(x, y, z)
  parent.add(child)
  return child
}
function spin(group: T.Group, material: T.Material, points: Profile, steps = 112) {
  return attach(
    group,
    material,
    new T.LatheGeometry(
      points.map(([x, y]) => new T.Vector2(x, y)),
      steps,
    ),
  )
}
function ring(group: T.Group, material: T.Material, r: number, wire: number, y: number) {
  return attach(group, material, new T.TorusGeometry(r, wire, 10, 112).rotateX(Math.PI / 2), 0, y)
}
function stud(
  group: T.Group,
  material: T.Material,
  r: number,
  h: number,
  x: number,
  y: number,
  z: number,
) {
  return attach(group, material, new T.CylinderGeometry(r, r, h, 32), x, y, z)
}
function plate(
  group: T.Group,
  material: T.Material,
  w: number,
  h: number,
  d: number,
  r: number,
  x: number,
  y: number,
  z: number,
) {
  return attach(group, material, new RoundedBoxGeometry(w, h, d, 2, r), x, y, z)
}
// Rounded perimeter with an independently sized rolled edge. The front face lies on +Z.
function stamp(shape: T.Shape, thickness: number, round: number) {
  return new T.ExtrudeGeometry(shape, {
    depth: thickness - 2 * round,
    curveSegments: 7,
    bevelSize: round,
    bevelThickness: round,
    bevelSegments: 4,
  }).translate(0, 0, round - thickness / 2)
}
function frame(
  group: T.Group,
  material: T.Material,
  w: number,
  h: number,
  d: number,
  r: number,
  x: number,
  y: number,
  z: number,
  bevel: number,
) {
  const a = w * 0.5 - bevel,
    b = h * 0.5 - bevel,
    u = r - bevel
  const path = new T.Shape()
  path.moveTo(-a + u, -b)
  path.lineTo(a - u, -b)
  path.quadraticCurveTo(a, -b, a, -b + u)
  path.lineTo(a, b - u)
  path.quadraticCurveTo(a, b, a - u, b)
  path.lineTo(-a + u, b)
  path.quadraticCurveTo(-a, b, -a, b - u)
  path.lineTo(-a, -b + u)
  path.quadraticCurveTo(-a, -b, -a + u, -b)
  return attach(group, material, stamp(path, d, bevel), x, y, z)
}

function screw(parent: T.Group, m: Palette, x: number, y: number, z: number, scale = 1) {
  const rivet = mount(parent, x, y, z)
  rivet.scale.setScalar(scale)
  stud(rivet, m.shadow, 0.036, 0.008, 0, 0, 0)
  stud(rivet, m.polished, 0.031, 0.014, 0, 0.007, 0)
  const slot = mount(rivet, 0, 0.014, 0)
  slot.rotation.y = 0.37
  plate(slot, m.shadow, 0.035, 0.002, 0.006, 0.0008, 0, 0, 0)
  plate(slot, m.shadow, 0.006, 0.002, 0.035, 0.0008, 0, 0, 0)
  return rivet
}

const VENT_X = 0.776,
  VENT_Z = 0.465
// Remove the annular strip directly under the vent on both sides of the lid.
function pierceCover(lid: T.Group, material: T.Material, profile: Profile) {
  const segments = 192
  const mesh = spin(lid, material, profile, segments)
  const { geometry } = mesh
  const indices = geometry.index!
  const keep: number[] = []
  const rows = profile.length - 1
  const start = profile.findIndex(([r]) => r === 0.832 || r === 0.978)
  const angle = Math.atan2(VENT_X, VENT_Z)
  for (let cell = 0; cell < indices.count / 6; cell++) {
    const sector = ((Math.floor(cell / rows) + 0.5) * TAU) / segments
    if (cell % rows === start && Math.abs(sector - angle) < 0.08) continue
    for (let j = 0; j < 6; j++) keep.push(indices.getX(cell * 6 + j))
  }
  geometry.setIndex(keep)
}

function makeCover(lid: T.Group, m: Palette) {
  // Spun shallow dome with two concentric pressed shoulders and a folded rim.
  pierceCover(lid, m.enamel, [
    [1.31, 1.963],
    [1.319, 1.973],
    [1.313, 1.992],
    [1.275, 2.068],
    [1.252, 2.102],
    [1.227, 2.115],
    [1.149, 2.137],
    [1.136, 2.147],
    [1.127, 2.157],
    [1.105, 2.164],
    [0.978, 2.1812],
    [0.832, 2.2009],
    [0.683, 2.221],
    [0.653, 2.224],
    [0.629, 2.222],
    [0.619, 2.226],
    [0.602, 2.234],
    [0.58, 2.237],
    [0.32, 2.253],
    [0, 2.26],
  ])
  pierceCover(lid, m.silver, [
    [0, 2.224],
    [0.32, 2.218],
    [0.625, 2.197],
    [0.832, 2.1658],
    [0.978, 2.1439],
    [1.11, 2.124],
    [1.218, 2.09],
    [1.241, 2.063],
    [1.283, 1.974],
    [1.298, 1.953],
    [1.31, 1.963],
  ])
  spin(lid, m.polished, [
    [1.16, 1.963],
    [1.16, 1.944],
    [1.18, 1.94],
    [1.336, 1.94],
    [1.35, 1.947],
    [1.351, 1.967],
    [1.344, 1.977],
    [1.33, 1.981],
    [1.312, 1.977],
    [1.305, 1.966],
    [1.284, 1.959],
    [1.16, 1.963],
  ])
  ring(lid, m.spun, 1.282, 0.012, 1.937)
  ring(lid, m.shadow, 1.321, 0.005, 1.977)
  // One heat-insulating bridge with flanged end mounts.
  const grip = new T.Shape()
  grip.moveTo(-0.568, 2.264)
  grip.bezierCurveTo(-0.556, 2.55, -0.452, 2.608, -0.284, 2.621)
  grip.quadraticCurveTo(0, 2.642, 0.284, 2.621)
  grip.bezierCurveTo(0.452, 2.608, 0.556, 2.55, 0.568, 2.264)
  grip.lineTo(0.42, 2.264)
  grip.bezierCurveTo(0.412, 2.41, 0.366, 2.45, 0.271, 2.458)
  grip.quadraticCurveTo(0, 2.476, -0.271, 2.458)
  grip.bezierCurveTo(-0.366, 2.45, -0.412, 2.41, -0.42, 2.264)
  grip.closePath()
  const handle = attach(lid, m.grip, stamp(grip, 0.219, 0.033))
  handle.geometry.translate(0, -2.264, 0).scale(1, 1.115, 1).translate(0, 2.264, 0)
  for (const sign of [-1, 1]) {
    const base = mount(lid, sign * 0.54, 2.244, 0)
    base.rotation.z = -sign * 0.068
    frame(base, m.shadow, 0.371, 0.292, 0.018, 0.123, sign * 0.016, -0.013, 0, 0.007).rotation.x =
      -Math.PI / 2
    frame(base, m.silver, 0.364, 0.286, 0.051, 0.12, sign * 0.016, 0.011, 0, 0.014).rotation.x =
      -Math.PI / 2
    frame(base, m.polished, 0.235, 0.268, 0.088, 0.085, -sign * 0.044, 0.044, 0, 0.017).rotation.x =
      -Math.PI / 2
    screw(base, m, sign * 0.139, 0.036, 0, 0.97)
  }
  const vent = mount(lid, VENT_X, 2.19, VENT_Z)
  vent.rotation.set(0.071, 0, -0.127)
  spin(
    vent,
    m.polished,
    [
      [0.066, -0.052],
      [0.104, -0.052],
      [0.113, -0.048],
      [0.113, -0.036],
      [0.11, -0.03],
      [0.11, 0.014],
      [0.118, 0.024],
      [0.118, 0.03],
      [0.066, 0.029],
      [0.066, -0.052],
    ],
    48,
  )
  ring(vent, m.shadow, 0.115, 0.008, 0.007)
  const grille = new T.Shape()
  const bore = new T.MeshBasicMaterial({ color: 0x201e1f, side: T.BackSide })
  grille.absarc(0, 0, 0.114, 0, TAU, false)
  for (const x of [-0.035, 0.035])
    for (const y of [-0.035, 0.035]) {
      const opening = new T.Path()
      opening.absarc(x, y, 0.022, 0, TAU, true)
      grille.holes.push(opening)
      attach(vent, bore, new T.CylinderGeometry(0.0188, 0.0188, 0.024, 16, 1, true), x, 0.024, -y)
    }
  attach(vent, m.silver, stamp(grille, 0.016, 0.003), 0, 0.032).rotation.x = -Math.PI / 2
  ring(vent, m.polished, 0.113, 0.005, 0.039)
  for (const sign of [-1, 1]) stud(lid, m.spun, 0.045, 0.024, 0.49 * sign, 2.198, 0)
}

function makePan(pan: T.Group, m: Palette) {
  spin(pan, m.graphite, [
    [0, CONTACT],
    [0.95, CONTACT],
    [0.983, 0.627],
    [1.022, 0.647],
    [1.052, 0.675],
    [1.076, 0.72],
    [1.088, 0.773],
    [1.097, 0.84],
    [1.136, 1.86],
    [1.152, 1.89],
    [1.173, 1.898],
    [1.215, 1.9],
    [1.221, 1.926],
    [1.104, 1.926],
  ])
  spin(pan, m.lining, [
    [1.104, 1.926],
    [1.092, 1.916],
    [1.048, 0.839],
    [1.04, 0.788],
    [1.024, 0.739],
    [0.987, 0.7],
    [0.938, 0.683],
    [0.86, 0.679],
    [0, 0.679],
  ])
  spin(pan, m.polished, [
    [1.162, 1.895],
    [1.228, 1.894],
    [1.243, 1.901],
    [1.245, 1.923],
    [1.235, 1.938],
    [1.213, 1.94],
    [1.121, 1.939],
    [1.095, 1.93],
    [1.09, 1.915],
    [1.162, 1.895],
  ])
  // Contrasting water marks following the tapered inner wall.
  const scale = mount(pan)
  const markings = new T.MeshBasicMaterial({ color: 0xdcd9d2 })
  scale.rotation.y = Math.atan2(VIEW[0], VIEW[2])
  for (let i = 0; i < 9; i++) {
    const y = 0.917 + i * 0.103
    const radius = 1.048 + (y - 0.839) * 0.0408 - 0.004
    const arc = i % 2 === 0 ? 0.208 : 0.102
    const line = new T.CylinderGeometry(
      radius,
      radius,
      0.013,
      24,
      1,
      true,
      Math.PI - arc / 2,
      arc,
    ).scale(-1, 1, 1)
    attach(scale, markings, line, 0, y, 0)
  }
}

// A circular machining pattern. Anisotropy follows the lathe cuts as the viewer turns.
function brushedAluminium() {
  const side = 512
  const samples = new Uint8Array(side * side * 4)
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      const x = i + 0.5 - side / 2,
        y = j + 0.5 - side / 2
      const r = Math.hypot(x, y)
      const index = (j * side + i) * 4
      samples[index] = Math.round(127.5 * (1 + x / r))
      samples[index + 1] = Math.round(127.5 * (1 + y / r))
      samples[index + 2] = 255
      samples[index + 3] = 255
    }
  const direction = new T.DataTexture(samples, side, side)
  direction.needsUpdate = true
  const plate = document.createElement('canvas')
  plate.width = plate.height = 1024
  const ctx = plate.getContext('2d')!
  ctx.fillStyle = '#ecedee'
  ctx.fillRect(0, 0, 1024, 1024)
  for (let i = 1; i < 85; i++) {
    ctx.strokeStyle = i % 4 === 0 ? '#acb1b6' : '#c7cace'
    ctx.lineWidth = i % 4 === 0 ? 1.8 : 1
    ctx.beginPath()
    ctx.arc(512, 512, 128 + i * 4.5, 0, TAU)
    ctx.stroke()
  }
  const map = new T.CanvasTexture(plate)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshPhysicalMaterial({
    map,
    anisotropyMap: direction,
    anisotropy: 0.83,
    metalness: 0.81,
    roughness: 0.31,
  })
}

function makeHeater(group: T.Group, m: Palette) {
  spin(group, m.silver, [
    [0.227, 0.493],
    [0.924, 0.493],
    [0.947, 0.497],
    [0.96, 0.512],
    [0.97, 0.545],
    [0.971, 0.596],
    [0.965, 0.609],
    [0.954, 0.617],
    [0.941, CONTACT],
  ])
  spin(group, m.silver, [
    [0.241, CONTACT],
    [0.233, 0.619],
    [0.226, 0.609],
    [0.225, 0.593],
    [0.225, 0.505],
    [0.227, 0.493],
  ])
  ring(group, m.spun, 0.964, 0.008, 0.554)
  attach(
    group,
    brushedAluminium(),
    new T.RingGeometry(0.241, 0.941, 112).rotateX(-Math.PI / 2),
    0,
    CONTACT,
  )
  ring(group, m.graphite, 0.241, 0.004, 0.616)
  // Cast channel for the heating element on the underside.
  ring(group, m.spun, 0.774, 0.053, 0.477)
  ring(group, m.spun, 0.261, 0.025, 0.487)
}

function makeThermostat(group: T.Group, m: Palette) {
  const head = mount(group)
  spin(
    head,
    m.polished,
    [
      [0, 0.454],
      [0.171, 0.454],
      [0.185, 0.46],
      [0.19, 0.47],
      [0.19, 0.597],
      [0.186, 0.612],
      [0.173, CONTACT],
      [0, CONTACT],
    ],
    72,
  )
  ring(head, m.spun, 0.186, 0.005, 0.482)
  ring(head, m.silver, 0.19, 0.004, 0.59)
  spin(
    head,
    m.graphite,
    [
      [0.06, 0.299],
      [0.066, 0.304],
      [0.066, 0.443],
      [0.133, 0.443],
      [0.146, 0.448],
      [0.142, 0.455],
      [0.06, 0.455],
      [0.06, 0.299],
    ],
    48,
  )
  stud(group, m.spun, 0.048, 0.247, 0, 0.301, 0)
  stud(group, m.spun, 0.159, 0.028, 0, 0.194, 0)
  ring(group, m.polished, 0.15, 0.008, 0.202)
  // Only the exposed compression spring is animated. It follows the pan until the stop.
  const height = 0.236
  const helix = Array.from({ length: 157 }, (_, i) => {
    const f = i / 156
    return new T.Vector3(
      0.124 * Math.cos(TAU * 3.75 * f),
      0.009 + f * (height - 0.018),
      0.124 * Math.sin(TAU * 3.75 * f),
    )
  })
  const spring = attach(
    group,
    m.silver,
    new T.TubeGeometry(new T.CatmullRomCurve3(helix), 128, 0.011, 10),
    0,
    0.208,
    0,
  )
  return (lift: number) => {
    head.position.y = Math.min(lift, TRAVEL)
    spring.scale.y = 1 + head.position.y / height
  }
}
function addGrips(body: T.Group, m: Palette) {
  const handle = new T.Shape()
  handle.moveTo(1.316, 1.285)
  handle.lineTo(1.353, 1.285)
  handle.bezierCurveTo(1.413, 1.301, 1.394, 1.495, 1.593, 1.495)
  handle.lineTo(1.698, 1.495)
  handle.quadraticCurveTo(1.756, 1.495, 1.756, 1.567)
  handle.lineTo(1.756, 1.628)
  handle.quadraticCurveTo(1.756, 1.688, 1.693, 1.688)
  handle.lineTo(1.316, 1.688)
  handle.closePath()
  const shape = stamp(handle, 0.535, 0.03)
  for (const sign of [-1, 1]) {
    const side = mount(body)
    side.rotation.y = sign < 0 ? Math.PI : 0
    attach(side, m.obsidian, shape)
    frame(side, m.spun, 0.632, 0.488, 0.048, 0.079, 1.325, 1.475, 0, 0.013).rotation.y = Math.PI / 2
    frame(side, m.grip, 0.602, 0.473, 0.034, 0.069, 1.352, 1.478, 0, 0.011).rotation.y = Math.PI / 2
    for (const z of [-0.328, 0.328]) {
      const tab = mount(side, 1.323, 1.468, z)
      tab.rotation.y = z < 0 ? Math.PI : 0
      frame(tab, m.silver, 0.126, 0.426, 0.035, 0.053, 0, 0, 0, 0.012)
      for (const y of [-0.108, 0.108]) screw(tab, m, 0, y, 0.018, 0.79).rotation.x = Math.PI / 2
    }
    for (let i = 0; i < 5; i++) {
      plate(side, m.grip, 0.022, 0.016, 0.372, 0.007, 1.45 + i * 0.056, 1.718, 0)
    }
  }
}

function addControlPanel(body: T.Group, m: Palette) {
  const panel = mount(body, 0, 1.035, 1.282)
  frame(panel, m.obsidian, 0.913, 0.99, 0.152, 0.173, 0, 0, 0, 0.03)
  frame(panel, m.polished, 0.9, 0.976, 0.12, 0.166, 0, 0, 0.062, 0.026)
  frame(panel, m.shadow, 0.855, 0.938, 0.045, 0.147, 0, 0, 0.113, 0.014)
  frame(panel, m.ivory, 0.833, 0.921, 0.071, 0.133, 0, 0, 0.129, 0.03)

  const label = document.createElement('canvas')
  label.width = 768
  label.height = 144
  const ctx = label.getContext('2d')!
  ctx.fillStyle = '#211b14'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 94px "Microsoft YaHei", "PingFang SC", sans-serif'
  ctx.fillText('煮饭', 191, 78)
  ctx.fillText('保温', 577, 78)
  const type = new T.CanvasTexture(label)
  type.colorSpace = T.SRGBColorSpace
  type.anisotropy = 4
  attach(
    panel,
    new T.MeshBasicMaterial({ map: type, transparent: true, depthWrite: false }),
    new T.PlaneGeometry(0.664, 0.1245),
    0,
    0.057,
    0.1656,
  )
  for (const side of [-1, 1]) {
    const socket = mount(panel, side * 0.167, 0.218, 0.166)
    socket.rotation.x = Math.PI / 2
    stud(socket, m.shadow, 0.083, 0.014, 0, 0, 0)
    ring(socket, m.polished, 0.076, 0.0075, 0.012)
    stud(socket, m.brass, 0.068, 0.017, 0, 0.01, 0)
    const color = side < 0 ? 0xd31406 : 0xff9f0a
    const glass = finish(color, 0.18, 0.127)
    glass.emissive.setHex(color).multiplyScalar(0.088)
    const dome = attach(socket, glass, new T.SphereGeometry(0.062, 32, 16), 0, 0.017)
    dome.scale.y = 0.48
    const glint = attach(
      socket,
      m.silver,
      new T.SphereGeometry(0.008, 12, 8),
      -0.027,
      0.041,
      -0.021,
    )
    glint.scale.set(1.5, 0.46, 0.7)
    screw(panel, m, 0.339 * side, -0.219, 0.17, 0.75).rotation.x = Math.PI / 2
  }
  frame(panel, m.brass, 0.538, 0.217, 0.021, 0.063, 0, -0.203, 0.17, 0.008)
  frame(panel, m.shadow, 0.503, 0.183, 0.017, 0.051, 0, -0.203, 0.182, 0.006)
  const lever = mount(panel, 0, -0.213, 0.179)
  lever.rotation.x = 0.13
  plate(lever, m.grip, 0.24, 0.096, 0.156, 0.019, 0, 0, 0.055)
  plate(lever, m.red, 0.322, 0.127, 0.18, 0.026, 0, 0, 0.174)
  for (let i = -3; i <= 3; i++)
    plate(lever, m.enamel, 0.014, 0.01, 0.119, 0.004, i * 0.037, 0.064, 0.173)
}

function makeHousing(body: T.Group, m: Palette) {
  spin(body, m.ivory, [
    [1.078, 0.331],
    [1.212, 0.331],
    [1.245, 0.343],
    [1.292, 0.385],
    [1.313, 0.428],
    [1.321, 0.465],
    [1.339, 1.712],
    [1.341, 1.819],
    [1.337, 1.852],
    [1.325, 1.865],
    [1.195, 1.865],
    [1.168, 1.821],
    [1.161, 0.34],
    [1.078, 0.331],
  ])
  spin(body, m.spun, [
    [0.193, 0.256],
    [1.097, 0.256],
    [1.16, 0.297],
    [1.177, 0.376],
    [1.192, 1.815],
    [1.21, 1.871],
    [1.195, 1.882],
    [1.163, 1.85],
    [1.153, 0.389],
    [1.141, 0.364],
    [1.1, 0.336],
    [0.997, 0.327],
    [0.19, 0.327],
    [0.184, 0.315],
    [0.184, 0.26],
    [0.193, 0.256],
  ])
  spin(
    body,
    m.polished,
    [
      [1.153, 1.818],
      [1.17, 1.874],
      [1.2, 1.886],
      [1.327, 1.886],
      [1.35, 1.874],
      [1.35, 1.842],
      [1.343, 1.822],
      [1.333, 1.817],
      [1.332, 1.837],
      [1.155, 1.837],
      [1.153, 1.818],
    ].reverse() as Profile,
  )
  ring(body, m.graphite, 1.341, 0.007, 1.82)
  ring(body, m.obsidian, 1.317, 0.011, 1.885)
  ring(body, m.spun, 0.237, 0.012, 0.327)
  ring(body, m.spun, 1.045, 0.023, 0.331)
  for (let i = 0; i < 3; i++) {
    const support = mount(body)
    support.rotation.y = (i * TAU) / 3 + 0.36
    stud(support, m.spun, 0.061, 0.16, 0, 0.41, 0.606)
    stud(support, m.silver, 0.085, 0.016, 0, 0.485, 0.606)
  }
  for (let i = 0; i < 4; i++) {
    const tab = mount(body)
    tab.rotation.y = ((i + 0.5) * TAU) / 4
    plate(tab, m.silver, 0.126, 1.36, 0.026, 0.009, 0, 1.041, 1.156).rotation.x = 0.007
    screw(tab, m, 0, 1.652, 1.142, 0.68).rotation.x = -Math.PI / 2
  }
  spin(body, m.obsidian, [
    [0, 0.099],
    [1.061, 0.099],
    [1.147, 0.111],
    [1.192, 0.132],
    [1.214, 0.17],
    [1.261, 0.313],
    [1.26, 0.34],
    [1.24, 0.353],
    [1.219, 0.35],
    [1.167, 0.235],
    [0, 0.157],
  ])
  ring(body, m.shadow, 1.254, 0.009, 0.336)
  const slots = []
  for (let j = 0; j < 6; j++)
    for (let i = -7; i <= 7; i++) {
      const a = (j * TAU) / 6 + i * 0.049
      slots.push(
        new T.CapsuleGeometry(0.012, 0.092, 3, 6)
          .rotateX(0.316)
          .translate(0, 0.23, 1.233)
          .rotateY(a),
      )
    }
  attach(body, m.shadow, mergeGeometries(slots))
  for (const x of [-0.845, 0.845])
    for (const z of [-0.599, 0.599]) {
      const foot = mount(body, x, 0, z)
      spin(
        foot,
        m.grip,
        [
          [0, 0.001],
          [0.083, 0.001],
          [0.097, 0.014],
          [0.112, 0.102],
          [0.106, 0.133],
          [0, 0.133],
        ],
        40,
      )
      ring(foot, m.shadow, 0.105, 0.007, 0.08)
      stud(foot, m.shadow, 0.086, 0.01, 0, 0, 0)
    }
  for (const angle of [-0.91, 0.91, 2.25, -2.25]) {
    const base = mount(body)
    base.rotation.y = angle
    screw(base, m, 0, 0.493, 1.322, 0.86).rotation.x = Math.PI / 2
  }
  addGrips(body, m)
  addControlPanel(body, m)
}

// All fittings on a rigid part move together. Group their geometry by finish
// so each screw and rib does not require a separate draw call.
function batchFittings(part: T.Group) {
  const batches = new Map<string, { material: T.Material; shapes: T.BufferGeometry[] }>()
  part.updateMatrixWorld(true)
  part.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return
    const key = mesh.material.id + (mesh.geometry.index ? 'indexed' : 'plain')
    if (!batches.has(key)) batches.set(key, { material: mesh.material, shapes: [] })
    batches.get(key)!.shapes.push(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld))
  })
  part.clear()
  for (const { material, shapes } of batches.values()) {
    attach(part, material, shapes.length === 1 ? shapes[0] : mergeGeometries(shapes))
  }
}

export function createCooker(): Exhibit {
  const root = new T.Group()
  const parts: Exhibit['parts'] = []
  function assembly(name: string, description: string) {
    const object = mount(root)
    object.name = name
    parts.push({ object, name, description })
    return object
  }
  const cover = assembly('锅盖', '拱形提把方便掀盖。盖子留住大部分热气，小孔给蒸汽留了出口。')
  const pan = assembly('内锅', '米和水装在这里。内锅放好后，锅底贴住发热盘，也压下了中间的感温头。')
  const heater = assembly(
    '发热盘',
    '盘里的电热元件把热量传给锅底。中央的圆孔留给能上下移动的感温头。',
  )
  const sensor = assembly(
    '中央温控器',
    '外弹簧让感温头紧贴锅底。米饭煮好后锅底温度升高，温控器通过连杆让开关跳到保温。',
  )
  const body = assembly(
    '锅身与开关',
    '锅身托着发热盘。按下前面的拨杆，里面的连杆就会带动煮饭开关。',
  )
  const materials = createPalette()
  makeCover(cover, materials)
  makePan(pan, materials)
  makeHeater(heater, materials)
  const release = makeThermostat(sensor, materials)
  makeHousing(body, materials)
  batchFittings(cover)
  batchFittings(body)

  // Slide along the projected horizontal only after each part clears the housing.
  const across = new T.Vector3(VIEW[2], 0, -VIEW[0]).normalize()
  const away = new T.Vector3(-VIEW[0], 0, -VIEW[2]).normalize()
  function pose(p: number) {
    const ease = (a: number, b: number) => T.MathUtils.smoothstep(p, a, b)
    const lidLift = ease(0, 0.24),
      lidSlide = ease(0.052, 0.24)
    const liftPan = ease(0.24, 0.382),
      clearPan = ease(0.382, 0.5)
    const liftHeater = ease(0.5, 0.642),
      clearHeater = ease(0.642, 0.76)
    const liftSensor = ease(0.76, 0.892),
      clearSensor = ease(0.892, 1)
    const panSide = 2.9 * clearPan + 2.02 * clearHeater + 0.18 * clearSensor
    const spread = clearPan - clearSensor
    const dy = 1.64 * liftPan + 0.16 * clearPan + 1.1 * liftHeater + 0.44 * liftSensor
    const dz = 0.52 * clearPan + 0.4 * clearHeater + 0.11 * clearSensor
    function place(part: T.Group, x: number, y: number, z: number) {
      part.position
        .copy(across)
        .multiplyScalar(-x + 0.46 * (panSide + 1.29 * (lidSlide - clearPan)))
        .addScaledVector(away, z)
      part.position.y = y - 0.43 * dy - 0.36 * lidLift
    }
    place(
      cover,
      panSide + 1.29 * lidSlide + 0.65 * spread,
      dy + 1.15 * lidLift,
      lidSlide * 0.85 + dz + 0.66 * spread,
    )
    place(pan, panSide, dy, dz)
    place(
      heater,
      2.86 * clearHeater + 0.61 * clearSensor,
      1.91 * liftHeater + 0.62 * liftSensor,
      0.44 * clearHeater,
    )
    place(sensor, 2.116 * clearSensor, 1.92 * liftSensor - 0.12 * clearSensor, -0.22 * clearSensor)
    place(body, 0, 0, 0)
    release(dy)
  }
  pose(0)
  return { root, view: VIEW, parts, pose }
}
