// Direct-lit LCD stack. LED layout, dimensions and the exploded spacing are illustrative.
// https://patents.google.com/patent/US7052152B2/en
// https://documents.cdn.ifixit.com/pdf/ifixit/guide_145338_en.pdf
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Exhibit } from './types'

type Point = [number, number]
type Position = [number, number, number]

// Original alpine lake illustration. Seeded details keep the thumbnail and 3D view identical.
function createLandscape() {
  const screen = document.createElement('canvas')
  const w = (screen.width = 1280),
    h = (screen.height = 720)
  const ctx = screen.getContext('2d')!
  let state = 19
  function rand() {
    state = (1664525 * state + 1013904223) >>> 0
    return state / 4294967296
  }
  function wash(top: number, bottom: number, ...colors: string[]) {
    const gradient = ctx.createLinearGradient(0, top, 0, bottom)
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
    return gradient
  }
  function fill(color: string | CanvasGradient, ...points: Point[]) {
    ctx.fillStyle = color
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.fill()
  }
  const horizon = 455
  ctx.fillStyle = wash(0, horizon, '#0a6699', '#58c9d6', '#ffe9bb', '#ff8761')
  ctx.fillRect(0, 0, w, h)
  const halo = ctx.createRadialGradient(903, 238, 67, 903, 238, 265)
  halo.addColorStop(0, '#fff6cfcc')
  halo.addColorStop(1, '#ffc68200')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, w, horizon)
  ctx.fillStyle = '#fffbe3'
  ctx.beginPath()
  ctx.arc(903, 238, 78, 0, Math.PI * 2)
  ctx.fill()
  for (let i = 0; i < 42; i++) {
    const x = rand() * w,
      y = 65 + rand() * 207
    ctx.fillStyle = 'rgba(255,249,214,' + rand() * 0.42 + ')'
    ctx.beginPath()
    ctx.ellipse(x, y, rand() * 148, rand() * 2 + 0.4, -0.052, 0, Math.PI * 2)
    ctx.fill()
  }

  fill(
    wash(202, horizon, '#ff9c73', '#f35f64'),
    [0, 265],
    [137, 292],
    [562, 258],
    [659, 307],
    [740, 262],
    [790, 282],
    [840, 265],
    [927, 314],
    [998, 268],
    [1023, 278],
    [1154, 162],
    [1280, 222],
    [1280, horizon],
    [0, horizon],
  )
  fill(
    '#ffd4a0',
    [1040, 258],
    [1154, 162],
    [1225, 201],
    [1156, 188],
    [1168, 208],
    [1130, 201],
    [1106, 234],
    [1110, 216],
  )
  fill(
    wash(117, horizon, '#343770', '#c55570'),
    [0, 285],
    [99, 197],
    [140, 227],
    [258, 160],
    [299, 179],
    [390, 89],
    [455, 174],
    [488, 161],
    [617, 295],
    [657, 282],
    [780, 372],
    [842, 363],
    [1002, horizon],
    [0, horizon],
  )
  fill(
    '#ff9664',
    [390, 89],
    [455, 174],
    [488, 161],
    [617, 295],
    [657, 282],
    [780, 372],
    [540, 296],
    [501, 239],
    [490, 270],
    [454, 226],
    [482, 298],
    [414, 219],
    [431, 245],
    [368, 186],
  )
  fill(
    '#ffe2b8',
    [133, 232],
    [258, 160],
    [299, 179],
    [390, 89],
    [455, 174],
    [488, 161],
    [556, 230],
    [493, 184],
    [495, 205],
    [428, 163],
    [440, 191],
    [405, 154],
    [413, 192],
    [390, 140],
    [353, 229],
    [358, 184],
    [280, 253],
    [323, 192],
    [212, 259],
    [256, 193],
  )
  fill(
    '#fdf4e2',
    [299, 179],
    [390, 89],
    [455, 174],
    [401, 132],
    [390, 140],
    [384, 126],
    [353, 162],
    [357, 148],
  )
  fill(
    '#f97856',
    [0, 240],
    [185, 310],
    [246, 295],
    [334, 364],
    [454, 392],
    [598, horizon],
    [0, horizon],
  )
  fill(
    '#3f4876',
    [1280, 234],
    [1174, 248],
    [978, 352],
    [905, 335],
    [758, 405],
    [576, horizon],
    [1280, horizon],
  )
  // Soft reflections of the mountain silhouettes in the lake.
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, horizon, w, h - horizon)
  ctx.clip()
  ctx.translate(0, 2 * horizon)
  ctx.scale(1, -1)
  ctx.drawImage(screen, 0, 0)
  ctx.restore()
  ctx.fillStyle = wash(horizon, h, '#ffe6b8de', '#53d9d5e6', '#0593a6')
  ctx.fillRect(0, horizon, w, h - horizon)
  for (let i = 0; i < 800; i++) {
    const y = horizon + rand() * (h - horizon)
    const x = rand() * w
    ctx.fillStyle =
      Math.abs(x - 903) < 12 + rand() * (y - horizon) * 0.32 ? '#fff6cdac' : '#ebffe638'
    ctx.fillRect(x, y, rand() * (y - horizon) * 0.33 + 3, rand() * 2)
  }
  function shore(color: string, start: Point, end: Point, depth: number) {
    const [x, y] = start,
      dx = end[0] - x,
      dy = end[1] - y
    fill(color, start, end, [x, end[1]])
    for (let i = 0; i < 300; i++) {
      const t = rand(),
        u = x + dx * t,
        v = y + dy * t
      const r = (1 - t) * depth * (0.15 + rand()) + 3
      fill(color, [u - r * 0.23, v + 2], [u, v - r], [u + r * 0.23, v + 2])
    }
  }
  shore('#0e4566', [0, 315], [612, 467], 66)
  shore('#076074', [w, 297], [823, 475], 58)
  shore('#082e48', [w, 451], [1088, 524], 94)
  shore('#082d41', [0, 460], [393, 555], 124)
  // A single sail gives a sense of scale.
  fill('#163551', [693, 566], [778, 566], [768, 578], [703, 578])
  fill('#fffef6', [700, 559], [747, 452], [747, 559])
  fill('#ff623f', [751, 474], [773, 559], [751, 559])
  fill('#fffbd862', [715, 585], [760, 585], [744, 660])
  ctx.fillStyle = '#c5faf4'
  ctx.fillRect(677, 579, 124, 2)
  for (const [x, y] of [
    [690, 154],
    [720, 132],
    [756, 157],
  ]) {
    fill('#193456', [x - 15, y - 5], [x, y], [x + 12, y - 8], [x, y + 4])
  }
  const map = new T.CanvasTexture(screen)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function finish(color: number, metalness = 0.12, roughness = 0.36) {
  return new T.MeshStandardMaterial({ color, metalness, roughness })
}

