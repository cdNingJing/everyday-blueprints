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
import { ease, topAngle } from './model'
import { setupExhibitNavigation, showStaticPreview } from '../../src/exhibit'

const showParts = setupExhibitNavigation()
const stages = [
  ['整装', '完整装配', '8 个角块、12 个棱块、6 个中心块。转来转去，方块为什么不会掉下来？'],
  ['转层', '顶层旋转', '顶层的 4 个棱块和 4 个角块跟着中心块转。点「转层透视」，找找谁没动。'],
  ['展开', '棱块和角块', '有三种颜色的是角块，有两种的是棱块。看看它们朝里的一头，都伸出了卡脚。'],
  ['咬合', '球面卡脚', '卡脚藏在相邻方块下面，挡住了往外的路。转动时，它还能沿着弧面滑过去。'],
  ['中心', '中心定位', '揭开六个中心块的盖子。每个盖子下面，都有一颗连着轴架的螺钉。'],
  ['弹簧', '中心组件', '螺钉穿过弹簧和中心座，拧进轴架。弹簧把中心座压向轴架。'],
  ['剖面', '弹簧的作用', '把中心座往外拉一点，弹簧就被压短了。松手后，弹簧把它推回去。'],
  [
    '轴架',
    '六向轴架',
    '轴架伸出六个头，各连着一个中心块。每一面都能绕自己的轴转，轴架不用跟着转。',
  ],
]
const stops = stages.map((_, i) => Math.round((i * 1000) / (stages.length - 1)) / 10)
const byId = (id: string) => document.getElementById(id)!
function initializePlayer() {
  const slider = byId('progress') as HTMLInputElement
  const player = byId('play')
  const canvas = byId('studio') as HTMLCanvasElement
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) return showStaticPreview('cube', showParts)
  const studio = createStudio(canvas, gl)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const inside = byId('inside')
  inside.querySelector('span')!.innerHTML = layers
  let lens = 0,
    lensFrame = 0
  let frame = 0,
    progress = 0,
    stage = -1,
    playing = false

  function setButtonIcon(button: HTMLElement, icon: string, label: string) {
    button.innerHTML = icon
    button.title = label
    button.setAttribute('aria-label', label)
  }
  function pauseMotion() {
    cancelAnimationFrame(frame)
    playing = false
    setButtonIcon(player, play, progress >= 100 ? '重新播放' : '播放')
  }
  function displayProgress(p: number) {
    progress = p
    const index = [0.01, 22, 34, 51.5, 63, 77, 94].filter((start) => p > start).length
    slider.value = String(p)
    byId('percent').textContent = String(Math.round(p))
    byId('timeline').style.setProperty('--p', p + '%')
    byId('shadow').style.opacity = String(1 - 0.7 * ease(p, 22, 38) + 0.28 * ease(p, 93, 100))
    byId('mode').textContent = [
      '装配状态',
      '层转运动  ·  ' + Math.round(topAngle(p)) + '°',
      '分解示意',
      '局部示意',
      '分解示意',
      '分解示意',
      '剖面示意',
      '轴架细节',
    ][index]
    if (index !== stage) {
      stage = index
      byId('part').textContent = '0' + (stage + 1)

      labels.forEach((el, i) => el.setAttribute('aria-current', i === stage ? 'step' : 'false'))
    }
    inside.hidden = p > 22
    const [, title, copy] =
      lens > 0.5 && p <= 22
        ? ['', '转层透视', '蓝色卡脚随顶层转动，橙色轴架保持不动。部分卡脚已隐去。']
        : stages[index]
    if (byId('chapter').textContent !== title) {
      byId('chapter').textContent = title
      byId('caption').textContent = copy
    }
    slider.setAttribute('aria-valuetext', title + ' ' + Math.round(p) + '%')
    studio.updatePose(p, lens)
  }
  inside.onclick = () => {
    pauseMotion()
    cancelAnimationFrame(lensFrame)
    const to = inside.getAttribute('aria-pressed') === 'true' ? 0 : 1
    inside.setAttribute('aria-pressed', String(Boolean(to)))
    const start = lens,
      t = performance.now()
    function revealInside(now: number) {
      const f = reduced.matches ? 1 : ease(now - t, 0, 330)
      lens = start + (to - start) * f
      displayProgress(progress)
      if (f < 1) lensFrame = requestAnimationFrame(revealInside)
    }
    lensFrame = requestAnimationFrame(revealInside)
  }
  function moveToProgress(destination: number, auto = false) {
    pauseMotion()
    const start = progress
    const duration = auto
      ? (destination - start) * 270
      : reduced.matches
        ? 0
        : Math.min(1800, 450 + Math.abs(destination - start) * 18)
    if (!duration) {
      displayProgress(destination)
      pauseMotion()
      return
    }
    playing = true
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
  slider.onpointerdown = pauseMotion
  slider.addEventListener('keydown', (e) => {
    const delta = ['ArrowRight', 'ArrowUp'].includes(e.key)
      ? 1
      : ['ArrowLeft', 'ArrowDown'].includes(e.key)
        ? -1
        : 0
    if (!delta || e.shiftKey) return
    e.preventDefault()
    displayProgress(Math.min(100, Math.max(slider.valueAsNumber + delta, 0)))
    pauseMotion()
  })
  slider.oninput = () => {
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
  displayProgress(showParts ? stops[2] : stops[0])
  pauseMotion()
}
initializePlayer()
