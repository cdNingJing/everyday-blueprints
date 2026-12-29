import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Exhibit } from './types'

export function createCooker(): Exhibit {
  const root = new T.Group()
  const parts: Exhibit['parts'] = []
  const placements: [T.Group, number, number, number][] = []
  function assembly(name: string, description: string, x: number, y: number, z: number) {
    const object = new T.Group()
    root.add(object)
    parts.push({ object, name, description })
    placements.push([object, x, y, z])
    return object
  }
  const material = (color: number, metalness = 0, roughness = 0.34) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const ivory = material(0xfff4dd),
    red = material(0xec4c22, 0, 0.28),
    amber = material(0xffb234)
  const edge = material(0x413d39),
    steel = material(0xe5e2df, 0.78, 0.28),
    dark = material(0x242428, 0.28, 0.5)
  const graphite = material(0x515258, 0.65, 0.39),
    alum = material(0xbabcbd, 0.66, 0.4)
  function add(parent: T.Group, geometry: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, mat)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  function turn(group: T.Group, mat: T.Material, points: [number, number][]) {
    add(
      group,
      new T.LatheGeometry(
        points.map(([r, y]) => new T.Vector2(r, y)),
        112,
      ),
      mat,
    )
  }
  function box(
    parent: T.Group,
    mat: T.Material,
    w: number,
    h: number,
    d: number,
    r: number,
    x: number,
    y: number,
    z: number,
  ) {
    return add(parent, new RoundedBoxGeometry(w, h, d, 4, r), mat, x, y, z)
  }
  function disk(parent: T.Group, mat: T.Material, r: number, h: number, y: number, x = 0, z = 0) {
    return add(parent, new T.CylinderGeometry(r, r, h, 80), mat, x, y, z)
  }
  function rim(group: T.Group, mat: T.Material, r: number, thickness: number, y: number) {
    add(group, new T.TorusGeometry(r, thickness, 12, 112), mat, 0, y).rotation.x = Math.PI / 2
  }
  const lid = assembly(
    '锅盖',
    '锅盖把大部分热气留在锅里。从上面找找让蒸汽出来的小孔。',
    -3.95,
    2.49,
    1.72,
  )
  turn(lid, red, [
    [0, 1.92],
    [1.29, 1.92],
    [1.355, 1.95],
    [1.37, 2.04],
    [1.36, 2.1],
    [1.32, 2.15],
    [1.22, 2.19],
    [1, 2.245],
    [0.66, 2.3],
    [0.33, 2.325],
    [0, 2.33],
  ])
  rim(lid, steel, 1.354, 0.023, 2)
  disk(lid, alum, 1.16, 0.042, 1.91)
  rim(lid, graphite, 1.1, 0.025, 1.89)
  for (const x of [-0.48, 0.48]) {
    box(lid, edge, 0.18, 0.27, 0.27, 0.045, x, 2.39, 0)
    box(lid, steel, 0.225, 0.05, 0.3, 0.02, x, 2.32, 0)
  }
  box(lid, edge, 1.14, 0.18, 0.28, 0.07, 0, 2.55, 0)
  box(lid, ivory, 1.1, 0.1, 0.274, 0.045, 0, 2.614, 0)
  disk(lid, steel, 0.113, 0.022, 2.28, 0.69, -0.27)
  disk(lid, dark, 0.069, 0.025, 2.284, 0.69, -0.27)
  const bowl = assembly(
    '内锅',
    '米和水装在这里。内锅底面紧贴发热盘，里面的刻度可以帮助量水。',
    -2.02,
    1.64,
    0.87,
  )
  turn(bowl, dark, [
    [0, 0.57],
    [0.87, 0.57],
    [0.97, 0.59],
    [1.05, 0.65],
    [1.1, 0.77],
    [1.14, 1.88],
    [1.245, 1.88],
    [1.25, 1.936],
    [1.09, 1.936],
    [1.039, 0.8],
    [0.99, 0.706],
    [0.9, 0.66],
    [0.8, 0.65],
    [0, 0.65],
  ])
  rim(bowl, steel, 1.222, 0.031, 1.916)
  rim(bowl, graphite, 1.094, 0.012, 1.93)
  disk(bowl, alum, 0.884, 0.024, 0.565)
  for (let i = 0; i < 9; i++) {
    const y = 0.89 + i * 0.098
    box(
      bowl,
      alum,
      i % 2 === 0 ? 0.16 : 0.085,
      0.014,
      0.02,
      0.004,
      0,
      y,
      -(1.033 + (y - 0.8) * 0.044),
    )
  }
  const plate = assembly(
    '发热盘',
    '盘里藏着电热元件，热量从这里传给内锅。盘中央留着一个圆孔。',
    -0.19,
    0.98,
    0.083,
  )
  turn(plate, alum, [
    [0.259, 0.418],
    [0.935, 0.418],
    [0.98, 0.48],
    [0.96, 0.552],
    [0.259, 0.552],
    [0.259, 0.418],
  ])
  for (let i = 0; i < 8; i++) rim(plate, i % 2 ? steel : graphite, 0.32 + 0.079 * i, 0.005, 0.552)
  rim(plate, graphite, 0.72, 0.07, 0.41)
  const sensor = assembly(
    '中央温控器',
    '弹簧让感温头顶住锅底。锅底温度升高到设定值时，温控器会让煮饭开关跳起。',
    1.33,
    -0.21,
    -0.57,
  )
  disk(sensor, steel, 0.223, 0.135, 0.484)
  disk(sensor, graphite, 0.13, 0.22, 0.311)
  rim(sensor, alum, 0.217, 0.012, 0.53)
  const spring = Array.from(
    { length: 121 },
    (_, i) =>
      new T.Vector3(
        0.166 * Math.cos((i * Math.PI) / 15),
        0.21 + i * 0.00175,
        0.166 * Math.sin((i * Math.PI) / 15),
      ),
  )
  add(sensor, new T.TubeGeometry(new T.CatmullRomCurve3(spring), 120, 0.015, 8, false), steel)
  const casing = assembly(
    '锅身与开关',
    '锅身支撑内锅和发热盘。前面的按杆通过内部连杆控制煮饭开关。',
    3.73,
    -1.1,
    -1.6,
  )
  turn(casing, ivory, [
    [0, 0.13],
    [1.11, 0.13],
    [1.24, 0.18],
    [1.3, 0.24],
    [1.334, 0.33],
    [1.361, 1.76],
    [1.36, 1.81],
    [1.335, 1.85],
    [1.205, 1.85],
    [1.163, 1.82],
    [1.156, 0.29],
    [0, 0.29],
  ])
  turn(casing, graphite, [
    [1.18, 1.838],
    [1.149, 1.819],
    [1.127, 0.34],
    [1.079, 0.28],
    [0, 0.28],
  ])
  rim(casing, edge, 1.327, 0.025, 1.868)
  rim(casing, steel, 1.35, 0.018, 1.779)
  disk(casing, edge, 1.145, 0.12, 0.11)
  for (const s of [-1, 1]) {
    box(casing, edge, 0.56, 0.17, 0.65, 0.075, s * 1.484, 1.52, 0)
    box(casing, red, 0.56, 0.115, 0.67, 0.056, s * 1.485, 1.604, 0)
    for (const z of [-0.6, 0.6]) disk(casing, dark, 0.117, 0.09, 0.055, s * 0.71, z)
  }
  box(casing, red, 0.892, 0.98, 0.245, 0.12, 0, 1, 1.346)
  box(casing, ivory, 0.795, 0.868, 0.088, 0.043, 0, 1, 1.452)
  box(casing, edge, 0.544, 0.23, 0.03, 0.015, 0, 1.19, 1.495)
  for (const s of [-1, 1]) {
    disk(casing, s === -1 ? red : amber, 0.055, 0.022, 1.19, s * 0.131, 1.515).rotation.x =
      Math.PI / 2
  }
  box(casing, edge, 0.37, 0.305, 0.018, 0.009, 0, 0.827, 1.5)
  box(casing, red, 0.47, 0.125, 0.247, 0.049, 0, 0.91, 1.6).rotation.x = -0.1
  for (const x of [-0.11, 0, 0.11]) box(casing, ivory, 0.017, 0.056, 0.008, 0.003, x, 0.923, 1.724)
  return {
    root,
    view: [4.1, 3.6, 8],
    parts,
    pose(progress) {
      for (const [group, x, y, z] of placements)
        group.position.set(x * progress, y * progress, z * progress)
    },
  }
}
