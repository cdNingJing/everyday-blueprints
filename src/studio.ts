import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Exhibit } from '../models/types'

export function createStudio(model: Pick<Exhibit, 'root' | 'view'>, canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.toneMapping = T.NeutralToneMapping
  const environment = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(renderer)
  const scene = new T.Scene()
  scene.environment = pmrem.fromScene(environment, 0.035).texture
  scene.environmentIntensity = 0.54
  environment.dispose()
  pmrem.dispose()
  const key = new T.DirectionalLight(0xfffbf5, 1.7)
  key.position.set(-4, 8, 6)
  const bounce = new T.DirectionalLight(0xe4eeff, 0.72)
  bounce.position.set(5, 2, -5)
  const mount = new T.Group()
  mount.add(model.root)
  scene.add(mount, key, bounce, new T.HemisphereLight(0xffffff, 0x999999, 0.65))
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10000)
  camera.position.set(...model.view).setLength(1800)
  camera.lookAt(0, 0, 0)
  // Measure in the image plane so long assemblies fit without wasting the corners.
  const samples = new WeakMap<T.BufferGeometry, T.Vector3[]>()
  function samplesOf(geometry: T.BufferGeometry) {
    let points = samples.get(geometry)
    if (!points) {
      const source = geometry.getAttribute('position')
      const step = Math.max(1, Math.floor(source.count / 700))
      points = []
      for (let i = 0; i < source.count; i += step)
        points.push(new T.Vector3().fromBufferAttribute(source, i))
      samples.set(geometry, points)
    }
    return points
  }
  // Measure all moving groups in a single pass. Sample a fixed set of vertices
  // rather than transforming every vertex of a detailed grill every frame.
  function measureParts(groups: T.Group[]) {
    mount.position.set(0, 0, 0)
    mount.quaternion.copy(camera.quaternion).invert()
    mount.updateMatrixWorld(true)
    const point = new T.Vector3()
    const bounds = groups.map((group) => {
      const box = new T.Box3()
      group.traverse((child) => {
        if (!(child instanceof T.Mesh || child instanceof T.Line) || !child.visible) return
        for (const vertex of samplesOf(child.geometry)) {
          box.expandByPoint(point.copy(vertex).applyMatrix4(child.matrixWorld))
        }
      })
      return box
    })
    mount.quaternion.identity()
    return bounds
  }
  function measure() {
    mount.position.set(0, 0, 0)
    mount.quaternion.copy(camera.quaternion).invert()
    mount.updateMatrixWorld(true)
    const bounds = new T.Box3()
    const sample = new T.Vector3()
    mount.traverseVisible((child) => {
      if (!(child instanceof T.Mesh || child instanceof T.Line)) return
      if (child.material?.opacity === 0) return
      const attribute = child.geometry.getAttribute('position')
      for (let i = 0; i < attribute.count; i++) {
        bounds.expandByPoint(
          sample.fromBufferAttribute(attribute, i).applyMatrix4(child.matrixWorld),
        )
      }
    })
    mount.quaternion.identity()
    const center = bounds.getCenter(new T.Vector3()).applyQuaternion(camera.quaternion)
    return { center, size: bounds.getSize(new T.Vector3()) }
  }
  function frame(center: T.Vector3, size: T.Vector3, padding: number) {
    mount.position.copy(center).negate()
    const aspect = canvas.width / canvas.height
    camera.top = (Math.max(size.y, size.x / aspect) * 0.5) / padding
    camera.bottom = -camera.top
    camera.left = -aspect * camera.top
    camera.right = -camera.left
    camera.updateProjectionMatrix()
  }
  function draw() {
    renderer.render(scene, camera)
  }
  return { renderer, camera, measure, measureParts, frame, draw }
}
