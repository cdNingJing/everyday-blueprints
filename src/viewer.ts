import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createLevelSwitch, isPartsView } from './common'
import { createStudio } from './studio'
import { catalogue, loadExhibit } from './catalogue'
import { BACK_ICON, RESET_ICON } from './navigation-icons'
import './viewer.css'

const slug = document.body.dataset.exhibit!
const entry = catalogue.find((item) => item.id === slug)!
const home = '/' + (isPartsView() ? '?view=parts' : '')
const number = (n: number) => String(n + 1).padStart(2, '0')
document.querySelector('#app')!.innerHTML = `
 <header>
   <div class="identity">
    <a href="${home}" class="btn back" aria-label="返回首页" title="返回首页">${BACK_ICON}</a>
    <span class="vr"></span>
    <h1>${entry.name}</h1>
   </div>
   <div id="levels"></div>
 </header>
 <main>
   <div class="playground">
    <div class="viewport">
     <img id="loading" src="/objects/${slug}${isPartsView() ? '-parts' : ''}.webp" alt="">
     <canvas aria-label="${entry.name}三维模型，拖动旋转，滚轮缩放，方向键旋转" tabindex="0"></canvas>
     <button hidden class="btn inspect"><i class="bi bi-zoom-in"></i> 单独看</button>
     <button class="btn reset" title="复位视角" aria-label="复位视角">${RESET_ICON}</button>
    </div>
    <div class="timeline">
     <button class="btn" id="whole">整机</button>
     <input type="range" class="form-range" min="0" max="1000" id="progress" aria-label="拆解进度">
     <button class="btn" id="separate">展开</button>
    </div>
   </div>
   <aside><h2>零件图录</h2>
    <div class="list-group" id="labels" role="group" aria-label="选择零件"></div>
    <div class="note" aria-live="polite"></div>
   </aside>
 </main>
 <footer>结构示意 · 展开顺序仅供观察，请勿照图拆卸</footer>`
const canvas = document.querySelector('canvas')!
const viewport = document.querySelector<HTMLElement>('.viewport')!
const labels = document.querySelector<HTMLElement>('#labels')!
const note = document.querySelector<HTMLElement>('.note')!
const slider = document.querySelector<HTMLInputElement>('#progress')!
let amount = Number(isPartsView())

