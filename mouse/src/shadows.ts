import * as T from 'three'
import type { createAssembly } from './assembly'

// Wide contact shadows on a virtual bench soften the gap between underside and background.
export function createBench(model: ReturnType<typeof createAssembly>) {
  const brush = document.createElement('canvas')
  brush.width = brush.height = 128
  const ctx = brush.getContext('2d')!
  const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 64)
  for (const [r, c] of [
    [0, 0.82],
    [0.43, 0.67],
    [0.61, 0.46],
    [0.77, 0.15],
    [1, 0],
  ]) {
    gradient.addColorStop(r, 'rgba(5,9,13,' + c + ')')
  }
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const map = new T.CanvasTexture(brush)
  const geometry = new T.PlaneGeometry(1, 1)
  geometry.rotateX(-Math.PI / 2)
  const shadows = model.all.map((item) => {
    const size = new T.Box3().setFromObject(item.object).getSize(new T.Vector3())
    const shadow = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    )
    shadow.scale.set(5 + size.x * 1.66, 1, 5 + size.z * 1.52)
    model.rig.children[0].add(shadow)
    return { shadow, item }
  })
  return () => {
    for (const { shadow, item } of shadows) {
      const { object, anchor } = item
      shadow.visible = object.visible
      if (!shadow.visible) continue
      shadow.position.copy(anchor).applyQuaternion(object.quaternion).add(object.position)
      const height = Math.max(0, shadow.position.y)
      shadow.position.x += 1 + height * 0.14
      shadow.position.z += 1.8 + height * 0.2
      shadow.position.y = -0.4
      shadow.material.opacity = item.materials[0].opacity * 0.88 * Math.exp(-height / 27)
    }
  }
}