function createGlass() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 144
  const ctx = canvas.getContext('2d')!
  const shine = ctx.createLinearGradient(14, 0, 224, 122)
  shine.addColorStop(0, '#536375')
  shine.addColorStop(0.42, '#162132')
  shine.addColorStop(0.43, '#1e2c3c')
  shine.addColorStop(0.82, '#0d141e')
  shine.addColorStop(1, '#162438')
  ctx.fillStyle = shine
  ctx.fillRect(0, 0, 256, 144)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}
function add(
  group: T.Group,
  material: T.Material,
  geometry: T.BufferGeometry,
  x: number,
  y: number,
  z: number,
) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  group.add(mesh)
  return mesh
}
function box(
  group: T.Group,
  material: T.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  r = 0,
) {
  const shape = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d)
  return add(group, material, shape, x, y, z)
}
function disc(
  group: T.Group,
  material: T.Material,
  r: number,
  h: number,
  x: number,
  y: number,
  z: number,
) {
  return add(group, material, new T.CylinderGeometry(r, r, h, 20).rotateX(Math.PI / 2), x, y, z)
}

function createBacklight(group: T.Group) {
  const white = finish(0xa5b1bc)
  const lens = finish(0x647889, 0.3, 0.24)
  const light = new T.MeshBasicMaterial({ color: 0xffd055 })
  const pads: T.BufferGeometry[] = [],
    lenses: T.BufferGeometry[] = [],
    leds: T.BufferGeometry[] = []
  for (let row = -2; row <= 2; row++) {
    const y = row * 17.5
    box(group, white, 156, 3.6, 0.28, 0, y, -2.35)
    for (let i = -4; i <= 4; i++) {
      const x = i * 17.2
      pads.push(new T.BoxGeometry(5, 5, 0.32).translate(x, y, -2.1))
      lenses.push(
        new T.CylinderGeometry(2, 2.5, 1.1, 20).rotateX(Math.PI / 2).translate(x, y, -1.42),
      )
      leds.push(
        new T.SphereGeometry(1.52, 16, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)
          .scale(1, 0.62, 1)
          .rotateX(Math.PI / 2)
          .translate(x, y, -0.85),
      )
    }
  }
  add(group, white, mergeGeometries(pads), 0, 0, 0)
  add(group, lens, mergeGeometries(lenses), 0, 0, 0)
  add(group, light, mergeGeometries(leds), 0, 0, 0)
  return light
}

