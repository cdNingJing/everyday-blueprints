import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Exhibit } from '../models/types'
import { stageAtPosition, type Study } from './studies/types'
import { createStudio } from './studio'
import { createCallouts } from './callouts'
import { createSurfaceSampler } from './visible-parts'

const smooth = T.MathUtils.smoothstep
export const ordinal = (index: number) => String(index + 1).padStart(2, '0')

function makeFade(group: T.Group) {
  const versions = new Map<T.Material, T.Material>()
  function clone(normal: T.Material) {
    if (!versions.has(normal)) {
      const faded = normal.clone()
      faded.transparent = true
      faded.depthWrite = false
      versions.set(normal, faded)
    }
    return versions.get(normal)!
  }
  const meshes: Array<(dim: boolean) => void> = []
  group.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh || mesh instanceof T.Line)) return
    const original = mesh.material
    const ghost = Array.isArray(original) ? original.map(clone) : clone(original)
    meshes.push((dim) => {
      mesh.material = dim ? ghost : original
    })
  })
  let fading = false
  return (weight: number) => {
    group.visible = weight > 0.001
    const dim = weight < 0.999 && group.visible
    if (dim !== fading) for (const mesh of meshes) mesh(dim)
    fading = dim
    if (dim) for (const [normal, ghost] of versions) ghost.opacity = normal.opacity * weight
  }
}

