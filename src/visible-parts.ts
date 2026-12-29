import * as T from 'three'
export type SurfacePoint<Id> = { id: Id; x: number; y: number; area: number; radius: number }
export interface SampleGroup<Id> {
  id: Id
  object: T.Object3D
  isVisible: () => boolean
}
// A second low resolution pass with one colour per part finds points on the
// visible surface, including annular shapes with empty or occluded centres.
export function createSurfaceSampler<Id>(
  renderer: T.WebGLRenderer,
  groups: SampleGroup<Id>[],
  camera: T.Camera,
) {
  const scene = new T.Scene()
  const target = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const parts = groups.map((item, index) => {
    const material = new T.MeshBasicMaterial({
      color: new T.Color((index + 1) / 255, 0, 0),
      side: T.DoubleSide,
      toneMapped: false,
    })
    const meshes: { mesh: T.Mesh; source: T.Mesh }[] = []
    item.object.traverse((source) => {
      if (
        !(source instanceof T.Mesh) ||
        (!source.material.colorWrite && !Array.isArray(source.material))
      )
        return
      const mesh = new T.Mesh(source.geometry, material)
      mesh.morphTargetInfluences = source.morphTargetInfluences
      mesh.matrixAutoUpdate = false
      mesh.matrix = source.matrixWorld
      scene.add(mesh)
      meshes.push({ mesh, source })
    })
    return { item, meshes }
  })
  let rgba = new Uint8Array(0)
  let depth = new Uint16Array(0)

  return function sampleVisibleParts(width: number, height: number) {
    const scale = Math.min(1, 600 / Math.max(width, height))
    const w = Math.max(1, Math.round(width * scale)),
      h = Math.max(1, Math.round(height * scale))
    const size = w * h
    if (size !== depth.length) {
      rgba = new Uint8Array(size * 4)
      depth = new Uint16Array(size)
    }
    target.setSize(w, h)
    for (const { item, meshes } of parts) {
      const visible = item.object.visible && item.isVisible()
      for (const { mesh, source } of meshes) mesh.visible = visible && source.visible
    }
    const original = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.readRenderTargetPixels(target, 0, 0, w, h, rgba)
    } finally {
      renderer.setRenderTarget(original)
    }

    // Two passes measure distance to the silhouette or an occluding part.
    // Break ties by proximity to that part's visible centre of mass.
    const stats = parts.map(({ item }) => ({
      id: item.id,
      x: 0,
      y: 0,
      area: 0,
      radius: 0,
      score: -Infinity,
      cx: 0,
      cy: 0,
    }))
    let left = w,
      right = 0,
      top = h,
      bottom = 0
    const indexAt = (i: number) => rgba[4 * i]
    for (let i = 0; i < size; i++) {
      const code = indexAt(i)
      if (!code) continue
      const s = stats[code - 1]
      const x = i % w,
        y = h - 1 - Math.floor(i / w)
      s.area++
      s.cx += x
      s.cy += y
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
      depth[i] =
        1 +
        Math.min(
          x > 0 && indexAt(i - 1) === code ? depth[i - 1] : 0,
          i >= w && indexAt(i - w) === code ? depth[i - w] : 0,
        )
    }
    for (let i = size - 1; i >= 0; i--) {
      const code = indexAt(i)
      if (!code) continue
      const x = i % w,
        y = h - 1 - Math.floor(i / w)
      depth[i] = Math.min(
        depth[i],
        1 +
          Math.min(
            x < w - 1 && indexAt(i + 1) === code ? depth[i + 1] : 0,
            i + w < size && indexAt(i + w) === code ? depth[i + w] : 0,
          ),
      )
      const s = stats[code - 1]
      const score = depth[i] - 0.14 * Math.hypot(x - s.cx / s.area, y - s.cy / s.area)
      if (score > s.score) {
        s.score = score
        s.radius = depth[i]
        s.x = ((x + 0.5) * width) / w
        s.y = ((y + 0.5) * height) / h
      }
    }
    return {
      points: stats.filter((s) => s.area > 1),
      bounds: {
        left: (left * width) / w,
        right: ((right + 1) * width) / w,
        top: (top * height) / h,
        bottom: ((bottom + 1) * height) / h,
      },
    }
  }
}
