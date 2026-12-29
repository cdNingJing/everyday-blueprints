import 'bootstrap/dist/css/bootstrap.min.css'
import './style.css'
import layers from 'bootstrap-icons/icons/layers-half.svg?raw'
import play from 'bootstrap-icons/icons/play-fill.svg?raw'
import pause from 'bootstrap-icons/icons/pause-fill.svg?raw'
import reset from 'bootstrap-icons/icons/arrow-counterclockwise.svg?raw'
import full from 'bootstrap-icons/icons/fullscreen.svg?raw'
import normal from 'bootstrap-icons/icons/fullscreen-exit.svg?raw'
import hand from 'bootstrap-icons/icons/arrows-move.svg?raw'
import mouse from 'bootstrap-icons/icons/mouse.svg?raw'
import { createStudio } from './scene'
import { clips } from './clips'
import { PARTS, type PartId, stages, ease, stageAt, taskAt } from './assembly'
import { setupExhibitNavigation, showStaticPreview } from '../../src/exhibit'

const showParts = setupExhibitNavigation()
const stops = stages.map((_, i) => Math.round((i * 1000) / (stages.length - 1)) / 10)
const byId = (id: string) => document.getElementById(id)!
function initializePlayer() {
  const slider = byId('progress') as HTMLInputElement
  const player = byId('play')
  let featured: { id: PartId; name: string } | undefined
  const canvas = byId('studio') as HTMLCanvasElement
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) return showStaticPreview('mouse', showParts)
  const studio = createStudio(canvas, gl, pauseMotion, replayPart)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const inside = byId('inside')
  inside.querySelector('span')!.innerHTML = layers
  let lens = 0,
    lensFrame = 0
  let frame = 0,
    progress = 0,
    stage = -1,
    playing = false,
    scrubbing = false

  function setButtonIcon(button: HTMLElement, icon: string, label: string) {
    button.innerHTML = icon
    button.title = label
    button.setAttribute('aria-label', label)
  }
  function pauseMotion() {
    cancelAnimationFrame(frame)
    playing = false
    studio.showPartLabels(!scrubbing, featured?.id)
    setButtonIcon(player, play, progress >= 100 ? '重新播放' : '播放')
  }
  function displayProgress(p: number) {
    progress = p
    const index = stageAt(p)
    slider.value = String(p)
    byId('percent').textContent = String(Math.round(p))
    byId('timeline').style.setProperty('--p', p + '%')
    byId('mode').textContent = featured ? '单件装配' : taskAt(p)
    if (index !== stage) {
      stage = index

      labels.forEach((el, i) => el.setAttribute('aria-current', i === stage ? 'step' : 'false'))
    }
    byId('part').textContent = featured ? '零件 #' + PARTS[featured.id][0] : '步骤 0' + (index + 1)
    const title = featured?.name ?? stages[index][1]
    const copy = featured ? clips[featured.id][2] : stages[index][2]
    byId('chapter').classList.toggle('long-name', title.length > 5)
    if (byId('chapter').textContent !== title || byId('caption').textContent !== copy) {
      byId('chapter').textContent = title
      byId('caption').textContent = copy
    }
    slider.setAttribute('aria-valuetext', title + ' ' + Math.round(p) + '%')
    byId('placed').textContent = String(
      studio.updatePose(
        p,
        lens,
        !!featured && ['power', 'frontPad', 'rearPad'].includes(featured.id),
      ),
    ).padStart(2, '0')
  }
  function replayPart(id: PartId, name: string) {
    pauseMotion()
    cancelAnimationFrame(lensFrame)
    lens = 0
    inside.setAttribute('aria-pressed', 'false')
    studio.resetView()
    const [start, end] = clips[id]
    featured = { id, name }
    displayProgress(start)
    moveToProgress(end, true, true)
  }
  inside.onclick = () => {
    featured = undefined
    studio.resetView()
    pauseMotion()
    cancelAnimationFrame(lensFrame)
    const to = inside.getAttribute('aria-pressed') === 'true' ? 0 : 1
    inside.setAttribute('aria-pressed', String(Boolean(to)))
    const start = lens,
      t = performance.now()
    function toggleOverview(now: number) {
      const f = reduced.matches ? 1 : ease(now - t, 0, 330)
      lens = start + (to - start) * f
      displayProgress(progress)
      if (f < 1) lensFrame = requestAnimationFrame(toggleOverview)
    }
    lensFrame = requestAnimationFrame(toggleOverview)
  }
  function moveToProgress(destination: number, auto = false, clip = false) {
    if (!clip) featured = undefined
    pauseMotion()
    const start = progress
    const duration = auto
      ? (destination - start) * (clip ? 505 : 375)
      : reduced.matches
        ? 0
        : Math.min(1800, 450 + Math.abs(destination - start) * 18)
    if (!duration) {
      displayProgress(destination)
      pauseMotion()
      return
    }
    playing = true
    studio.showPartLabels(false)
    setButtonIcon(player, pause, '暂停')
    const t = performance.now()
    function animate(now: number) {
      const f = Math.min(1, Math.max(0, (now - t) / duration))
      displayProgress(start + (destination - start) * (auto ? f : ease(f, 0, 1)))
      if (f < 1) frame = requestAnimationFrame(animate)
      else pauseMotion()
    }
    frame = requestAnimationFrame(animate)
  }
  const labels = stages.map(([name], i) => {
    const button = document.createElement('button')
    button.className = 'btn'
    button.textContent = name
    button.title = stages[i][1]
    button.addEventListener('click', () => moveToProgress(stops[i]))
    document.querySelector('nav')!.append(button)
    return button
  })
  byId('hand').innerHTML = hand
  byId('mouse').innerHTML = mouse
  if (matchMedia('(pointer:coarse)').matches) {
    byId('zoom').textContent = '双指缩放'
    byId('pan').textContent = '双指平移'
  }
  byId('reset').innerHTML = reset
  byId('reset').onclick = studio.resetView
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseMotion()
  })
  byId('full').innerHTML = full
  byId('full').hidden = !document.fullscreenEnabled
  byId('full').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  document.addEventListener('fullscreenchange', () =>
    document.fullscreenElement
      ? setButtonIcon(byId('full'), normal, '退出全屏')
      : setButtonIcon(byId('full'), full, '全屏'),
  )
  slider.onpointerdown = () => {
    scrubbing = true
    pauseMotion()
  }
  function finishScrubbing() {
    if (!scrubbing) return
    scrubbing = false
    studio.showPartLabels(!playing, featured?.id)
  }
  window.addEventListener('pointerup', finishScrubbing)
  window.addEventListener('pointercancel', finishScrubbing)
  window.addEventListener('blur', finishScrubbing)
  slider.addEventListener('keydown', (e) => {
    const delta = ['ArrowRight', 'ArrowUp'].includes(e.key)
      ? 1
      : ['ArrowLeft', 'ArrowDown'].includes(e.key)
        ? -1
        : 0
    if (!delta || e.shiftKey) return
    e.preventDefault()
    featured = undefined
    displayProgress(Math.min(100, Math.max(slider.valueAsNumber + delta, 0)))
    pauseMotion()
  })
  slider.oninput = () => {
    featured = undefined
    displayProgress(slider.valueAsNumber)
    pauseMotion()
  }
  function togglePlayback() {
    if (playing) return pauseMotion()
    if (progress >= 100) displayProgress(0)
    moveToProgress(100, true)
  }
  player.onclick = togglePlayback
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      togglePlayback()
    }
  })
  displayProgress(showParts ? stops[0] : stops[stops.length - 1])
  pauseMotion()
}
initializePlayer()