// Illustration of a spatial distribution, not radiometric simulation.
// Project the same 9 x 5 array onto the optical sheet. Before the film seats,
// the broad overlapping spots give way to a nearly uniform lit surface.
function createDiffusionView(film: T.Mesh) {
  const sheet = document.createElement('canvas')
  sheet.width = 640
  sheet.height = 360
  const ctx = sheet.getContext('2d')!
  ctx.fillStyle = '#6596a7'
  ctx.fillRect(0, 0, 640, 360)
  for (let y = -2; y <= 2; y++)
    for (let x = -4; x <= 4; x++) {
      const cx = 320 + 17.2 * 4 * x,
        cy = 180 + 17.5 * 4 * y
      const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, 54)
      light.addColorStop(0, '#fffef2')
      light.addColorStop(0.4, '#e0f9ffdf')
      light.addColorStop(1, '#cae9ff00')
      ctx.fillStyle = light
      ctx.fillRect(cx - 54, cy - 54, 108, 108)
    }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const field = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const surface = new T.Mesh(new T.PlaneGeometry(158.6, 88.6), field)
  surface.position.z = 0.085
  film.add(surface)
  const lit = film.material as T.MeshStandardMaterial
  lit.emissive.set(0xdff6ff)
  return (phase: number) => {
    const smooth = T.MathUtils.smoothstep
    const intensity = smooth(phase, 1.65, 1.9) * (1 - smooth(phase, 3.55, 3.84))
    const spread = smooth(phase, 2.01, 2.39)
    field.opacity = intensity * (1 - spread)
    surface.visible = field.opacity > 0
    lit.emissiveIntensity = intensity * spread * 1.42
  }
}

function rectangle(width: number, height: number, x = 0, y = 0) {
  const path = new T.Shape()
  path.moveTo(x - width / 2, y - height / 2)
  path.lineTo(x + width / 2, y - height / 2)
  path.lineTo(x + width / 2, y + height / 2)
  path.lineTo(x - width / 2, y + height / 2)
  path.closePath()
  return path
}

function createHousing(group: T.Group, material: T.Material) {
  const rim = rectangle(162, 92.6, 0, -0.74)
  rim.holes.push(rectangle(140, 54, 0, -12))
  const wall = rectangle(142, 56, 0, -12)
  wall.holes.push(rectangle(140, 54, 0, -12))
  const plate = rectangle(142, 56, 0, -12)
  for (let i = -29; i <= 29; i++) plate.holes.push(rectangle(1.1, 4, i * 2.15, 10))
  for (const [shape, depth, z] of [
    [rim, 0.65, -4.46],
    [wall, 6.6, -10.93],
    [plate, 0.62, -11.55],
  ] as const) {
    add(
      group,
      material,
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelThickness: 0.16,
        bevelSize: 0.15,
        bevelSegments: 2,
      }),
      0,
      0,
      z,
    )
  }
}

