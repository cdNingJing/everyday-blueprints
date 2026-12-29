import 'bootstrap/dist/css/bootstrap.min.css'
import './player.css'
import './viewer.css'
import play from 'bootstrap-icons/icons/play-fill.svg?raw'
import pause from 'bootstrap-icons/icons/pause-fill.svg?raw'
import zoom from 'bootstrap-icons/icons/zoom-in.svg?raw'
import close from 'bootstrap-icons/icons/x-lg.svg?raw'
import { catalogue, loadExhibit } from './catalogue'
import { renderPlayer } from './player-shell'
import { showStaticPreview, bindViews, isPartsView, selectView } from './exhibit'
import { createStudyScene, ordinal } from './study-scene'
import { stageAtPosition } from './studies/types'
import { studies, symbolFor } from './studies/catalogue'

const slug = document.body.dataset.exhibit!
const { name } = catalogue.find((entry) => entry.id === slug)!
const study = studies[slug]
const { stages } = study
const el = (id: string) => document.getElementById(id)!
const showParts = renderPlayer(
  name,
  study.subtitle,
  symbolFor(slug),
  `
<div id="inspection" hidden>
<button class="btn" id="isolate">${zoom}<span>单独看</span></button>
<button class="btn" id="replay">${play}看装配</button>
<button class="btn" id="dismiss" title="返回装配" aria-label="返回装配">${close}</button>
</div>`,
)
const prefersStill = matchMedia('(prefers-reduced-motion: reduce)')

