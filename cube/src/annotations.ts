import * as T from 'three'
import { ease, topAngle, type createModel } from './model'
import { createCallouts } from '../../src/callouts'
import { createSurfaceSampler, type SampleGroup } from '../../src/visible-parts'

// A code is a part type. Repeated cubies have separate surface IDs so their
// projected centres cannot fall in the empty space between two instances.
export const parts = [
  ['角块', '角块露出三面。里面的卡脚伸向球面，转动时从相邻方块下滑过。', 37, 47],
  ['棱块', '棱块露出两面。注意它和角块的卡脚怎样沿同一个弧面错开。', 37, 47],
  ['中心盖', '盖子下方的孔通向螺钉头。每面中央都有一组这样的零件。', 55, 62],
  ['中心座', '从剖面看，中心座沿螺钉往外移动时，把弹簧压向螺钉头。', 84, 92],
  ['螺钉', '螺杆从弹簧中间穿过，拧进轴架。这里沿轴线演示位置。', 71, 84],
  ['弹簧', '螺钉头的位置不动。中心座向外移动，弹簧压短，随后又把中心座推回。', 84, 92],
  ['轴架', '六个轴头朝向六个面。中心块可以绕轴转，轴架保持不动。', 90, 100],
  ['上层卡脚', '蓝色卡脚随顶层转动。对照橙色轴架，看看它滑过的轨迹。', 0, 19],
  ['下方卡脚', '灰色卡脚留在下方。为便于观察，已隐去前方的一部分。', 0, 19],
] as const

export function createAnnotations(
  renderer: T.WebGLRenderer,
  camera: T.Camera,
  model: ReturnType<typeof createModel>,
  replay: (type: number) => void,
) {
  const groups: SampleGroup<number>[] = []
  const types: number[] = []
  const lookup = new Map<T.Object3D, number>()
  function register(object: T.Object3D, type: number) {
    const id = groups.length
    const material = (
      object.getObjectByProperty('isMesh', true) as T.Mesh<T.BufferGeometry, T.Material>
    ).material
    types.push(type)
    groups.push({ object, id, isVisible: () => material.opacity > 0.17 })
    object.traverse((child) => {
      if (child instanceof T.Mesh && child.material.colorWrite) lookup.set(child, id)
    })
  }
  for (const piece of model.movable) register(piece.group, piece.corner ? 0 : 1)
  for (const c of model.centers) {
    register(c.lid, 2)
    register(c.cup, 3)
    register(c.screw, 4)
    register(c.spring, 5)
  }
  register(model.top.halfCup, 3)
  register(model.top.frontCup, 3)
  register(model.hub, 6)
  register(model.upperFeet, 7)
  register(model.fixedFeet, 8)
  const sample = createSurfaceSampler(renderer, groups, camera)
  let visible: number[] = []
  const labels = createCallouts(
    sample,
    (id) => [String(types[id] + 1).padStart(2, '0'), parts[types[id]][0]],
    (p, points) => {
      const best = new Map<number, number>()
      for (const [id, pt] of points) {
        const code = types[id],
          last = best.get(code)
        if (pt.area < 10 || (last !== undefined && points.get(last)!.area >= pt.area)) continue
        best.set(code, id)
      }
      const order = p < 35 ? [7, 8, 0, 1, 2, 6] : [0, 1, 2, 4, 5, 3, 6]
      visible = order.flatMap((type) => (best.has(type) ? [best.get(type)!] : []))
      return visible
    },
    (id) => replay(types[id]),
  )
  const canvas = renderer.domElement
  const ray = new T.Raycaster()
  const mouse = new T.Vector2()
  let start: T.Vector2 | undefined
  canvas.addEventListener('pointerdown', (e) => {
    start = e.isPrimary ? new T.Vector2(e.clientX, e.clientY) : undefined
  })
  canvas.addEventListener('pointercancel', () => {
    start = undefined
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!start || e.button !== 0 || start.distanceTo(mouse.set(e.clientX, e.clientY)) > 5) return
    const r = canvas.getBoundingClientRect()
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - (2 * (e.clientY - r.top)) / r.height)
    ray.setFromCamera(mouse, camera)
    for (const { object } of ray.intersectObject(model.root)) {
      const id = lookup.get(object)
      if (
        id !== undefined &&
        groups[id].object.visible &&
        groups[id].isVisible() &&
        object.visible
      ) {
        replay(types[id])
        break
      }
    }
  })
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && visible.length) {
      e.preventDefault()
      replay(types[visible[0]])
    }
  })
  const ns = 'http://www.w3.org/2000/svg'
  const surface = document.createElementNS(ns, 'svg')
  const arc = document.createElementNS(ns, 'path')
  surface.classList.add('drawing')
  surface.setAttribute('aria-hidden', 'true')
  surface.append(arc)
  document.querySelector('#viewport')!.append(surface)
  return (enabled: boolean, p: number, inside: number) => {
    labels(enabled, p)
    arc.style.opacity = '0'
    if (p <= 0 || p >= 22 || camera.position.y <= 1 || inside > 0.5) return
    const project = (part: T.Object3D, x: number, y: number, z: number) => {
      const pt = new T.Vector3(x, y, z).applyMatrix4(part.matrixWorld).project(camera)
      return [(1 + pt.x) * canvas.clientWidth * 0.5, (1 - pt.y) * canvas.clientHeight * 0.5]
    }
    const TAU = Math.PI * 2
    const points = []
    for (let i = 0; i <= 48; i++) {
      const a = TAU * (0.17 - (topAngle(p) * i) / 48 / 360)
      points.push(project(model.root, 0.88 * Math.sin(a), 1.54, 0.88 * Math.cos(a)))
    }
    const [x, y] = points[48]
    const dir = Math.atan2(y - points[46][1], x - points[46][0])
    let d = 'M' + points.join(' L')
    for (const s of [-1, 1])
      d +=
        ' M' +
        x +
        ' ' +
        y +
        'l' +
        -10 * Math.cos(dir + s * 0.55) +
        ' ' +
        -10 * Math.sin(dir + s * 0.55)
    arc.setAttribute('d', d)
    arc.style.opacity = String(ease(p, 1, 8) * (1 - ease(p, 20, 22)))
  }
}
