import { createCallouts } from './callouts'
import { createSurfaceSampler } from './visible-parts'
import { createBench } from './shadows'
import { createLabels } from './labels'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createAssembly, type PartId } from './assembly'

export function createStudio(
  canvas: HTMLCanvasElement,
  onPick: () => void,
  onReplay: (id: PartId, name: string) => void,
) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) {
    const hint = document.createElement('p')
    hint.className = 'alert alert-light text-center mx-auto my-5'
    hint.setAttribute('role', 'alert')
    hint.textContent =
      '当前浏览器无法启动 WebGL 2。请开启图形加速后重新打开，或使用支持 WebGL 2 的浏览器。'
    document.querySelector('main')!.replaceChildren(hint)
    document.querySelector('footer')!.hidden = true
    document.querySelector('.tools')!.classList.add('d-none')
    return {
      resetView() {},
      showPartLabels() {},
      updatePose(_p: number, _l: number, _under?: boolean) {
        return 0
      },
    }
  }
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio * 1.25, 2))
  renderer.toneMapping = T.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 1400)
  camera.position.set(0, 0, 600)
  camera.lookAt(0, 0, 0)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = true
  controls.zoomToCursor = true
  canvas.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(e.key)) return
    e.preventDefault()
    if (e.key === 'Home') return controls.reset()
    const v = camera.position.clone().sub(controls.target)
    const spherical = new T.Spherical().setFromVector3(v)
    const turn = Math.PI / 24
    if (e.key === 'ArrowLeft') spherical.theta -= turn
    if (e.key === 'ArrowRight') spherical.theta += turn
    if (e.key === 'ArrowUp') spherical.phi -= turn
    if (e.key === 'ArrowDown') spherical.phi += turn
    camera.position.setFromSpherical(spherical.makeSafe()).add(controls.target)
    controls.update()
  })
  controls.enableDamping = false
  controls.minZoom = 0.65
  controls.maxZoom = 3.5
  controls.zoomSpeed = 0.75
  controls.rotateSpeed = 0.7
  const env = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(env, 0.025).texture
  scene.environmentIntensity = 0.53
  pmrem.dispose()
  env.dispose()
  function addLight(hex: number, intensity: number, x: number, y: number, z: number) {
    const lamp = new T.DirectionalLight(hex, intensity)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  const key = new T.DirectionalLight(0xfffbf4, 0.92)
  key.position.set(-116, 175, 260)
  key.castShadow = true
  Object.assign(key.shadow.camera, {
    left: -180,
    right: 180,
    top: 180,
    bottom: -180,
    near: 1,
    far: 720,
  })
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.normalBias = 0.091
  key.shadow.bias = -0.0002
  scene.add(key)
  const box = new T.PointLight(0xfffafa, 9900)
  box.position.set(-100, 75, 146)
  scene.add(box)
  addLight(0xe1eaff, 0.79, 5, 1, -2)
  addLight(0xffffff, 0.66, -3, 1, -4)
  const model = createAssembly()
  scene.add(model.rig)
  const updateBench = createBench(model)
  const updateCallouts = createCallouts(createSurfaceSampler(renderer, model, camera))
  let paused = false,
    selected = false,
    featured: PartId | undefined
  function refreshLabels(hasSelection: boolean) {
    selected = hasSelection
    updateCallouts(paused && !selected, pose, featured)
  }
  const labels = createLabels(model, camera, canvas, refreshLabels, onPick, onReplay)
  let pose = 0,
    wide = 0,
    underside = false
  function render() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height) return 0
    const aspect = width / height
    const span = model.pose(
      pose,
      aspect,
      aspect < 1.09 || (width <= 540 && innerHeight > innerWidth),
      wide,
    )
    if (underside) model.rig.rotation.x = -1.12
    camera.top = span * 0.5
    camera.bottom = -span * 0.5
    camera.left = -span * 0.5 * aspect
    camera.right = span * 0.5 * aspect
    camera.updateProjectionMatrix()
    updateBench()
    renderer.render(scene, camera)
    labels.draw(pose)
    return model.all.filter((o) => o.seatedAt <= pose).length
  }
  function updatePose(p: number, lens = 0, under = false) {
    underside = under
    pose = p
    wide = lens
    return render()
  }
  controls.addEventListener('change', render)
  const observer = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!(w && h)) return
    renderer.setSize(w, h, false)
    render()
  })
  observer.observe(canvas)
  canvas.addEventListener('webglcontextrestored', render)
  return {
    updatePose,
    showPartLabels(enabled: boolean, part?: PartId) {
      paused = enabled
      featured = part
      refreshLabels(selected)
    },
    resetView: () => {
      labels.clear()
      controls.reset()
    },
  }
}
