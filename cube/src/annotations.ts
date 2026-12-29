import * as T from 'three'
import { ease, topAngle, type createModel } from './model'

const NS = 'http://www.w3.org/2000/svg'
const TAU = 2 * Math.PI
export function createAnnotations(camera: T.Camera, model: ReturnType<typeof createModel>) {
  const surface = document.createElementNS(NS, 'svg')
  surface.classList.add('drawing')
  surface.setAttribute('aria-hidden', 'true')
  document.querySelector('#viewport')!.append(surface)
  const arc = document.createElementNS(NS, 'path')
  const marks = Array.from({ length: 5 }, () => {
    const group = document.createElementNS(NS, 'g'),
      text = document.createElementNS(NS, 'text')
    const path = document.createElementNS(NS, 'path'),
      dot = document.createElementNS(NS, 'circle')
    group.append(path, dot, text)
    surface.append(group)
    return { group, path, dot, text }
  })
  surface.append(arc)
  let width = 0,
    height = 0
  function project(part: T.Object3D, x: number, y: number, z: number) {
    const point = new T.Vector3(x, y, z).applyMatrix4(part.matrixWorld).project(camera)
    return [(1 + point.x) * width * 0.5, (1 - point.y) * height * 0.5]
  }
  let p = 0
  function label(
    i: number,
    part: T.Object3D,
    at: [number, number, number],
    name: string,
    alpha: number,
    side = 1,
    dy = 0,
  ) {
    const [x, y] = project(part, ...at)
    const { group, text, path, dot } = marks[i]
    const small = width < 660
    const pair = p > 37 && p < 50
    const tight = pair && width < height * 1.98
    const reach = Math.min(width * (small ? 0.305 : 0.29), height * 0.405)
    const x2 = width * 0.5 + side * (tight ? Math.min(width * 0.24, height * 0.3) : reach)
    const y2 = tight ? height / 2 - Math.min(width, height) * 0.325 : y + dy
    if (p > 66 && p < 80 && Math.abs(camera.position.y) / camera.position.length() > 0.9) return
    if (x < 5 || x > width - 5 || y < 5 || y > height - 5) return
    if (y2 < 12 || y2 > height - 12 || (!tight && side * (x2 - x) < 20)) return
    group.style.opacity = String(alpha)
    text.setAttribute('x', String(x2 + side * 7))
    text.setAttribute('y', String(y2))
    text.setAttribute('text-anchor', side > 0 ? 'start' : 'end')
    text.textContent = name
    path.setAttribute('d', 'M' + x + ' ' + y + ' L' + (x2 - side * 20) + ' ' + y2 + ' H' + x2)
    dot.setAttribute('cx', String(x))
    dot.setAttribute('cy', String(y))
    dot.setAttribute('r', small ? '3' : '4')
  }
  return function drawMeasurements(progress: number, w: number, h: number, inside: number) {
    p = progress
    width = w
    height = h
    marks.forEach((m) => (m.group.style.opacity = '0'))
    arc.style.opacity = '0'
    if (inside > 0.5 && p <= 22) {
      if (camera.position.y > 0) label(0, model.top.screw, [0, 0, 1.25], '螺钉', inside, 1, -19)
      const tracked = model.movable.find((m) => m.cell.x === 1 && m.cell.y === 1 && m.cell.z === 0)!
      const point = tracked.outward.clone().multiplyScalar(1.04)
      const direction = point.clone().applyQuaternion(tracked.group.parent!.quaternion)
      if (direction.dot(camera.position) > 2)
        label(1, tracked.group, [point.x, point.y, point.z], '上层卡脚', inside, 1, 16)
    }
    if (p > 0 && p < 22 && camera.position.y > 1 && inside < 0.5) {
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
    if (
      p > 24 &&
      p < 33 &&
      camera.position.x > 0 &&
      camera.position.z > 0 &&
      camera.position.y > 0
    ) {
      const alpha = ease(p, 24, 28) * (1 - ease(p, 30, 33))
      const corner = model.movable.find((o) => o.cell.equals(new T.Vector3(1, 1, -1)))!
      const edge = model.movable.find((o) => o.cell.equals(new T.Vector3(1, 0, 1)))!
      label(0, corner.group, [1, 1, -1.49], '角块', alpha, 1, -24)
      label(1, edge.group, [1, 0, 1.49], '棱块', alpha, 1, 26)
    }
    if (p > 38 && p < 49) {
      const alpha = ease(p, 38, 42) * (1 - ease(p, 46, 49))
      label(0, model.pair[0].group, [-0.48, -0.42, 0.5], '角块', alpha, -1, -23)
      label(1, model.pair[1].group, [0, -0.56, 0.61], '棱块', alpha, 1, 22)
    }
    if (
      p > 82 &&
      p < 96 &&
      camera.position.x > 0 &&
      camera.position.z > 0 &&
      Math.abs(camera.position.y) < 8
    ) {
      const alpha = ease(p, 82, 85) * (1 - ease(p, 92, 96))
      label(0, model.top.screw, [0.11, -0.08, 1.3], '螺钉头', alpha, 1, -18)
      label(1, model.top.halfCup, [0, -0.15, 0.9], '座底', alpha, 1, 20)
    }
    if (p > 67 && p < 76) {
      const alpha = ease(p, 67, 71) * (1 - ease(p, 73, 76))
      const { lid, screw, spring, cup } = model.top
      label(0, lid, [0, 0, 1.5], '中心盖', alpha)
      label(1, screw, [0, 0, 1.04], '螺钉', alpha)
      label(2, spring, [0, 0, 1.06], '弹簧', alpha)
      label(3, cup, [0.235, -0.27, 1.21], '中心座', alpha)
      label(4, model.root, [0.29, 0, 0], '轴架', alpha)
    }
  }
}
