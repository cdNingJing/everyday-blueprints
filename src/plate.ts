import { attachSheetScroll } from './sheet-scroll'
import { attachPaperViewport } from '../rice-cooker-drawing/paper-viewport'
import { BACK_ICON } from './navigation-icons'
import reader from './reader.html?raw'
import { handleDrawingButton } from './drawing-button'

type Mode = 'assembly' | 'drawing' | 'operation'
export type Scene = {
  cues: [number, string, string][]
  stops: [number, string][]
  mount: (svg: SVGSVGElement) => (progress: number, tall: boolean) => void
}
export type Plate = {
  title: string
  parts: string[]
  exterior?: { mount: Scene['mount']; hint: string; notes: Record<number, string> }
  joints?: Scene['mount']
  scenes: Record<Mode, Scene>
  notes: string[]
}

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const clamp = (value: number) => Math.max(0, Math.min(100, value))
const modes = { drawing: 'to-sheet', assembly: 'to-motion', operation: 'to-operation' } as const

export function attachPlate(plate: Plate) {
  document.body.insertAdjacentHTML('afterbegin', reader)
  document.querySelector('h1')!.innerHTML = plate.title + '<span> · 二维图纸</span>'
  get('home').insertAdjacentHTML('afterbegin', BACK_ICON)
  const motion = get('motion'),
    area = get('drawing-area'),
    board = get('board')
  const svg = document.querySelector<SVGSVGElement>('#plate-stage')!
  const sheets = plate.exterior ? attachSheetScroll(board, svg, plate) : undefined
  const viewport = sheets ? undefined : attachPaperViewport(board, svg)
  const travel = get<HTMLInputElement>('travel')
  const play = get('play-assembly')
  const parts = get<HTMLSelectElement>('parts')
  let atExterior = !!sheets
  const stops = get('assembly-stops')
  const progress = { assembly: 0, operation: 0, drawing: 100 }
  let mode: Mode = 'drawing'
  let paint: ReturnType<Scene['mount']>
  let tall = false
  let frame = 0
  let cue = -1
  let chapters: number[] = []
  let drag: { id: number; x: number; from: number } | undefined
  function highlightSelectedPart() {
    const selection = parts.value
    const n = Number(selection)
    for (const piece of svg.querySelectorAll<SVGElement>('[data-part]')) {
      piece.classList.toggle('picked', piece.dataset.part === selection)
    }
    if (atExterior && plate.exterior) {
      const note = plate.exterior.notes[n]
      get('tip').textContent = n ? (note ?? plate.notes[n - 1]) : plate.exterior.hint
    } else {
      get('tip').textContent = n ? plate.notes[n - 1] : plate.scenes.drawing.cues[0][2]
    }
  }
  plate.parts.forEach((name, i) => parts.add(new Option(i + 1 + '　' + name, String(i + 1))))
  parts.onchange = () => {
    if (sheets && parts.value) atExterior = false
    highlightSelectedPart()
    sheets?.revealPart(parts.value)
  }
  if (sheets)
    board.addEventListener(
      'scroll',
      () => {
        if (mode !== 'drawing') return
        const first = svg.querySelector('[data-sheet="exterior"]')
        if (!first) return
        const box = board.getBoundingClientRect()
        const nearTop = first.getBoundingClientRect().bottom > box.top + box.height * 0.5
        if (nearTop !== atExterior) {
          atExterior = nearTop
          highlightSelectedPart()
        }
      },
      { passive: true },
    )
  board.onclick = (e) => {
    const piece = (e.target as Element).closest<SVGElement>('[data-part]')
    const selection = piece?.dataset.part ?? ''
    if (sheets && piece) atExterior = !!piece.closest('[data-sheet="exterior"]')
    parts.value = selection
    highlightSelectedPart()
  }
  function refreshPlayButton() {
    const atEnd = progress[mode] === 100
    play.querySelector('span')!.textContent = frame ? '暂停' : atEnd ? '重播' : '播放'
    play.querySelector('i')!.className =
      'bi bi-' + (frame ? 'pause-fill' : atEnd ? 'arrow-counterclockwise' : 'play-fill')
  }
  function pause() {
    cancelAnimationFrame(frame)
    frame = 0
    refreshPlayButton()
  }
  function seek(value: number) {
    const p = (progress[mode] = clamp(value))
    paint(p, tall)
    if (mode === 'drawing') {
      highlightSelectedPart()
      return
    }
    motion.dataset.progress = p.toFixed(2)
    travel.value = String(p)
    travel.style.setProperty('--position', p + '%')
    const { cues } = plate.scenes[mode]
    const current = cues.findIndex((_, i) => !cues[i + 1] || cues[i + 1][0] > p)
    if (cue !== current) {
      cue = current
      const [, title, note] = cues[current]
      get('motion-part').textContent = title
      get('motion-tip').textContent = note
      travel.setAttribute('aria-valuetext', title)
    }
    const active = chapters.findIndex((_, i) => i === chapters.length - 1 || chapters[i + 1] > p)
    if (stops.children[active]?.getAttribute('aria-current') !== 'step') {
      stops.querySelector('[aria-current]')?.removeAttribute('aria-current')
      stops.children[active]?.setAttribute('aria-current', 'step')
    }
    if (p === 100) pause()
    else if (!frame) refreshPlayButton()
  }
  function fitPlate(reset = false) {
    const { clientWidth: w, clientHeight: h } = mode === 'drawing' ? board : area
    if (!w || !h) return
    const wasTall = tall
    const scrollPaper = mode === 'drawing' && sheets
    tall = scrollPaper ? w < 650 : h > w * 0.94
    const [width, height] = tall ? [300, 428] : [500, 240]
    const unit = 14 / (scrollPaper ? w / width : Math.min(w / width, h / height))
    const size = tall ? Math.max(7, Math.min(11, unit)) : Math.max(5.5, Math.min(9, unit))
    svg.style.setProperty('--legend', size + 'px')
    if (mode === 'drawing') {
      if (reset || wasTall !== tall) viewport?.fitRegion(0, 0, width, height)
    } else svg.setAttribute('viewBox', [0, 0, width, height].join(' '))
    seek(progress[mode])
  }
  function openScene(next: Mode) {
    pause()
    drag = undefined
    if (mode === 'drawing') sheets?.savePosition()
    mode = next
    cue = -1
    const scene = plate.scenes[mode]
    const drawing = mode === 'drawing'
    motion.hidden = drawing
    get('sheet-reader').hidden = !drawing
    const target = drawing ? board : area
    target.append(svg)
    svg.removeAttribute('style')
    svg.replaceChildren()
    for (const [key, id] of Object.entries(modes))
      get(id).setAttribute('aria-pressed', String(key === mode))
    const name = get(modes[mode]).textContent!
    svg.setAttribute('aria-label', plate.title + ' · ' + name)
    travel.setAttribute('aria-label', '拖动查看' + name)
    stops.setAttribute('aria-label', '跳到' + name + '的指定位置')
    stops.style.setProperty('--stop-count', String(scene.stops.length))
    // A stop shows the fitted part. Highlight its label from the beginning of that step.
    chapters = scene.stops.map(([at], index) => {
      const start = scene.cues.reduce((n, [from]) => (from <= at ? from : n), 0)
      return index > 0 && start <= scene.stops[index - 1][0] ? at : start
    })
    stops.replaceChildren()
    for (const [at, label] of scene.stops) {
      const button = document.createElement('button')
      button.className = 'btn'
      button.dataset.at = String(at)
      button.textContent = label
      button.style.setProperty('--stop', 'calc(' + at + '% + ' + (10 - at * 0.2) + 'px)')
      handleDrawingButton(button, () => {
        pause()
        seek(at)
      })
      stops.append(button)
    }
    paint = drawing && sheets ? sheets.mount() : scene.mount(svg)
    fitPlate(true)
    refreshPlayButton()
  }
  for (const key of Object.keys(modes) as Mode[]) {
    handleDrawingButton(get(modes[key]), () => {
      if (key !== mode) openScene(key)
      else if (mode === 'drawing') {
        if (sheets) sheets.reset()
        else fitPlate(true)
      }
    })
  }
  handleDrawingButton(play, () => {
    if (frame) return pause()
    if (progress[mode] === 100) seek(0)
    const duration = Math.max(18000, plate.scenes[mode].cues.length * 2650)
    let last = performance.now()
    function advance(now: number) {
      const dt = Math.min(60, Math.max(0, now - last))
      last = now
      seek(progress[mode] + (100 * dt) / duration)
      if (frame) frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    refreshPlayButton()
  })
  travel.onkeydown = (event) => {
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: 1,
      ArrowDown: -1,
      PageUp: 10,
      PageDown: -10,
    }
    if (!Object.hasOwn(steps, event.key)) return
    event.preventDefault()
    pause()
    seek(progress[mode] + steps[event.key])
  }
  travel.onpointerdown = pause
  travel.oninput = () => {
    pause()
    seek(travel.valueAsNumber)
  }
  area.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return
    pause()
    area.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, from: progress[mode] }
  }
  area.onpointermove = (e) => {
    if (drag?.id === e.pointerId) seek(drag.from + ((e.clientX - drag.x) * 125) / area.clientWidth)
  }
  area.onlostpointercapture = () => {
    drag = undefined
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  openScene(mode)
  const observer = new ResizeObserver(() => fitPlate())
  observer.observe(board)
  observer.observe(area)
}
