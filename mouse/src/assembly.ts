import * as T from 'three'
import { createBody } from './body'
import { createCircuit } from './circuit'
import { createScrew, createWheel } from './wheel'
import { createPowerKit } from './power'

type Triple = [number, number, number]
const vector = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export function ease(p: number, start: number, end: number) {
  const u = T.MathUtils.clamp((p - start) / (end - start), 0, 1)
  return u * u * (3 - 2 * u)
}
// Persistent catalogue codes are independent of both stage and assembly order.
export const PARTS = {
  base: ['01', '底盘'],
  frontPad: ['02', '前脚贴'],
  rearPad: ['03', '后脚贴'],
  board: ['04', '电路板'],
  sensor: ['05', '光学传感器'],
  radio: ['06', '蓝牙芯片'],
  left: ['07', '左键微动'],
  middle: ['08', '中键微动'],
  right: ['09', '右键微动'],
  encoder: ['10', '滚轮编码器'],
  power: ['11', '电源开关'],
  lens: ['12', '光学透镜'],
  axle: ['13', '轮轴'],
  hub: ['14', '轮毂'],
  tire: ['15', '橡胶轮套'],
  negative: ['16', '负极弹簧'],
  positive: ['17', '正极触片'],
  cell: ['18', 'AA 电池'],
  screwL: ['19', '左固定螺钉'],
  screwR: ['20', '右固定螺钉'],
  bridge: ['21', '按键支架'],
  keyL: ['22', '左键板'],
  keyR: ['23', '右键板'],
  back: ['24', '掌托盖'],
} as const
export type PartId = keyof typeof PARTS
type Item = {
  id: PartId
  name: string
  object: T.Group
  materials: T.Material[]
  anchor: T.Vector3
  seatedAt: number
}
export const stages = [
  ['散件', '散件全览', '拖动进度条从头组装，或点选任意零件，单独看它如何装入鼠标。'],
  ['主板', '主板装配', '找找主板上的三个小开关。左、右两个管鼠标按键，中间那个留给滚轮。'],
  ['滚轮', '滚轮组件', '橡胶套包住轮毂，轮轴从中间穿过。六角形的轴头刚好插进编码器。'],
  ['上板', '滚轮上板', '轮轴一端的编码器能读出转了几格、往哪边转。往下按，另一端就压到中键开关。'],
  ['底盘', '底盘装配', '翻到底面看看，两片脚贴让鼠标滑得更顺。中间的小窗口留给光学透镜。'],
  ['固定', '固定主板', '主板落到定位柱上，传感器正好对准下方的透镜。两颗螺钉把主板固定住。'],
  ['供电', '按键与供电', '左右键板分别对准下面的小开关。装入电池时，负极靠弹簧，正极贴金属片。'],
  ['整机', '整机合拢', '滚轮为什么既能滚，又能按？点下方的「上板」，看看轮轴的两端。'],
]
export function stageAt(p: number) {
  return [2, 17, 32, 44, 59, 73, 88].filter((t) => p > t).length
}
export function taskAt(p: number) {
  const phrases = [
    '按功能分组',
    '对齐芯片与光孔',
    '装入电源开关',
    '定位三只微动',
    '检查板面',
    '移至滚轮区',
    '套合轮毂与轮套',
    '穿入轮轴',
    '插接编码器',
    '移至主板',
    '引脚对孔',
    '对齐中键',
    '转到底盘',
    '粘贴前后脚贴',
    '定位光学透镜',
    '装入电极',
    '移动机芯',
    '主板落座',
    '旋入固定螺钉',
    '安装支架',
    '扣入键板',
    '装入电池',
    '对准掌托盖',
    '检查整机',
  ]
  return phrases[
    [
      2, 8, 10, 15, 17, 21, 25, 28, 32, 37, 41, 44, 47, 50, 53, 59, 64, 67, 73, 77, 81, 88, 96,
    ].filter((n) => p > n).length
  ]
}