function createBoards(group: T.Group) {
  const main = finish(0x188269)
  const power = finish(0xc99044)
  const chip = finish(0x222932)
  const tin = finish(0xbbc5cb, 0.65)
  const gold = finish(0xffba42, 0.38)
  for (const x of [-39, 39]) {
    box(group, x < 0 ? main : power, 44, 31, 0.52, x, -6, -4.5, 0.21)
    for (const dx of [-20, 20])
      for (const dy of [-13, 13]) {
        disc(group, tin, 0.93, 0.75, x + dx, dy - 6, -4.52)
        disc(group, chip, 0.4, 0.94, x + dx, dy - 6, -4.52)
      }
    for (let i = -4; i <= 4; i++) {
      box(group, gold, 1, 3, 0.1, x + i * 1.5, 8, -4.2)
      box(group, tin, 0.45, 0.65, 0.1, x + i * 1.5, -15, -4.2)
      box(group, tin, 0.45, 0.65, 0.1, x + i * 1.5, -7, -4.2)
    }
    box(group, chip, 10, 10, 1, x + 3, -2, -5.25, 0.24)
    for (let i = -4; i <= 4; i++) box(group, tin, 0.57, 9, 1.1, x + 3 + i, -2, -6.25)
  }
  for (const y of [-13, -6, 1]) {
    box(group, tin, 7, 4.5, 2.7, -58, y, -6.1, 0.38)
    box(group, chip, 0.24, 3.6, 1.6, -61.5, y, -6.1)
    disc(group, chip, 2.05, 5, 26, y, -7.2)
    disc(group, tin, 1.85, 0.24, 26, y, -9.75)
  }
  box(group, chip, 10, 8, 5, 53, -12, -7.25, 0.3)
  box(group, gold, 6.6, 8.1, 5.1, 53, -12, -7.25, 0.3)
  box(group, chip, 11, 5, 1, -38, -14, -5.3, 0.25)
  box(group, chip, 5, 8, 1, -24, -6, -5.3, 0.25)
}

function createFeet(group: T.Group, graphite: T.Material) {
  const rubber = finish(0x151a22)
  for (const side of [-1, 1]) {
    const base = new T.Vector3(55 * side, -46, -2)
    box(group, graphite, 5, 5, 5, base.x, -47, -2, 1)
    for (const dir of [-1, 1]) {
      const end = new T.Vector3(66 * side, -55, dir > 0 ? 15 : -18)
      const mid = base.clone().lerp(end, 0.5)
      const leg = box(group, graphite, 3.5, 2.1, base.distanceTo(end), mid.x, mid.y, mid.z, 0.68)
      leg.lookAt(end)
      box(group, rubber, 3.1, 0.6, 3.2, end.x, -56, end.z, 0.29)
    }
  }
}