async function start() {
  const model = await loadExhibit(slug)
  const { root, parts } = model
  const studio = createStudio(model, canvas)
  const { camera, renderer } = studio
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minZoom = 0.48
  controls.maxZoom = 4
  controls.rotateSpeed = 0.72
  controls.addEventListener('change', studio.draw)
  const setLevel = createLevelSwitch((parts) => animateSeparation(Number(parts)))
  let solo = false
  const inspect = document.querySelector<HTMLButtonElement>('.inspect')!
  const frameAt = (progress: number) => {
    model.pose(progress)
    return studio.measure()
  }
  const center = new T.Vector3(),
    size = new T.Vector3()
  let whole = frameAt(0),
    expanded = frameAt(1)
  function fit() {
    center.lerpVectors(whole.center, expanded.center, amount)
    size.lerpVectors(whole.size, expanded.size, amount)
    studio.frame(center, size, 0.88)
  }
  function resize() {
    renderer.setSize(viewport.clientWidth, viewport.clientHeight, false)
    fit()
    studio.draw()
  }
  function updateFraming() {
    if (solo) {
      const detail = frameAt(1)
      whole = expanded = detail
    } else {
      whole = frameAt(0)
      expanded = frameAt(1)
    }
    model.pose(amount)
    orbit.copy(camera.position)
    resize()
  }
  const resetView = () => {
    controls.reset()
    updateFraming()
  }
  document.querySelector('.reset')!.addEventListener('click', resetView)
  controls.addEventListener('end', () => {
    // Keep the current orbit and remeasure only when the viewing direction has changed.
    if (orbit.distanceToSquared(camera.position) < 0.01) return
    updateFraming()
  })
  const orbit = camera.position.clone()
  canvas.addEventListener('keydown', (event) => {
    const angle = 0.12
    const turns: Record<string, [number, number]> = {
      ArrowLeft: [-angle, 0],
      ArrowRight: [angle, 0],
      ArrowUp: [0, -angle],
      ArrowDown: [0, angle],
    }
    const turn = turns[event.key]
    if (!turn) return
    event.preventDefault()
    const polar = new T.Spherical().setFromVector3(camera.position)
    polar.theta += turn[0]
    polar.phi += turn[1]
    camera.position.setFromSpherical(polar.makeSafe())
    controls.update()
    updateFraming()
  })
  let selected = -1
  const meshes = new Map<T.Object3D, number>()
  const styles = parts.map(({ object }, index) => {
    const copies = new Map<T.Material, T.Material>()
    function fade(mat: T.Material) {
      if (!copies.has(mat)) {
        const ghost = mat.clone()
        ghost.transparent = true
        ghost.depthWrite = false
        ghost.opacity *= 0.13
        copies.set(mat, ghost)
      }
      return copies.get(mat)!
    }
    const updates: ((dim: boolean) => void)[] = []
    object.traverse((child) => {
      if (!(child instanceof T.Mesh || child instanceof T.Line)) return
      meshes.set(child, index)
      const normal = child.material
      const ghost = Array.isArray(normal) ? normal.map(fade) : fade(normal)
      updates.push((dim) => {
        child.material = dim ? ghost : normal
      })
    })
    return (dim: boolean) => updates.forEach((update) => update(dim))
  })
  labels.innerHTML = parts
    .map(
      ({ name }, i) => `
  <button type="button" class="list-group-item list-group-item-action">
   <span>${number(i)}</span>${name}<i aria-hidden="true" class="bi bi-plus"></i>
  </button>`,
    )
    .join('')
  const buttons = Array.from(labels.querySelectorAll('button'))
  function selectPart(index: number) {
    selected = index
    styles.forEach((update, i) => update(index !== -1 && i !== index))
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index))
      button.querySelector('i')!.className = i === index ? 'bi bi-dash' : 'bi bi-plus'
    })
    const part = parts[index]
    note.innerHTML = part
      ? `<strong>${number(index)}　${part.name}</strong>${part.description}`
      : `<strong>${entry.question}</strong>拖动模型转一转，点选零件查看它的用途。`
    inspect.hidden = !part
    if (solo) displayDetail(index !== -1)
    if (part) inspect.setAttribute('aria-label', solo ? '返回全图' : '单独看' + part.name)
    if (part && labels.scrollWidth > labels.clientWidth) {
      const b = buttons[index]
      labels.scrollTo({ left: b.offsetLeft + (b.offsetWidth - labels.clientWidth) / 2 })
    }
    studio.draw()
  }
  function setProgress(p: number) {
    amount = p
    slider.value = String(Math.round(p * 1000))
    slider.setAttribute('aria-valuetext', '展开 ' + Math.round(p * 100) + '%')
    slider.style.setProperty('--amount', p * 100 + '%')
    model.pose(p)
    fit()
    studio.draw()
  }
  let animation = 0
  function animateSeparation(to: number, clear = true) {
    cancelAnimationFrame(animation)
    setLevel(to === 1)
    if (clear && selected !== -1) selectPart(-1)
    const from = amount
    if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(to)
      return
    }
    const start = performance.now()
    function step(now: number) {
      const t = T.MathUtils.smoothstep(now - start, 0, 850 * Math.sqrt(Math.abs(to - from)))
      setProgress(T.MathUtils.lerp(from, to, t))
      if (t < 1) animation = requestAnimationFrame(step)
    }
    animation = requestAnimationFrame(step)
  }
  function displayDetail(enabled: boolean) {
    cancelAnimationFrame(animation)
    solo = enabled
    if (solo) {
      setLevel(true)
      setProgress(1)
    }
    parts.forEach(({ object }, i) => {
      object.visible = !solo || i === selected
    })
    inspect.setAttribute('aria-label', solo ? '返回全图' : '单独看' + (parts[selected]?.name ?? ''))
    inspect.innerHTML = solo
      ? '<i class="bi bi-zoom-out"></i> 返回全图'
      : '<i class="bi bi-zoom-in"></i> 单独看'
    camera.zoom = 1
    updateFraming()
  }
  inspect.addEventListener('click', () => displayDetail(!solo))
  function togglePart(i: number) {
    if (i === selected || i === -1) {
      selectPart(-1)
      return
    }
    selectPart(i)
    if (amount < 0.75) animateSeparation(1, false)
  }
  buttons.forEach((b, i) => b.addEventListener('click', () => togglePart(i)))
  const pointer = new T.Vector2()
  const ray = new T.Raycaster()
  let down: T.Vector2 | undefined
  canvas.addEventListener('pointerdown', (e) => {
    down = e.isPrimary ? new T.Vector2(e.clientX, e.clientY) : undefined
  })
  canvas.addEventListener('pointercancel', () => {
    down = undefined
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!down || down.distanceTo(pointer.set(e.clientX, e.clientY)) > 5 || e.button !== 0) return
    if (solo) return
    const rect = canvas.getBoundingClientRect()
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - (2 * (e.clientY - rect.top)) / rect.height,
    )
    ray.setFromCamera(pointer, camera)
    const hit = ray
      .intersectObject(root)
      .find((item) => meshes.has(item.object) && item.object.visible)
    togglePart(hit ? meshes.get(hit.object)! : -1)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') selectPart(-1)
  })
  document.querySelector('#whole')!.addEventListener('click', () => animateSeparation(0))
  document.querySelector('#separate')!.addEventListener('click', () => animateSeparation(1))
  slider.addEventListener('input', () => {
    cancelAnimationFrame(animation)
    if (selected !== -1) selectPart(-1)
    setProgress(+slider.value / 1000)
    setLevel(amount > 0)
  })
  model.pose(amount)
  resize()
  selectPart(-1)
  setProgress(amount)
  new ResizeObserver(resize).observe(viewport)
  document.querySelector('#loading')?.remove()
}
function showPreview() {
  canvas.hidden = true
  document.querySelector('aside h2')!.textContent = entry.name
  document.querySelector<HTMLImageElement>('#loading')!.alt = entry.name + '静态预览'
  note.textContent = '当前显示静态预览。请在支持 WebGL 2 的浏览器中打开三维视图。'
  document.querySelector('.timeline')?.remove()
  document.querySelector('.reset')?.remove()
  createLevelSwitch((parts) => {
    document.querySelector<HTMLImageElement>('#loading')!.src =
      '/objects/' + slug + (parts ? '-parts' : '') + '.webp'
  })
}
if (!canvas.getContext('webgl2', { antialias: true, alpha: true })) showPreview()
else {
  try {
    await start()
  } catch (error) {
    console.error(error)
    showPreview()
  }
}
