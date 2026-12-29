import * as THREE from 'three'
import type { Exhibit } from './types'

type Point = [x: number, y: number]
type PositionKey = [stage: number, x: number, y: number, z: number]
type Finish = THREE.MeshStandardMaterial

// 原创机械后拨示意。导轮以常见的半英寸链条节距排齿，其余尺寸仅供展示。
// 装配关系参考 Shimano EV-RD-R7000-SS-4339B，工作原理参考 Park Tool。
const CHAIN_PITCH_MM = 12.7
const TURN = Math.PI * 2
const LINK_SLOPE = 0.64
const PIVOT: Point = [-37, 20]
const GUIDE: Point = [-14, 6]
const TENSION: Point = [37, -64]

function metal(color: number, metalness = 0.68, roughness = 0.31) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness })
}

function subassembly(parent: THREE.Group, x = 0, y = 0, z = 0) {
  const group = new THREE.Group()
  group.position.set(x, y, z)
  parent.add(group)
  return group
}

function disk(radius: number, x = 0, y = 0) {
  const path = new THREE.Shape()
  path.absarc(x, y, radius, 0, TURN, false)
  return path
}

// Radius here is a cutback along each edge, so short edges cannot self-intersect.
function profile(points: Point[], cutback = 1.8) {
  const path = new THREE.Shape()
  const vertices = points.map(([x, y]) => new THREE.Vector2(x, y))
  const n = vertices.length
  vertices.forEach((v, i) => {
    const toward = (p: THREE.Vector2) =>
      v.clone().lerp(p, Math.min(0.45, cutback / v.distanceTo(p)))
    const a = toward(vertices[(i + n - 1) % n])
    const b = toward(vertices[(i + 1) % n])
    if (i === 0) path.moveTo(a.x, a.y)
    else path.lineTo(a.x, a.y)
    path.quadraticCurveTo(v.x, v.y, b.x, b.y)
  })
  path.closePath()
  return path
}