export function createTelevision(): Exhibit {
  const root = new T.Group()
  const parts: Exhibit['parts'] = []
  const offsets: Position[] = []
  function assemble(name: string, description: string, offset: Position) {
    const object = new T.Group()
    object.name = name
    root.add(object)
    parts.push({ object, name, description })
    offsets.push(offset)
    return object
  }
  const graphite = finish(0x8895a4, 0.49, 0.28)
  const dark = finish(0x101116)
  const alu = finish(0xb3bcc5, 0.64, 0.28)
  const housing = finish(0x58606a, 0.14, 0.51)
  const bezel = assemble(
    '前框',
    '沿着屏幕四周围成一圈，压住面板边缘，也保护薄薄的玻璃。',
    [0, 0, 123],
  )
  for (const sign of [-1, 1]) box(bezel, graphite, 2, 92, 3.6, 81 * sign, 0, 2.8, 0.43)
  box(bezel, graphite, 164, 2, 3.6, 0, 46, 2.8, 0.4)
  box(bezel, graphite, 164, 3.5, 3.6, 0, -46.75, 2.8, 0.47)
  box(bezel, alu, 7, 0.46, 0.12, 0, -46.5, 4.63, 0.055)
  box(bezel, dark, 8, 1.1, 2.8, 0, -48.9, 2.5, 0.45)
  disc(bezel, new T.MeshBasicMaterial({ color: 0x72e0c3 }), 0.32, 0.24, 0, -48.88, 3.91)

  const panel = assemble(
    '液晶面板',
    '液晶自己不发光。每个小像素都能控制透过的光，配合彩色滤光片组成画面。',
    [0, 0, 87],
  )
  box(panel, dark, 160, 90, 1, 0, 0, 3.2, 0.29)
  add(panel, createGlass(), new T.PlaneGeometry(158, 88.875), 0, 0, 3.715)
  const picture = new T.MeshBasicMaterial({
    map: createLandscape(),
    toneMapped: false,
    transparent: true,
  })
  add(panel, picture, new T.PlaneGeometry(158, 88.875), 0, 0, 3.73)
  const optics = assemble(
    '扩散板与光学膜',
    '扩散板把一个个亮点摊成均匀的光，前面的薄膜让更多光朝屏幕正面射出。',
    [0, 0, 40],
  )
  box(optics, finish(0xf1f4fc), 159, 89, 0.65, 0, 0, 1.5, 0.22)
  const film = box(optics, finish(0xc3e5ea, 0.35, 0.2), 158.7, 88.7, 0.15, 0, 0, 2.2)

  const strips = assemble(
    'LED 灯条',
    '光就从这些小灯发出来。这台电视把灯条一排排装在屏幕后面。',
    [0, 0, -8],
  )
  const leds = createBacklight(strips)
  const diffusionView = createDiffusionView(film)
  const tray = assemble(
    '反光背板',
    '金属背板托住灯条，白色反光层把向后散开的光送回屏幕。',
    [0, 0, -58],
  )
  box(tray, alu, 163.2, 94, 0.8, 0, -0.74, -3.2, 0.37)
  box(tray, finish(0xffffff), 160, 90, 0.28, 0, 0, -2.65)
  for (const side of [-1, 1]) {
    box(tray, graphite, 1.5, 93, 5.1, 80.97 * side, -0.68, -1.2, 0.36)
    box(tray, graphite, 163, 1.5, 5.1, 0, 46 * side, -1.2, 0.36)
  }
  const boards = assemble(
    '主板与电源板',
    '主板把视频信号变成画面数据，电源板为电路和背光灯供电。',
    [0, 73, -105],
  )
  createBoards(boards)
  const boardPivot = new T.Vector3(0, -6, -6)
  for (const mesh of boards.children) mesh.position.sub(boardPivot)
  const shell = assemble(
    '后盖',
    '从背面找找成排的小孔。空气能从这里流通，带走电路工作时产生的热量。',
    [0, 0, -159],
  )
  createHousing(shell, housing)
  for (const x of [-18, 18])
    for (const y of [-30, 4]) {
      disc(shell, dark, 1.42, 0.43, x, y, -11.55)
      disc(shell, alu, 0.86, 0.45, x, y, -11.59)
      disc(shell, dark, 0.55, 0.51, x, y, -11.6)
    }
  const feet = assemble(
    '支脚',
    '两个支脚分在左右两侧，每只脚又向前后伸开，支撑宽宽的屏幕。',
    [0, -49, -58],
  )
  createFeet(feet, graphite)
  const litWhite = new T.Color(0xffffff)
  function pose(progress: number) {
    // Seven assembly intervals, stored in reverse so pose(1) remains the exploded drawing.
    const phase = 7 * (1 - progress)
    const left = (start: number, end: number) => 1 - T.MathUtils.smoothstep(phase, start, end)
    const open = [
      left(3.54, 4.05),
      left(3.06, 3.54),
      left(2.42, 2.96),
      left(1.09, 1.78),
      left(0, 1),
      left(4.92, 5.62),
      left(6, 6.34),
      left(6.38, 6.78),
    ]
    // Keep the still loose layers clear of the components underneath.
    const travel = [38 * open[0], 65 * open[1], 56 * open[2], 44 * open[3]]
    let z = -58 * open[4]
    tray.position.z = z
    for (let i = 3; i >= 0; i--) {
      z += travel[i]
      parts[i].object.position.z = z
    }
    diffusionView(phase)
    leds.color.set(0xffd055).lerp(litWhite, T.MathUtils.smoothstep(phase, 1.44, 1.8))
    film.position.z = 2.2 + 5 * open[2]
    root.rotation.y = -0.47 * left(0, 1)
    boards.position.copy(boardPivot)
    boards.position.y += 73 * left(0.1, 1.2)
    boards.position.z = boardPivot.z + tray.position.z - 46 * open[5]
    boards.rotation.x = Math.PI * left(0.28, 0.9)
    shell.position.z = boards.position.z + 6 - 71 * open[6]
    feet.position.fromArray(offsets[7]).multiplyScalar(open[7])
    feet.position.z = tray.position.z
    picture.opacity = T.MathUtils.smoothstep(phase, 6.86, 7)
    picture.visible = picture.opacity > 0
  }
  pose(0)
  return { root, parts, view: [0.52, 0.24, 1], pose }
}
