import { createAnnotations } from './annotations'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createModel } from './model'

export function createStudio(canvas: HTMLCanvasElement) {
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
    return { resetView() {}, updatePose() {} }
  }
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio * 1.25, 2))
  renderer.toneMapping = T.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 60)
  camera.position.set(6.45, 5.2, 8.7)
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
  scene.environmentIntensity = 0.39
  pmrem.dispose()
  env.dispose()
  function addLight(hex: number, intensity: number, x: number, y: number, z: number) {
    const lamp = new T.DirectionalLight(hex, intensity)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  const key = new T.DirectionalLight(0xfff7ed, 1.07)
  key.position.set(-3, 6, 4)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 18 })
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = 0.009
  key.shadow.bias = -0.0002
  scene.add(key)
  const box = new T.PointLight(0xfffafa, 13)
  box.position.set(-1.8, 2.9, 3.9)
  scene.add(box)
  addLight(0xe1eaff, 0.79, 5, 1, -2)
  addLight(0xffffff, 0.66, -3, 1, -4)
  const model = createModel()
  scene.add(model.root)
  model.root.traverse((child) => {
    if (!(child instanceof T.Mesh) || !child.material.colorWrite) return
    child.castShadow = true
    child.receiveShadow = true
    // Low-amplitude grain breaks up large flat colour fields.
    child.material.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
       float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
       gl_FragColor.rgb+=vec3(.015*(grain-.5));`,
      )
    }
  })
  // Prepare the transparent program before the first dissolve.
  model.positionAllComponents(32)
  renderer.compile(scene, camera)
  model.positionAllComponents(0)
  let inside = 0
  let pose = 0
  const annotate = createAnnotations(camera, model)
  let size = 1,
    aspect = 1
  const axes = [...document.querySelectorAll<SVGGElement>('#axes g')]
  function render() {
    const half = Math.max(2.76, 2.64 / aspect) * size
    camera.top = half
    camera.bottom = -half
    camera.left = -half * aspect
    camera.right = half * aspect
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    annotate(pose, canvas.clientWidth, canvas.clientHeight, inside)
    const inverse = camera.quaternion.clone().invert()
    axes.forEach((g, i) => {
      const v = new T.Vector3().setComponent(i, 1).applyQuaternion(inverse)
      g.querySelector('line')!.setAttribute('x2', String(v.x * 24))
      g.querySelector('line')!.setAttribute('y2', String(-v.y * 24))
      g.querySelector('text')!.setAttribute(
        'transform',
        'translate(' + v.x * 34 + ' ' + -v.y * 34 + ')',
      )
    })
  }
  function updatePose(progress: number, lens = 0) {
    inside = lens
    pose = progress
    size = model.positionAllComponents(progress, inside)
    render()
  }
  controls.addEventListener('change', render)
  const observer = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!(w && h)) return
    aspect = w / h
    renderer.setSize(w, h, false)
    render()
  })
  observer.observe(canvas)
  canvas.addEventListener('webglcontextrestored', render)
  return { updatePose, resetView: () => controls.reset() }
}
