import * as T from 'three'
import play from 'bootstrap-icons/icons/play-fill.svg?raw'
import { type createAssembly, type PartId, PARTS } from './assembly'

type Assembly = ReturnType<typeof createAssembly>
export function createLabels(
  model: Assembly,
  camera: T.Camera,
  canvas: HTMLCanvasElement,
  onDraw: (selected: boolean) => void,
  onPick: () => void,
  onReplay: (part: PartId, name: string) => void,
) {
  const host = document.querySelector('#viewport')!
  const marker = document.createElement('span')
  marker.className = 'anchor'
  const focus = document.createElement('button')
  focus.className = 'btn replay rounded-pill'
  focus.hidden = marker.hidden = true
  host.append(marker, focus)
  const tracer = new T.Raycaster()
  const point = new T.Vector2()
  const hit = new T.Vector3()
  let startX = 0,
    startY = 0,
    selection: PartId | undefined
  let pose = 0,
    dragged = false
  function project(world: T.Vector3) {
    world.project(camera)
    return [((world.x + 1) * canvas.clientWidth) / 2, ((1 - world.y) * canvas.clientHeight) / 2]
  }
  function draw(p: number) {
    if (p !== pose) selection = undefined
    pose = p
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    onDraw(!!selection)
    focus.hidden = marker.hidden = true
    if (!selection) return
    const item = model.items[selection]
    const [x, y] = project(hit.clone().applyMatrix4(item.object.matrixWorld))
    if (x < 0 || x > w || y < 0 || y > h || !item.object.visible) return
    focus.hidden = marker.hidden = false
    const pad = focus.offsetWidth / 2 + 4
    const left = T.MathUtils.clamp(x, pad, w - pad)
    const top = y > 78 ? y - 53 : y + 53
    const angle = Math.atan2(y - top, x - left)
    marker.style.cssText =
      'left:' +
      x +
      'px;top:' +
      y +
      'px;transform:rotate(' +
      angle +
      'rad);width:' +
      Math.hypot(left - x, top - y) +
      'px'
    focus.style.left = left + 'px'
    focus.style.top = top + 'px'
  }
  function select(id?: PartId) {
    selection = id
    if (id) {
      onPick()
      focus.innerHTML =
        '<span class="part-code">#' +
        PARTS[id][0] +
        '</span><b>' +
        model.items[id].name +
        '</b>' +
        play +
        '看安装'
      focus.setAttribute(
        'aria-label',
        '回放零件 ' + PARTS[id][0] + ' ' + model.items[id].name + '的安装过程',
      )
    }
    draw(pose)
  }
  focus.onclick = () => {
    if (!selection) return
    const id = selection
    select()
    onReplay(id, model.items[id].name)
  }
  canvas.addEventListener('pointerdown', (e) => {
    dragged = !e.isPrimary || e.button !== 0
    startX = e.clientX
    startY = e.clientY
  })
  canvas.addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 5) dragged = true
  })
  canvas.addEventListener('pointerup', (e) => {
    if (dragged || !e.isPrimary || Math.hypot(e.clientX - startX, e.clientY - startY) > 5) return
    const r = canvas.getBoundingClientRect()
    point.set((2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height)
    tracer.setFromCamera(point, camera)
    const visible = model.all
      .filter((i) => i.object.visible && i.materials[0].opacity > 0.12)
      .map((i) => i.object)
    const result = tracer.intersectObjects(visible, true)[0]
    let next: PartId | undefined = result?.object.userData.part
    if (next) model.items[next].object.worldToLocal(hit.copy(result.point))
    // Only enlarge empty space on the open tray. A hit on real geometry always wins.
    if (!next && e.pointerType === 'touch' && pose < 1) {
      let nearest = 14
      for (const part of model.all) {
        const [x, y] = project(part.anchor.clone().applyMatrix4(part.object.matrixWorld))
        const distance = Math.hypot(x + r.left - e.clientX, y + r.top - e.clientY)
        if (distance >= nearest) continue
        nearest = distance
        next = part.id
        hit.copy(part.anchor)
      }
    }
    select(next === selection ? undefined : next)
  })
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') select()
    if (e.key === 'Enter') {
      const items = model.all.filter((i) => i.object.visible)
      const index = items.findIndex((i) => i.id === selection)
      const next = items[(index + 1) % items.length]
      if (next) {
        hit.copy(next.anchor)
        select(next.id)
      }
    }
  })
  return { draw, clear: () => select() }
}