async function start() {
  const canvas = el('studio') as HTMLCanvasElement
  if (!canvas.getContext('webgl2', { antialias: true, alpha: true }))
    return showStaticPreview(slug, showParts)
  const model = await loadExhibit(slug)
  const player = el('play')
  const range = el('progress') as HTMLInputElement
  const wide = el('inside')
  const steps = stages.length - 1
  const stops = stages.map((_, i) => (i * 100) / steps)
  let replaying = -1
  let progress = showParts ? 0 : 100,
    selected = -1,
    solo = false,
    overview = 0
  let playing = false,
    dragging = false,
    animation = 0,
    zoomFrame = 0
  const scene = createStudyScene(canvas, model, study, pausePlayback, choose)
  el('timeline').style.setProperty('--step', 100 / steps + '%')
  const buttons = stages.map(({ label, title }, i) => {
    const button = document.createElement('button')
    button.className = 'btn'
    button.textContent = label
    button.title = title
    button.onclick = () => goTo(stops[i])
    document.querySelector('nav')!.append(button)
    return button
  })
  function heading() {
    const stage = stageAtPosition(stages, progress)
    const section = stages[stage]
    const displayed = selected >= 0 ? selected : replaying
    const part = model.parts[displayed]
    const title = part?.name ?? section.title
    el('chapter').classList.toggle('long-name', title.length > 5)
    for (const [id, text] of Object.entries({
      part: part ? '零件 #' + ordinal(displayed) : '步骤 ' + ordinal(stage),
      mode: replaying >= 0 && selected < 0 ? '单件装配' : study.scope,
      chapter: title,
      caption: part?.description ?? section.caption,
    })) {
      if (el(id).textContent !== text) el(id).textContent = text
    }
    buttons.forEach((btn, i) => btn.setAttribute('aria-current', i === stage ? 'step' : 'false'))
    el('inspection').hidden = selected < 0
    if (part) {
      el('isolate').setAttribute('aria-pressed', String(solo))
      el('isolate').querySelector('span')!.textContent = solo ? '查看位置' : '单独看'
    }
    range.setAttribute('aria-valuetext', title + ' ' + Math.round(progress) + '%')
  }
  function draw(preserveFrame = false) {
    scene.fit(progress, overview, selected, solo, study.clips[replaying]?.[2], preserveFrame)
  }
  function show(p: number) {
    progress = p
    range.value = String(p)
    el('percent').textContent = String(Math.round(p))
    el('timeline').style.setProperty('--p', p + '%')
    heading()
    draw()
  }
  function renderPlayButton() {
    const title = playing ? '暂停' : progress >= 100 ? '重新播放' : '播放'
    player.title = title
    player.setAttribute('aria-label', title)
    player.innerHTML = playing ? pause : play
  }
  function pausePlayback() {
    cancelAnimationFrame(animation)
    playing = false
    scene.setPaused(!dragging)
    renderPlayButton()
  }
  function choose(i: number) {
    pausePlayback()
    if (i < 0 && selected < 0) return
    if (!isPartsView() && i >= 0) {
      selected = i
      selectView(true)
      scene.resize()
      replaySelectedPart()
      return
    }
    const refit = solo
    selected = selected === i ? -1 : i
    solo = false
    if (refit) scene.reset()
    heading()
    draw(!refit)
  }
  el('dismiss').onclick = () => choose(-1)
  el('isolate').onclick = () => {
    solo = !solo
    scene.reset()
    show(progress)
  }
  el('replay').onclick = replaySelectedPart
  function replaySelectedPart() {
    const [start, end] = study.clips[selected]
    cancelAnimationFrame(zoomFrame)
    overview = 0
    wide.setAttribute('aria-pressed', 'false')
    goTo((end * 100) / steps, true, (start * 100) / steps)
    player.focus({ preventScroll: true })
  }
  function clearSelection(keepView = false) {
    if (!keepView || solo || replaying >= 0) scene.reset()
    replaying = -1
    solo = false
    selected = -1
  }
  function goTo(target: number, auto = false, clipStart?: number) {
    pausePlayback()
    const previous = selected
    clearSelection(auto && progress < 100 && clipStart === undefined)
    if (clipStart !== undefined) {
      replaying = previous
      show(clipStart)
    } else if (auto && progress >= 100) show(0)
    const from = progress
    const duration = auto
      ? (target - from) * steps * (clipStart === undefined ? 40 : 54)
      : prefersStill.matches
        ? 0
        : Math.min(1550, 360 + Math.abs(target - from) * 23)
    if (!duration || from === target) {
      show(target)
      pausePlayback()
      return
    }
    const started = performance.now()
    playing = true
    renderPlayButton()
    scene.setPaused(false)
    function move(now: number) {
      const t = Math.max(0, Math.min(1, (now - started) / duration))
      show(from + (target - from) * (auto ? t : t * t * (3 - 2 * t)))
      if (t < 1) animation = requestAnimationFrame(move)
      else pausePlayback()
    }
    animation = requestAnimationFrame(move)
  }
  function togglePlayback() {
    if (!isPartsView()) selectView(true)
    if (playing) pausePlayback()
    else goTo(100, true)
  }
  player.onclick = togglePlayback
  range.onpointerdown = () => {
    dragging = true
    pausePlayback()
  }
  const endScrub = () => {
    if (!dragging) return
    dragging = false
    scene.setPaused(!playing)
  }
  for (const type of ['pointercancel', 'pointerup', 'blur']) window.addEventListener(type, endScrub)
  range.oninput = () => {
    pausePlayback()
    clearSelection(true)
    show(range.valueAsNumber)
    renderPlayButton()
  }
  range.onkeydown = (e) => {
    if (!e.shiftKey && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      range.value = String(progress + (e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1))
      range.dispatchEvent(new Event('input'))
    }
  }
  el('reset').onclick = () => {
    scene.reset()
    draw()
  }
  wide.onclick = () => {
    pausePlayback()
    clearSelection()
    cancelAnimationFrame(zoomFrame)
    const target = Number(wide.getAttribute('aria-pressed') !== 'true')
    wide.setAttribute('aria-pressed', String(!!target))
    const start = performance.now(),
      from = overview
    heading()
    function expand(now: number) {
      const t = prefersStill.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 420))
      overview = from + (target - from) * t * t * (3 - 2 * t)
      draw()
      if (t < 1) zoomFrame = requestAnimationFrame(expand)
    }
    zoomFrame = requestAnimationFrame(expand)
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && selected >= 0) choose(-1)
    if (e.key === 'Home' && e.target === canvas) {
      e.preventDefault()
      el('reset').click()
    }
    if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      togglePlayback()
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pausePlayback()
  })
  scene.resize()
  show(progress)
  pausePlayback()
  bindViews((parts) => {
    pausePlayback()
    cancelAnimationFrame(zoomFrame)
    overview = 0
    wide.setAttribute('aria-pressed', 'false')
    clearSelection()
    scene.resize()
    show(parts ? 0 : 100)
    pausePlayback()
  })
  new ResizeObserver(() => {
    scene.resize()
    draw()
  }).observe(canvas)
}
start().catch((error) => {
  console.error(error)
  showStaticPreview(slug, showParts)
})
