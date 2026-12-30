import { BACK_ICON } from '../src/navigation-icons'
import { createLogoArtwork, duration, drawingSteps } from './artwork'

const get = (id) => document.getElementById(id)
const playIcon =
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" d="M8 5 19 12 8 19Z"/></svg>',
  pauseIcon =
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round"><path d="M8.5 6v12M15.5 6v12"/></svg>'
get('home').insertAdjacentHTML('afterbegin', BACK_ICON)

const timeline = get('timeline')
const play = get('play')
const palette = get('palette')
const surfaces = get('surfaces')
const guides = get('guides')
const sketch = get('sketch')
let artwork
let paint
const strokes = drawingSteps.map((step) => ({
  ...step,
  ink: appendGroup(sketch),
  circle: appendGroup(guides),
}))
let progress = 0
let animation = null

function appendGroup(parent) {
  return parent.appendChild(document.createElementNS(parent.namespaceURI, 'g'))
}

function updateDrawing(sec, previous) {
  for (const stroke of strokes) {
    if (sec <= stroke.start && previous <= stroke.start) continue
    if (sec >= stroke.end && previous >= stroke.end) continue
    const frame = stroke.draw(sec)
    stroke.ink.innerHTML = frame.ink
    stroke.circle.innerHTML = frame.guides
  }
}

function createPaintLayer() {
  const group = appendGroup(surfaces)
  group.innerHTML = artwork.paint
  const [defs, fill, glints] = group.children
  return {
    group,
    fill,
    glints,
    stops: Array.from(defs.querySelectorAll('stop')),
    highlights: Array.from(fill.querySelectorAll('g[opacity]')),
  }
}

function updatePaint(frame) {
  if (!frame.colors) {
    paint?.group.remove()
    return
  }
  paint ??= createPaintLayer()
  if (!paint.group.isConnected) surfaces.append(paint.group)
  paint.stops.forEach((stop, i) => {
    const color = frame.colors[i]
    if (stop.getAttribute('stop-color') !== color) stop.setAttribute('stop-color', color)
  })
  paint.fill.setAttribute('opacity', frame.coverage)
  paint.glints.setAttribute('opacity', frame.gleam)
  for (const highlight of paint.highlights) highlight.setAttribute('opacity', frame.sheen)
}

function render(value) {
  const previous = (progress * duration) / 1000
  progress = Math.max(0, Math.min(1, value))
  const sec = (progress * duration) / 1000
  if (sec !== previous) updateDrawing(sec, previous)
  const frame = artwork.frameAt(sec)
  updatePaint(frame)
  guides.style.opacity = String(frame.guideOpacity)
  sketch.style.opacity = String(frame.inkOpacity)
  sketch.style.setProperty('--wire', frame.inkColor)
  timeline.value = Math.round(progress * 1000)
}
function updateLogoColors(theme) {
  document.documentElement.dataset.theme = theme
  document.documentElement.dataset.bsTheme = theme
  for (const id of ['light', 'dark']) get(id).setAttribute('aria-pressed', String(id === theme))
  artwork = createLogoArtwork(palette.value, theme === 'light')
  surfaces.style.setProperty('--glint', artwork.glint)
  render(progress)
}
function setPlaybackLabel(playing) {
  const label = playing ? '暂停' : '播放'
  play.innerHTML = (playing ? pauseIcon : playIcon) + label
  play.setAttribute('aria-label', label)
}
function pause() {
  if (animation !== null) cancelAnimationFrame(animation)
  animation = null
  setPlaybackLabel(false)
}
function start() {
  if (progress >= 1) render(0)
  const startTime = performance.now() - progress * duration
  setPlaybackLabel(true)
  function frame(now) {
    render((now - startTime) / duration)
    if (progress >= 1) pause()
    else animation = requestAnimationFrame(frame)
  }
  animation = requestAnimationFrame(frame)
}
play.onclick = () => (animation === null ? start() : pause())
get('replay').onclick = () => {
  pause()
  render(0)
  start()
}
timeline.oninput = () => {
  pause()
  render(Number(timeline.value) / 1000)
}
for (const id of ['light', 'dark']) get(id).onclick = () => updateLogoColors(id)
palette.onchange = () => updateLogoColors(document.documentElement.dataset.theme)
updateLogoColors(document.documentElement.dataset.theme)
timeline.disabled = false
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  render(1)
  pause()
} else start()