export function createAssembly() {
  const rig = new T.Group(),
    table = new T.Group()
  rig.add(table)
  const objects = {
    ...createBody(),
    ...createCircuit(),
    ...createWheel(),
    ...createPowerKit(),
    screwL: createScrew(),
    screwR: createScrew(),
  }
  const all = (Object.keys(objects) as PartId[]).map((id) => {
    const object = objects[id]
    table.add(object)
    const materials = new Map<T.Material, T.Material>()
    object.traverse((child) => {
      if (!(child instanceof T.Mesh)) return
      const source = child.material as T.Material
      if (!materials.has(source)) materials.set(source, source.clone())
      child.material = materials.get(source)!
      child.castShadow = child.receiveShadow = true
      child.userData.part = id
    })
    const anchor = new T.Box3().setFromObject(object).getCenter(vector())
    return {
      id,
      object,
      materials: [...materials.values()],
      name: PARTS[id][1],
      anchor,
      seatedAt: 100,
    }
  })
  const items = Object.fromEntries(all.map((it) => [it.id, it])) as Record<PartId, Item>
  const rotor = items.encoder.object.getObjectByName('encoder-rotor')!
  const stations = [vector(), vector(), vector(), vector()]
  const center = vector()
  let span = 100
  const keyframes: [number, T.Vector3, number, number, number, number][] = []
  function pose(p: number, aspect: number, compact: boolean, wide: number) {
    const [base, board, roller, covers] = stations
    base.set(compact ? -46 : -129, 0, compact ? -79 : 0)
    board.set(compact ? 46 : -43, 0, compact ? -88 : -9)
    roller.set(compact ? -46 : 43, 0, compact ? 46 : -33)
    covers.set(compact ? 46 : 129, 0, compact ? 79 : 0)
    // The second layout brings the remaining stock beside the chassis.
    const regroup = ease(p, 43, 47.5)
    const desk = vector(-37, 0, 0)
    const atBase = (x: number, y: number, z: number) => base.clone().add(vector(x, y, z))
    base.lerp(desk, regroup)
    board.lerp(desk.clone().add(vector(72, 0, -18)), regroup)
    covers.lerp(desk.clone().add(vector(150 - 76 * ease(p, 61, 70), 0, 0)), regroup)
    const stock = (x: number, y: number, z: number, dx: number, dz: number) =>
      roller
        .clone()
        .add(vector(x, y, z))
        .lerp(atBase(dx, y, dz), regroup)
    const initial = 1 - ease(p, 1, 5)
    const subBoard = board.clone().lerp(base, ease(p, 59, 64.5))
    subBoard.y = 25 * (ease(p, 58, 60.5) - ease(p, 64, 67))
    const wheelDest = subBoard.clone().add(vector(0, 15.4, -31))
    const wheel = roller.clone().lerp(wheelDest, ease(p, 32, 39))
    wheel.y = 15.4 + 15 * (ease(p, 31, 34) - ease(p, 39, 42.8)) + subBoard.y
    const showBoard = 1 - ease(p, 17.5, 20.5) + ease(p, 31, 34)
    const showWheel = ease(p, 16.5, 19.5)
    const showBase = ease(p, 45.75, 46.75)
    function place(
      id: PartId,
      origin: T.Vector3,
      offset: Triple,
      finish: number,
      visibility: number,
    ) {
      const item = items[id],
        o = item.object
      item.seatedAt = finish
      o.rotation.set(0, 0, 0)
      o.position.copy(origin).add(vector(...offset))
      const level = Math.max(initial, visibility, wide)
      o.visible = level > 0.002
      if (o.visible) {
        for (const m of item.materials) {
          const saved = m.userData
          if (saved.original === undefined) {
            saved.original = m.opacity
            saved.blended = m.transparent
          }
          const transparent = level < 0.999 || saved.blended
          if (transparent !== m.transparent) {
            m.transparent = transparent
            m.needsUpdate = true
          }
          m.opacity = saved.original * level
        }
      }
      return o
    }
    function arc(
      id: PartId,
      from: T.Vector3,
      to: T.Vector3,
      start: number,
      end: number,
      height: number,
      visibility: number,
    ) {
      const t = ease(p, start, end)
      const position = from.clone().lerp(to, ease(t, 0.09, 0.79))
      position.y = from.y + (to.y - from.y) * t + height * (ease(t, 0, 0.26) - ease(t, 0.72, 1))
      return place(id, position, [0, 0, 0], end, visibility)
    }
    place('board', subBoard, [0, 5.4, -19], 66.8, showBoard)
    const mount = (
      id: PartId,
      x: number,
      z: number,
      tx: number,
      tz: number,
      a: number,
      b: number,
    ) => {
      const underside = id === 'power'
      const o = arc(
        id,
        board.clone().add(vector(x, 5, z)),
        subBoard.clone().add(vector(tx, underside ? 4.7 : 6.1, tz)),
        a,
        b,
        underside ? -11 : 15,
        showBoard,
      )
      if (underside) o.rotation.x = Math.PI * (1 - ease(p, a, a + 1.9))
    }
    mount('radio', -20, 25, -12, -14, 3.5, 8)
    mount('sensor', 0, 25, 0, -10, 4.7, 9)
    mount('power', 20, 25, 11, -2, 6.8, 10.7)
    mount('left', -20, 49, -16, -31, 9, 13.2)
    mount('middle', 0, 49, 9.5, -31, 10, 14.1)
    mount('right', 20, 49, 16, -31, 11, 15.1)
    const tyrePos = 16 * (1 - ease(p, 20, 25))
    const parts: [PartId, number, number][] = [
      ['tire', -tyrePos, 25],
      ['hub', 1.5 * (1 - ease(p, 20, 25)), 25],
      ['axle', 26 * (1 - ease(p, 24, 28)), 28],
    ]
    for (const [id, x, t] of parts) {
      const o = place(id, wheel, [x, 0, 0], t, showWheel)
      o.rotation.x =
        -Math.PI * 1.8 * ease(p, 28, 31) +
        Math.PI * 0.84 * ease(p, 41, 44) +
        Math.PI * 0.44 * ease(p, 96, 99)
    }
    place('encoder', wheel, [-6.5 - 27 * (1 - ease(p, 27, 31)), -9.3, 0], 42.8, showWheel)
    rotor.rotation.x = items.axle.object.rotation.x
    place('base', base, [0, 0, 0], 57.1, showBase)
    for (const sign of [-1, 1]) {
      const front = sign < 0
      const pad = front ? 'frontPad' : 'rearPad'
      const z = front ? -43 : 43
      const u = ease(p, 46.8, 50.4)
      place(
        pad,
        base,
        [0, 0.17 - 6 * Math.sin(Math.PI * u), z + sign * 20 * (1 - ease(u, 0, 0.71))],
        50.4,
        showBase,
      )
    }
    arc('lens', stock(0, 7, 86, 72, 22), atBase(0, 4.7, -10), 48, 53, 23, showBase)
    for (const side of [-1, 1]) {
      const plus = side > 0
      arc(
        plus ? 'positive' : 'negative',
        stock(28 * side, 10, 86, 72 + side * 24, 33),
        atBase(plus ? 26 : -27.3, 11.5, 21),
        plus ? 51 : 49.5,
        plus ? 57 : 55,
        28,
        showBase,
      )
      const parked = stock(side * 11, 7, 34, 72 + side * 13, 0)
      parked.lerp(atBase(side * 12 + 54, 14, -7), ease(p, 60, 65))
      const screw = arc(
        plus ? 'screwR' : 'screwL',
        parked,
        atBase(side * 19, 6.1, -5),
        plus ? 66.5 : 64.6,
        plus ? 71.4 : 70,
        40,
        ease(p, 61, 65),
      )
      screw.rotation.y = -Math.PI * 8 * ease(p, plus ? 69.7 : 68.3, plus ? 71.4 : 70)
    }
    const lidVis = ease(p, 71.8, 72.75)
    arc('bridge', covers.clone(), base, 72.5, 76.5, 27, lidVis)
    for (const side of [-1, 1]) {
      const key = arc(
        side < 0 ? 'keyL' : 'keyR',
        covers.clone().add(vector(side * 3.6, 0, -9)),
        base,
        side < 0 ? 74 : 75,
        side < 0 ? 79.5 : 81,
        33,
        lidVis,
      )
      key.rotation.x = -0.0025 * (ease(p, 97, 98) - ease(p, 98, 99))
    }
    const battery = arc(
      'cell',
      stock(0, 8, 51, 72, 57).lerp(atBase(0, 8, 75), ease(p, 58, 65)),
      base.clone().add(vector(0, 11.5, 21)),
      79,
      87,
      24,
      ease(p, 79, 80.5),
    )
    const tilt = ease(p, 82, 85) - ease(p, 85, 87)
    battery.rotation.z = tilt * 0.28
    battery.position.y += 6 * tilt
    arc('back', covers.clone().add(vector(0, 0, 11)), base, 87.8, 96, 27, ease(p, 87.4, 88.7))
    const view = (
      t: number,
      where: T.Vector3,
      x: number,
      y: number,
      z: number,
      tilt: number,
      yaw: number,
      height: number,
      width: number,
    ) => {
      keyframes.push([t, where.clone().add(vector(x, y, z)), tilt, yaw, height, width])
    }
    keyframes.length = 0
    const origin = vector()
    const wholeWidth = compact ? 183 : 353,
      wholeHeight = compact ? 322 : 182
    view(0, origin, 0, 9, 0, 1.27, 0, wholeHeight, wholeWidth)
    view(6, board, 0, 9, 1, 1.13, -0.14, 119, 96)
    view(11, board, 0, 9, 0, 1.01, -0.26, 110, 95)
    view(15, board, 0, 10, -19, 0.91, -0.47, 78, 81)
    view(17, board, 0, 10, -19, 0.83, -0.57, 78, 81)
    const junction = board
      .clone()
      .add(vector(0, 0, -20))
      .lerp(roller, 0.5)
    view(19, junction, 0, 15, 0, 0.76, -0.26, compact ? 206 : 99, compact ? 193 : 179)
    view(21.6, roller, 0, 15, 0, 0.44, -0.93, 72, 86)
    view(26, roller, 0, 15, 0, 0.4, -0.82, 53, 78)
    view(30, roller, 0, 15, 0, 0.54, 0.84, 46, 50)
    view(32, roller, 0, 17, 0, 0.63, 1, 57, 71)
    view(34.6, junction, 0, 16, 0, 0.84, 0.15, compact ? 189 : 98, compact ? 140 : 148)
    view(37, board, 0, 15, -18, 0.85, -0.33, 100, 113)
    view(40, board, 0, 15, -23, 0.65, -0.68, 82, 83)
    view(43, board, 0, 12, -21, 0.68, -0.22, 70, 78)
    view(45.9, base, 35, 7, 0, 1.11, -0.14, 169, 181)
    view(51, base, 35, 8, 0, 1.15, -0.16, 148, 173)
    view(57, base, 30, 8, -6, 1.06, -0.17, 139, 165)
    view(61, base, 23, 17, -7, 0.79, -0.43, 147, 163)
    view(65, base, 11, 13, -7, 0.66, -0.53, 135, 149)
    view(68, base, 6, 14, -14, 0.91, -0.51, 115, 145)
    view(71.3, base, 0, 13, -10, 0.88, -0.66, 117, 138)
    view(72.7, base, 35, 14, -5, 0.99, -0.22, 153, 190)
    view(76, base, 29, 19, -8, 0.89, -0.24, 162, 188)
    view(79, base, 0, 16, -2, 0.68, -0.62, 149, 140)
    view(81, base, 0, 15, 12, 0.79, -0.51, 154, 136)
    view(85.7, base, 0, 15, 5, 0.98, -0.36, 131, 126)
    view(88, base, 33, 18, 10, 0.98, -0.2, 159, 193)
    view(91, base, 24, 24, 0, 0.87, -0.58, 162, 186)
    view(95, base, 0, 20, 2, 0.66, -1.31, 121, 151)
    view(100, base, 0, 18, 0, 0.63, -2.29, 106, 140)
    const index = Math.max(
      1,
      keyframes.findIndex((row) => p <= row[0]),
    )
    const a = keyframes[index - 1],
      b = keyframes[index],
      k = ease(p, a[0], b[0])
    const overviewTarget = vector(0, 8, 0).lerp(
      atBase(74 - 37 * ease(p, 61, 70) - 37 * ease(p, 88, 95), 10, 0),
      regroup,
    )
    center.copy(a[1]).lerp(b[1], k).lerp(overviewTarget, wide)
    const blend = (i: 2 | 3 | 4 | 5) => T.MathUtils.lerp(a[i], b[i], k)
    const angle = T.MathUtils.lerp(blend(2), 1.34, wide),
      yaw = T.MathUtils.lerp(blend(3), 0, wide)
    table.position.copy(center).negate()
    rig.rotation.set(angle, yaw, 0, 'XYZ')
    const wideWidth = T.MathUtils.lerp(
      wholeWidth,
      244 - 76 * ease(p, 61, 70) - 65 * ease(p, 88, 95),
      regroup,
    )
    const wideHeight = T.MathUtils.lerp(wholeHeight, 189 - 34 * ease(p, 81, 88), regroup)
    span = T.MathUtils.lerp(
      Math.max(blend(4), blend(5) / aspect),
      Math.max(wideHeight, wideWidth / aspect),
      wide,
    )
    return span
  }
  return { pose, rig, all, items, stations }
}