export function createStudyScene(
  canvas: HTMLCanvasElement,
  model: Exhibit,
  study: Study,
  pause: () => void,
  choose: (i: number) => void,
) {
  const { stages } = study
  const { parts, root } = model
  const groups = parts.map((part) => part.object)
  const fade = groups.map(makeFade)
  const { renderer, camera, draw, frame, measureParts } = createStudio(model, canvas)
  renderer.setPixelRatio(Math.min(devicePixelRatio * 1.25, 2))
  const controls = new OrbitControls(camera, canvas)
  controls.minZoom = 0.55
  controls.maxZoom = 4
  controls.zoomToCursor = true
  controls.rotateSpeed = 0.68
  controls.zoomSpeed = 0.82
  const weights = groups.map(() => 1)
  const sample = createSurfaceSampler(
    renderer,
    groups.map((object, id) => ({ object, id, isVisible: () => weights[id] > 0.22 })),
    camera,
  )
  let inView: number[] = []
  let panoramic = false
  let isolated = false
  const labels = createCallouts(
    sample,
    (i) => [ordinal(i), parts[i].name],
    (stage, visible) => {
      const order = stages[stage].labels
      inView = Array.from(visible.keys())
      const primary = order.filter((id) => {
        const pt = visible.get(id)
        return pt && (pt.radius > 1 || pt.area > 280)
      })
      return panoramic || !primary.length
        ? [...primary, ...inView.filter((id) => !primary.includes(id))].slice(0, 5)
        : primary
    },
    choose,
  )
  const midpoint = new T.Vector3(),
    size = new T.Vector3()
  const directions = stages.map((stage) => new T.Vector3(...(stage.view ?? model.view)).normalize())
  let index = 0,
    active = -1,
    dragging = false,
    paused = false
  // Hold the user's orbit near the edited frame. Blend back into the next
  // chapter's composition before its parts can leave a zoomed-in view.
  let position = 0
  const manual = {
    enabled: false,
    position: 0,
    zoom: 1,
    span: 0,
    rotation: new T.Quaternion(),
    center: new T.Vector3(),
    target: new T.Vector3(),
  }
  function annotate() {
    labels(paused && !dragging && !isolated, index, active < 0 ? undefined : active)
  }
  function setPaused(value: boolean) {
    paused = value
    annotate()
  }
  function render() {
    draw()
    annotate()
  }
  function fit(
    p: number,
    wide: number,
    selection: number,
    isolate: boolean,
    pinned?: number,
    preserveFrame = false,
  ) {
    panoramic = wide > 0.5
    isolated = isolate
    active = selection
    const phase = (p / 100) * (stages.length - 1)
    const interval = Math.min(Math.floor(phase), stages.length - 2)
    const elapsed = phase - interval
    const k = study.poses
    model.pose(k ? T.MathUtils.lerp(k[interval], k[interval + 1], elapsed) : 1 - p / 100)
    index = pinned ?? stageAtPosition(stages, p)
    const i = pinned ?? interval
    const nextIndex = pinned ?? i + 1
    const a = stages[i],
      b = stages[nextIndex]
    const hold = a.hold ?? 0
    const f = Math.max(0, (elapsed - hold) / (1 - hold))
    const mix = smooth(f, 0.12, 0.86)
    position = p
    const follow = manual.enabled
      ? smooth((Math.abs(p - manual.position) * (stages.length - 1)) / 100, 0.09, 0.89)
      : 1
    if (follow === 1) manual.enabled = false
    if (!preserveFrame) {
      const start = new T.Spherical().setFromVector3(directions[i])
      const end = new T.Spherical().setFromVector3(directions[nextIndex])
      const angle = end.theta - start.theta
      start.theta += Math.atan2(Math.sin(angle), Math.cos(angle)) * mix
      start.phi = T.MathUtils.lerp(start.phi, end.phi, mix)
      // A consistent viewpoint for the entire build makes long travel easy to follow.
      const overview = new T.Spherical().setFromVector3(directions[0])
      const turn = overview.theta - start.theta
      start.theta += Math.atan2(Math.sin(turn), Math.cos(turn)) * wide
      start.phi = T.MathUtils.lerp(start.phi, overview.phi, wide)
      camera.position.setFromSpherical(start).setLength(1800)
      camera.lookAt(0, 0, 0)
      if (manual.enabled) {
        camera.quaternion.slerp(manual.rotation, 1 - follow)
        controls.target.copy(manual.target).multiplyScalar(1 - follow)
        camera.zoom = T.MathUtils.lerp(manual.zoom, 1, follow)
        camera.position.set(0, 0, 1800).applyQuaternion(camera.quaternion).add(controls.target)
      } else {
        camera.zoom = 1
        controls.target.set(0, 0, 0)
      }
    }
    const boxes = preserveFrame ? [] : measureParts(groups)
    const combine = (ids: number[]) => {
      const box = new T.Box3()
      boxes.forEach((item, j) => {
        if (!ids.length || ids.includes(j)) box.union(item)
      })
      return box
    }
    const boxA = combine(a.focus),
      boxB = combine(b.focus),
      full = combine([])
    const union = boxA.clone().union(boxB)
    const box = boxA.clone()
    for (const edge of ['min', 'max'] as const) {
      box[edge]
        .lerp(union[edge], smooth(f, 0.04, 0.37))
        .lerp(boxB[edge], smooth(f, 0.63, 0.96))
        .lerp(full[edge], wide)
    }
    if (isolate && active >= 0) box.copy(boxes[active])
    for (let j = 0; j < parts.length; j++) {
      const first = a.focus.length === 0 || a.focus.includes(j)
      const next = b.focus.length === 0 || b.focus.includes(j)
      let alpha =
        first && next ? 1 : first ? 1 - smooth(f, 0.54, 0.76) : next ? smooth(f, 0.24, 0.46) : 0
      alpha = T.MathUtils.lerp(alpha, 1, wide)
      if (active >= 0) alpha = j === active ? 1 : isolate ? 0 : alpha * 0.12
      weights[j] = alpha
      fade[j](alpha)
    }
    if (preserveFrame) {
      render()
      return
    }
    box.getCenter(midpoint).applyQuaternion(camera.quaternion)
    box.getSize(size)
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const horizontal = w / h > 1.16 && w >= 555
    const marginX = horizontal ? Math.min(w * 0.17, 136) : w * 0.052
    const marginY = horizontal ? h * 0.07 : Math.min(h * 0.17, 53)
    const padded = Math.max((size.y * h) / (h - marginY * 2), (size.x * h) / (w - marginX * 2))
    const settle = manual.enabled
      ? smooth((Math.abs(p - manual.position) * (stages.length - 1)) / 100, 0, 0.42)
      : 1
    midpoint.lerp(manual.center, 1 - settle)
    frame(midpoint, new T.Vector3(0, T.MathUtils.lerp(manual.span, padded, settle), 0), 1)
    render()
  }
  function reset() {
    manual.enabled = false
    controls.target.set(0, 0, 0)
    camera.zoom = 1
    camera.updateProjectionMatrix()
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (w && h) renderer.setSize(w, h, false)
  }
  const ray = new T.Raycaster()
  const lookup = new Map<T.Object3D, number>()
  groups.forEach((group, i) =>
    group.traverse((child) => {
      if (child instanceof T.Mesh) lookup.set(child, i)
    }),
  )
  let down: T.Vector2 | undefined
  const pointer = new T.Vector2()
  canvas.addEventListener('pointerdown', (e) => {
    down = e.isPrimary ? new T.Vector2(e.clientX, e.clientY) : undefined
  })
  canvas.addEventListener('pointercancel', () => {
    down = undefined
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!down || e.button !== 0 || down.distanceTo(pointer.set(e.clientX, e.clientY)) > 5) return
    const rect = canvas.getBoundingClientRect()
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    )
    ray.setFromCamera(pointer, camera)
    const hit = ray.intersectObject(root).find(({ object }) => {
      const id = lookup.get(object)
      return id !== undefined && object.visible && weights[id] > 0.22
    })
    choose(hit ? lookup.get(hit.object)! : -1)
  })
  controls.addEventListener('start', () => {
    dragging = true
    pause()
  })
  controls.addEventListener('change', () => {
    manual.enabled = true
    manual.position = position
    manual.zoom = camera.zoom
    manual.span = camera.top * 2
    manual.rotation.copy(camera.quaternion)
    manual.target.copy(controls.target)
    manual.center.copy(midpoint)
    render()
  })
  controls.addEventListener('end', () => {
    dragging = false
    annotate()
  })
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (inView.length) choose(inView[(inView.indexOf(active) + 1) % inView.length])
      return
    }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    pause()
    const orbit = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
    const delta = Math.PI / 24
    if (e.key === 'ArrowUp') orbit.phi -= delta
    if (e.key === 'ArrowDown') orbit.phi += delta
    if (e.key === 'ArrowRight') orbit.theta += delta
    if (e.key === 'ArrowLeft') orbit.theta -= delta
    camera.position.setFromSpherical(orbit.makeSafe()).add(controls.target)
    controls.update()
  })
  return { fit, resize, reset, setPaused }
}