function solid(
  parent: THREE.Group,
  material: Finish,
  section: THREE.Shape,
  z: number,
  thickness: number,
  bevel = 0.35,
  segments = 6,
) {
  const geometry = new THREE.ExtrudeGeometry(section, {
    depth: thickness - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: bevel > 0.5 ? 3 : 2,
    curveSegments: segments,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.z = z - thickness * 0.5 + bevel
  parent.add(mesh)
  return mesh
}

function collar(
  parent: THREE.Group,
  material: Finish,
  radius: number,
  z: number,
  thickness: number,
  hole = 0,
  bevel = 0.22,
) {
  const b = Math.min(bevel, thickness * 0.42, (radius - hole) * 0.4)
  const h = thickness * 0.5
  const edge = b * 0.29
  const points: Point[] = [
    [hole, -h + b],
    [hole + edge, -h + edge],
    [hole + b, -h],
    [radius - b, -h],
    [radius - edge, -h + edge],
    [radius, -h + b],
    [radius, h - b],
    [radius - edge, h - edge],
    [radius - b, h],
    [hole + b, h],
    [hole + edge, h - edge],
    [hole, h - b],
    [hole, -h + b],
  ]
  const section = hole ? points : [[0, -h], ...points.slice(3, 9), [0, h]]
  const geometry = new THREE.LatheGeometry(
    section.map(([x, y]) => new THREE.Vector2(x, y)),
    radius > 6 ? 44 : radius < 1 ? 12 : 26,
  )
  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.x = Math.PI / 2
  mesh.position.z = z
  parent.add(mesh)
}

function spring(
  parent: THREE.Group,
  material: Finish,
  radius: number,
  length: number,
  turns: number,
  wire: number,
  z = 0,
) {
  class Helix extends THREE.Curve<THREE.Vector3> {
    constructor() {
      super()
    }
    getPoint(t: number, target = new THREE.Vector3()) {
      const a = t * TURN * turns
      return target.set(radius * Math.cos(a), radius * Math.sin(a), length * (t - 0.5))
    }
  }
  const body = new THREE.Mesh(
    new THREE.TubeGeometry(new Helix(), Math.ceil(turns * 24), wire, 8),
    material,
  )
  body.position.z = z
  parent.add(body)
}

function radial(r: number, a: number): Point {
  return [r * Math.cos(a), r * Math.sin(a)]
}

// Bicycle chain pitch fixes the tooth spacing. The tooth flanks are illustrative.
function sprocket(teeth: number) {
  const step = TURN / teeth
  const r = CHAIN_PITCH_MM / (2 * Math.sin(step / 2))
  const tip = r + (teeth === 12 ? 3 : 2.4)
  const section = new THREE.Shape()
  section.moveTo(...radial(r - 3.85, -step / 2))
  for (let i = 0; i < teeth; i++) {
    const p = (offset: number, radius: number) => radial(radius, step * (i + offset))
    section.quadraticCurveTo(...p(-0.23, r - 3.9), ...p(-0.16, r - 0.7))
    section.lineTo(...p(-0.116, tip - 0.45))
    section.quadraticCurveTo(...p(-0.1, tip), ...p(-0.07, tip))
    section.lineTo(...p(0.07, tip))
    section.quadraticCurveTo(...p(0.1, tip), ...p(0.116, tip - 0.45))
    section.lineTo(...p(0.16, r - 0.7))
    section.quadraticCurveTo(...p(0.23, r - 3.9), ...p(0.5, r - 3.85))
  }
  section.closePath()
  section.holes.push(disk(7.3))
  const windowCount = teeth / 2
  for (let i = 0; i < windowCount; i++) {
    const p = (offset: number, radius: number) =>
      radial(radius, (TURN * (i + offset)) / windowCount)
    section.holes.push(
      profile(
        [p(0.04, r - 7.3), p(0.41, r - 6.55), p(0.84, r - 7.3), p(0.64, 11.1), p(0.23, 10.65)],
        2.9,
      ),
    )
  }
  return { section, r }
}

export function createDerailleur(): Exhibit {
  const root = new THREE.Group()
  const parts: Exhibit['parts'] = []
  const moves: ((p: number) => void)[] = []
  const black = metal(0x2c3136, 0.46, 0.36)
  const shadow = metal(0x080a0b, 0.15, 0.53)
  const graphite = metal(0x535d65, 0.58, 0.32)
  const titanium = metal(0x919da7, 0.68, 0.28)
  const silver = metal(0xd6dcdf, 0.68, 0.24)
  const satin = metal(0xbec7cd, 0.72, 0.31)
  const red = metal(0xff541a, 0.32, 0.31)

  // 以讲解停点为时间单位。每次都从装好时的局部坐标算起，支持任意方向拖动。
  function track(part: THREE.Group, ...keys: PositionKey[]) {
    const base = part.position.clone()
    const path = keys.map(([stage, x, y, z]) => ({
      stage,
      position: base.clone().add(new THREE.Vector3(x, y, z)),
    }))
    moves.push((stage) => {
      let i = 1
      while (i < path.length - 1 && stage > path[i].stage) i++
      const a = path[i - 1]
      const b = path[i]
      const blend = THREE.MathUtils.smootherstep(stage, a.stage, b.stage)
      part.position.lerpVectors(a.position, b.position, blend)
    })
  }
  function assembly(name: string, description: string) {
    const object = subassembly(root)
    parts.push({ object, name, description })
    return object
  }

  // All axial coordinates refer to the exposed face of the socket head.
  function bolt(
    parent: THREE.Group,
    x: number,
    y: number,
    front: number,
    r: number,
    length: number,
    material = silver,
    shaftRadius = r * 0.6,
  ) {
    const body = subassembly(parent, x, y, front)
    const section = disk(r * 0.93)
    section.holes.push(
      profile(
        Array.from({ length: 6 }, (_, i) => radial(r * 0.49, (i * TURN) / 6)),
        0.06 * r,
      ),
    )
    solid(body, material, section, -r * 0.26, r * 0.52, r * 0.07, 16)
    collar(body, shadow, r * 0.65, -r * 0.54, r * 0.08)
    collar(body, material, shaftRadius, -r * 0.55 - length / 2, length, 0, 0.12)
    return body
  }

  function pulley(parent: THREE.Group, center: Point, teeth: number) {
    const wheel = subassembly(parent, ...center)
    const { section, r } = sprocket(teeth)
    solid(wheel, metal(0x404951, 0.53, 0.36), section, 0, 2.05, 0.22, 4)
    for (const side of [-1, 1]) {
      collar(wheel, black, r - 4.7, side * 1.25, 0.62, r - 6.4)
      collar(wheel, titanium, r - 5.1, side * 1.57, 0.12, r - 5.39)
      collar(wheel, graphite, 10.1, side * 1.72, 1.55, 7.1)
      collar(wheel, satin, 9.7, side * 2.5, 0.32, 8.5)
      collar(wheel, red, 8.6, side * 2.68, 0.55, 5.4)
      collar(wheel, silver, 5.35, side * 3.22, 2.53, 2.65)
      collar(wheel, black, 4.1, side * 4.6, 0.5, 2.65)
    }
    collar(wheel, titanium, 7.22, 0, 4.7, 2.6)
  }

  function cagePlate(parent: THREE.Group, outside: boolean) {
    const side = outside ? 1 : -1
    const cage = subassembly(parent, ...GUIDE, side * 6)
    const dx = TENSION[0] - GUIDE[0],
      dy = TENSION[1] - GUIDE[1]
    const length = Math.hypot(dx, dy)
    cage.rotation.z = Math.atan2(dy, dx)
    const pivot = new THREE.Vector2(PIVOT[0] - GUIDE[0], PIVOT[1] - GUIDE[1]).rotateAround(
      new THREE.Vector2(),
      -cage.rotation.z,
    )
    const { x, y } = pivot
    const top: Point[] = outside
      ? [
          [-13, 7],
          [x - 5, y + 11],
          [x - 11, y + 5],
          [x - 11.8, y - 4],
          [x - 4, y - 11],
          [x + 6, y - 11],
          [-1, -10],
        ]
      : [
          [-9, 8],
          [-10, -4],
          [-5, -10],
        ]
    const wall = profile(
      [
        ...top,
        [13, -10],
        [31, -14.5],
        [59, -13.8],
        [length + 4, -7.8],
        [length + 9, -3],
        [length + 9, 5],
        [length + 3, 9],
        [length - 13, 8],
        [55, 12],
        [30, 11.5],
        [13, 8.5],
      ],
      5.7,
    )
    wall.holes.push(disk(2.95))
    wall.holes.push(disk(2.95, length))
    if (outside) {
      wall.holes.push(disk(5.5, x, y))
      wall.holes.push(
        profile(
          [
            [-14, 1],
            [-20, -2],
            [-13, -7],
            [-8, -5],
          ],
          2,
        ),
      )
    }
    wall.holes.push(
      profile(
        [
          [11, -4],
          [35, -9.5],
          [42, -9],
          [30, 6.8],
          [21, 5],
        ],
        4.1,
      ),
    )
    wall.holes.push(
      profile(
        [
          [37, 7],
          [49, -9.3],
          [59, -8],
          [length - 9, -3],
          [length - 19, 3.3],
          [53, 6.7],
        ],
        4.3,
      ),
    )
    solid(cage, outside ? graphite : titanium, wall, 0, 2.4, 0.38)
    if (outside) {
      solid(
        cage,
        satin,
        profile(
          [
            [10, 7],
            [31, 9.2],
            [55, 9.5],
            [68, 6.2],
            [55, 11.5],
            [30, 11.2],
          ],
          2.4,
        ),
        1.34,
        0.43,
        0.1,
      )
      solid(
        cage,
        red,
        profile(
          [
            [41, -12.9],
            [59, -12.2],
            [77, -8.2],
            [59, -10.7],
            [41, -11.4],
          ],
          1,
        ),
        1.35,
        0.4,
        0.1,
      )
      collar(subassembly(cage, x, y), titanium, 10.6, 1.8, 1.65, 5.15)
    }
    for (const station of [0, length]) {
      const hub = subassembly(cage, station)
      collar(hub, black, 7.4, side * 1.58, 1.1, 2.65)
      collar(hub, outside ? red : satin, 6.95, side * 2.15, 0.55, 2.65)
      if (outside) {
        const screw = bolt(hub, 0, 0, 4.85, 5.35, 16.35, silver, 2.48)
        const delay = station === 0 ? 0 : 0.08
        track(screw, [2.19 + delay, 0, 0, 21], [2.44 + delay, 0, 0, 0])
        moves.push((stage) => {
          screw.rotation.z =
            TURN * (1 - THREE.MathUtils.smoothstep(stage, 2.31 + delay, 2.44 + delay))
        })
      } else collar(hub, titanium, 5.5, -2.6, 1.2, 2.45)
    }
    if (!outside) {
      // The small guide tab passes between the two chain runs.
      solid(
        cage,
        titanium,
        profile(
          [
            [39, 9],
            [47, 9],
            [47, 11.1],
            [39, 11.1],
          ],
          0.6,
        ),
        5,
        10,
        0.25,
      )
    }
  }

  // The four pivot pins point across the local XZ plane. Both links have
  // identical end-to-end vectors so the lower carrier stays parallel.
  function linkageFrame(parent: THREE.Group) {
    const frame = subassembly(parent, ...PIVOT)
    frame.rotation.z = LINK_SLOPE
    return subassembly(frame, 0, 14)
  }

  function pinPlane(frame: THREE.Group, y = 0) {
    const plane = subassembly(frame, 0, y)
    plane.rotation.x = -Math.PI / 2
    return plane
  }

  function linkArm(frame: THREE.Group, outer: boolean) {
    const z = outer ? 35 : 13
    const link = subassembly(frame, 8, 0, z)
    link.rotation.y = -Math.atan2(6, 54)
    const length = Math.hypot(54, 6)
    const plane = pinPlane(link)
    const body = profile(
      [
        [-6.6, 3.4],
        [-4.6, -5.5],
        [3, -6.2],
        [length, -5.6],
        [length + 5.9, -3.5],
        [length + 5.9, 3.5],
        [length, 5.6],
        [length - 14, 4.2],
        [12, 4.2],
        [0, 6.1],
      ],
      4.5,
    )
    for (const x of [0, length]) body.holes.push(disk(3.26, x))
    // Two small studs sit inside the links. The return spring hooks onto
    // these, leaving both pairs of pivots free to turn.
    const anchor = subassembly(plane, outer ? 3 : length - 3, outer ? 9.35 : -9.35)
    const ear = profile(
      [
        [-3.25, -4],
        [3.25, -4],
        [2.9, 1.45],
        [0, 3.8],
        [-2.9, 1.45],
      ],
      2,
    )
    if (!outer) anchor.rotation.z = Math.PI
    solid(anchor, titanium, ear, 0.95, 3.95, 0.28)
    collar(anchor, satin, 1.46, 4.25, 3.1)
    collar(anchor, titanium, 2.5, 6.05, 1.13)
    if (outer) solid(plane, graphite, body, 0, 15.1, 0.75)
    else {
      for (const x of [0, length]) {
        const boss = subassembly(plane, x)
        collar(boss, titanium, 6.48, 0, 15.1, 3.25, 0.6)
        collar(boss, satin, 3.24, 0, 15.05, 2.58)
      }
      const rail = profile(
        [
          [4, -7],
          [length - 4, -7],
          [length - 4, 7],
          [4, 7],
        ],
        1.35,
      )
      rail.holes.push(
        profile(
          [
            [10, -3.4],
            [length - 10, -3.4],
            [length - 15, 3.4],
            [15, 3.4],
          ],
          2.6,
        ),
      )
      solid(link, titanium, rail, 0, 9, 0.56)
    }
    if (outer) {
      const panel = profile(
        [
          [4, -5.25],
          [length - 7, -5.05],
          [length - 1.6, 4.4],
          [length - 16, 3.9],
          [14, 3.6],
        ],
        2.2,
      )
      solid(plane, satin, panel, 7.85, 1.25, 0.34)
      const face = profile(
        [
          [1, -5.6],
          [13, -8.4],
          [length - 8, -7.9],
          [length - 2, 4.9],
          [length - 15, 7.35],
          [10, 6.9],
        ],
        3,
      )
      solid(link, black, face, 5.63, 1.3, 0.34)
      const inset = profile(
        [
          [7, -3.7],
          [14, -6.5],
          [length - 10, -6.2],
          [length - 5, 3.4],
          [length - 17, 5.65],
          [13, 5.3],
        ],
        2.4,
      )
      solid(link, graphite, inset, 6.41, 0.68, 0.24)
      solid(
        link,
        satin,
        profile(
          [
            [12, 4.9],
            [20, 2.5],
            [length - 9, 2.6],
            [length - 17, 4.95],
          ],
          1,
        ),
        6.8,
        0.17,
        0.06,
      )
      for (let i = 0; i < 3; i++) {
        const x = 14 + i * 3.8
        solid(
          link,
          i === 0 ? red : titanium,
          profile(
            [
              [x, -4.7],
              [x + 2.1, -4.7],
              [x + 6, 1],
              [x + 3.9, 1],
            ],
            0.3,
          ),
          6.83,
          0.21,
          0.06,
        )
      }
    }
    if (outer) track(link, [3.48, 3, -7, 39], [4, 0, 0, 20], [4.36, 0, 0, 0])
    else track(link, [3.48, -8, 12, -39], [4, 0, 0, -20], [4.3, 0, 0, 0])
  }

  function returnSpring(frame: THREE.Group) {
    const assembly = subassembly(frame, 35, 4, 27)
    assembly.rotation.y = Math.atan2(46, 2)
    spring(assembly, satin, 3.12, 28, 14, 0.82)
    for (const side of [-1, 1]) {
      const hook = new THREE.CatmullRomCurve3([
        new THREE.Vector3(3.12, 0, side * 14),
        new THREE.Vector3(3, 0, side * 16),
        new THREE.Vector3(0, 0, side * 18),
        new THREE.Vector3(0, 0, side * 19.32),
        new THREE.Vector3(2.53, 0, side * 22.6),
        new THREE.Vector3(1.8, 0, side * 24.9),
        new THREE.Vector3(-1.4, 0, side * 25.12),
        new THREE.Vector3(-2.5, 0, side * 23.1),
        new THREE.Vector3(-2.1, 0, side * 21.7),
      ])
      assembly.add(new THREE.Mesh(new THREE.TubeGeometry(hook, 36, 0.8, 8), satin))
    }
  }

  function pivotFork(frame: THREE.Group, upper: boolean) {
    const x = upper ? 62 : 8,
      z = upper ? 19 : 13
    const plane = pinPlane(frame)
    const ear = upper
      ? profile(
          [
            [-6, 5],
            [-5, -26],
            [4, -28],
            [14, -21],
            [17, 3],
            [11, 7],
            [1, 7],
          ],
          4,
        )
      : profile(
          [
            [5, 5],
            [5, -27],
            [-2, -28],
            [-13, -21],
            [-14, 2],
            [-3, 7],
          ],
          4,
        )
    ear.holes.push(disk(3.17))
    ear.holes.push(disk(3.17, 0, -22))
    const bridge = subassembly(frame, x, 0, z)
    const section = profile(
      upper
        ? [
            [7, 5],
            [7, -23],
            [15, -21],
            [19, 3],
          ]
        : [
            [-7, 4],
            [-7, -25],
            [-15, -20],
            [-16, 2],
          ],
      3,
    )
    solid(pinPlane(bridge), graphite, section, 0, 19.8, 0.68)
    for (const side of [-1, 1]) {
      const cap = subassembly(plane, x, -z, side * 10.43)
      solid(cap, graphite, ear, 0, 5.55, 0.52)
    }
    for (const depth of [z, z + 22]) {
      const axis = subassembly(plane, x, -depth)
      collar(axis, black, 4.8, 13.55, 0.95, 2.9)
      collar(axis, titanium, 4.22, 13.98, 0.48, 2.9)
      const pin = bolt(axis, 0, 0, 15.7, 3.98, 26.1)
      const delay = (upper ? 0.04 : 0) + (depth === z ? 0 : 0.02)
      track(pin, [4.67 + delay, 0, 0, 31], [4.94 + delay, 0, 0, 0])
      collar(axis, satin, 3.6, -13.38, 0.75, 0)
      collar(axis, black, 2.2, -13.83, 0.35)
    }
  }

  function upperBody(frame: THREE.Group) {
    pivotFork(frame, true)
    const mount = subassembly(frame, 92, -8)
    const web = profile(
      [
        [-19, 16],
        [-6, 15],
        [8, 9],
        [11, -3],
        [4, -10],
        [-12, -10],
        [-23, 1],
      ],
      4,
    )
    web.holes.push(disk(5.43))
    solid(mount, titanium, web, 20, 12.5, 0.96)
    collar(mount, graphite, 12.65, 21, 21, 5.58, 1.15)
    collar(mount, black, 11.3, 10.4, 2.4, 5.5)
    collar(mount, satin, 11.2, 31.52, 1.87, 5.5)
    collar(mount, red, 10.4, 32.53, 1.48, 5.5)
    // Cable housing end, knurled barrel and exposed adjustment thread.
    const barrel = subassembly(frame, 71, 11.6, 37.6)
    barrel.rotation.y = Math.PI / 2
    collar(barrel, graphite, 6.3, 0, 12, 1.6, 0.85)
    collar(barrel, satin, 4, 9.5, 8, 1.5)
    spring(barrel, titanium, 3.93, 5.7, 6, 0.37, 9.17)
    collar(barrel, red, 5.6, 13.5, 2.1, 1.6)
    collar(barrel, black, 5.35, 20.2, 12, 2.65, 0.65)
    collar(barrel, satin, 4.5, 26.17, 1.2, 2.6)
    for (let i = 0; i < 16; i++) {
      const grip = subassembly(barrel, ...radial(5.12, (i * TURN) / 16))
      collar(grip, graphite, 0.62, 20.22, 9.2)
    }
    const screws = pinPlane(frame)
    for (const depth of [19.8, 28.2]) {
      const seat = subassembly(screws, 72.5, -depth)
      collar(seat, titanium, 3.57, 13.28, 3.5)
      bolt(seat, 0, 0, 16.87, 3.2, 5, black)
    }
  }

  function lowerBody(frame: THREE.Group) {
    pivotFork(frame, false)
    const hub = subassembly(frame, 0, -14)
    const section = profile(
      [
        [-16, -3],
        [-15, 14],
        [-8, 21],
        [0, 12],
        [11, 5],
        [11, -5],
        [6, -12],
        [-7, -13],
      ],
      6,
    )
    section.holes.push(disk(10.55))
    solid(hub, graphite, section, 24, 21, 1.18)
    collar(hub, black, 14, 12.5, 5.8, 10.1, 0.83)
    collar(hub, graphite, 14.8, 23.5, 20, 10.1, 1)
    collar(hub, titanium, 13.9, 34.72, 3.6, 5.5, 0.58)
    collar(hub, black, 12.28, 36.92, 2.5, 5.35)
    collar(hub, red, 10.48, 38.28, 1.49, 5.35)
    collar(hub, titanium, 9.26, 39.03, 1.23, 5.2)
    bolt(hub, 0, 0, 42.8, 7.55, 34.55, titanium)
    const clamp = subassembly(frame, -6, 5, 36)
    collar(clamp, black, 6.3, 0, 4.8)
    collar(clamp, silver, 5.9, 2.4, 1.2)
    bolt(clamp, 0, 0, 5.5, 4.64, 5.62, titanium)
  }

  function torsionSpring(parent: THREE.Group) {
    const axis = subassembly(parent, ...PIVOT)
    spring(axis, satin, 7.68, 18.2, 6.5, 1.14, 21.1)
    for (const side of [-1, 1]) {
      const leg = subassembly(axis, -side * 7.68, 0)
      collar(leg, satin, 1.14, 21.1 + side * 11, 4.4)
    }
  }

  const hanger = assembly('尾钩螺栓', '把后拨固定在车架的尾钩上。')
  const screw = bolt(linkageFrame(hanger), 92, -8, 37.86, 8.96, 33.8)
  collar(screw, black, 9.48, -4.69, 0.88, 5.43)
  spring(screw, satin, 5.46, 8.6, 9, 0.47, -33.1)
  const top = assembly('上支座', '支撑连杆，转动调线筒可以微调变速线的松紧。')
  upperBody(linkageFrame(top))

  const bars = assembly('连杆与回位弹簧', '两根连杆带着导轮横移，松开变速线后弹簧把连杆拉回。')
  const links = linkageFrame(bars)
  linkArm(links, false)
  linkArm(links, true)
  returnSpring(links)

  const bottom = assembly('下支座', '跟着连杆一起移动，托住导板旋转的轴。')
  lowerBody(linkageFrame(bottom))
  const springPart = assembly('导板扭簧', '推着导板转动，让下导轮收紧松弛的链条。')
  torsionSpring(springPart)

  const outer = assembly('外导板', '连接两只导轮，围绕上端的转轴摆动。')
  cagePlate(outer, true)
  const guide = assembly('上导轮', '将链条引向后轮上选中的那片齿轮。')
  pulley(guide, GUIDE, 12)
  const tension = assembly('下导轮', '跟着导板摆动，收起换挡时多出来的链条。')
  pulley(tension, TENSION, 14)
  const inner = assembly('内导板', '从内侧支撑两只导轮，和外导板一起限制链条的位置。')
  cagePlate(inner, false)

  // 先将两只导轮依次送至内导板，再合上外导板，最后让各自的轴螺钉穿入。
  track(inner, [0.75, 0, 0, -64], [1.34, 0, 0, -20], [1.91, 0, 0, 0])
  track(guide, [1.03, 0, 0, 0], [1.34, 0, 0, -20], [1.91, 0, 0, 0])
  track(tension, [0.67, 0, 0, 0], [1.22, 0, 0, 12], [1.84, 0, 0, 0])
  track(outer, [1.5, 0, 0, 64], [2, 0, 0, 32], [2.23, 0, 0, 0])

  // 扭簧和下支座沿导板的转轴靠拢。这段轨迹只展示位置关系，省略弹簧预紧。
  track(springPart, [2.31, -10, 35, 59], [2.98, 0, 0, 35], [3.31, 0, 0, 0])
  track(bottom, [2.31, -53, 30, 67], [2.96, 0, 0, 86], [3.41, 0, 0, 0])

  // 两条连杆夹住回位弹簧，上下支座对齐轴孔，四根销轴随后沿各自轴线落下。
  track(bars, [3.28, -16, 68, 10], [4, 18, 13.4, 0], [4.35, 18, 13.4, 0], [4.67, 0, 0, 0])
  track(top, [3.28, 62, 101, 19], [4, 36, 26.8, 0], [4.35, 36, 26.8, 0], [4.67, 0, 0, 0])
  track(
    hanger,
    [3.28, 62, 101, 126],
    [4, 36, 26.8, 107],
    [4.35, 36, 26.8, 107],
    [4.67, 0, 0, 107],
    [6, 0, 0, 57],
    [6.49, 0, 0, 0],
  )
  moves.push((stage) => {
    screw.rotation.z = TURN * (1 - THREE.MathUtils.smoothstep(stage, 6.29, 6.49))
  })

  return {
    root,
    parts,
    view: [0.56, 0.67, 1],
    pose(progress) {
      const p = THREE.MathUtils.clamp(1 - progress, 0, 1)
      for (const move of moves) move(p * 7)
    },
  }
}
