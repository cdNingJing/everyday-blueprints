import './motion.css'
import { createAssemblyScene } from './assembly-scene'

// A short movement, like compressing the spring, still needs time to read.
const CUE_DURATION_MS = 2700
// Each stop has a destination and a start for the corresponding part of the animation.
const STOPS: [number, string, number][] = [
  [0, '散件', 0],
  [20, '外壳', 3],
  [40, '锅底', 23],
  [58, '锅身', 51],
  [76, '内锅', 59],
  [88, '锅盖', 78],
  [100, '整机', 90],
]
// One sentence at a time. The number follows the bill of materials, not time.
const CUES: [number, string, string, number[]][] = [
  [0, '十组零件', '点播放或拖动进度条，看零件怎样装成电饭煲。', []],
  [3, '5　锅身组件', '正面看，锅身两边是直线。从上面看，锅口是个圆。', [5]],
  [7, '4　侧把手', '两个把手装在锅身两侧。换个方向看，还是同一对把手。', [4]],
  [14, '10　开关组件', '正面能看见按键和指示灯。从上面看，只露出凸起的边。', [10]],
  [23, '9　底座组件', '底下的脚撑起锅身，上面的支架托住发热盘。', [9]],
  [27, '6　发热盘', '剖开看像两块，从上面看是一整圈。中间的孔留给谁？', [6]],
  [34, '8　外弹簧', '弹簧下端抵在支架上，上端用来托住感温头。', [8]],
  [42, '7　中央温控器', '顶端叫感温头。它从圆孔里伸出来，比发热盘高一点。', [7]],
  [51, '5 ＋ 9　锅身与底座', '想象从中间切开锅身。刚才装好的发热盘藏在底部。', [5, 9]],
  [59, '3　内锅', '内锅落下时，先碰到感温头，还是发热盘？', [3]],
  [68, '3 ＋ 7　内锅与感温头', '先碰到感温头。看两边，锅底和发热盘还隔着一道缝。', [3, 7, 8]],
  [70, '8　外弹簧', '锅底压下感温头，弹簧缩短，下端仍抵在支架上。', [3, 7, 8]],
  [76, '3 ＋ 6　内锅与发热盘', '锅底贴住发热盘。上下拖动内锅，看弹簧怎么伸缩。', [3, 6]],
  [78, '1　锅盖提手', '提手固定在盖子上，中间留出的空隙刚好能伸进手指。', [1]],
  [83, '2　锅盖', '锅盖搭在内锅边沿。从上面看，提手旁的小孔用来排出蒸汽。', [1, 2]],
  [90, '同一台电饭煲', '想象沿两个 A 之间的橙线竖直切开，就得到剖视图。', []],
  [94, '4　同一对侧把手', '看橙色的把手。在哪幅图里能看到里面的螺钉？', [4]],
  [98, '4　同一对侧把手', '正面和上面能看清把手的外形，剖开看才能找到固定它的螺钉。', [4]],
]

// Keep manual scrubbing in drawing coordinates. Map only automatic playback
// to a reading clock, including when resuming halfway through a movement.
function cueAt(progress: number) {
  const next = CUES.findIndex(([at]) => at > progress)
  return (next < 0 ? CUES.length : next) - 1
}
function progressAtTime(elapsed: number) {
  const cue = Math.max(0, elapsed) / CUE_DURATION_MS
  const index = Math.floor(cue)
  if (index >= CUES.length) return 100
  const start = CUES[index][0]
  const end = CUES[index + 1]?.[0] ?? 100
  return start + (end - start) * (cue - index)
}
function timeAtProgress(progress: number) {
  const index = cueAt(progress)
  const start = CUES[index][0]
  const end = CUES[index + 1]?.[0] ?? 100
  return (index + (progress - start) / (end - start)) * CUE_DURATION_MS
}

// Chrome may suppress a synthetic click immediately after a drag on a touch screen.
// Use one activation per tap, retaining ordinary clicks for mouse and keyboard input.
export function handleDrawingButton(button: HTMLElement, action: () => void) {
  button.onpointerup = (e) => {
    if (e.pointerType !== 'touch' || !e.isPrimary) return
    if (button.contains(document.elementFromPoint(e.clientX, e.clientY))) action()
  }
  button.onclick = (e) => {
    if (e.pointerType !== 'touch') action()
  }
}

export function attachAssembly(sheet: SVGSVGElement) {
  const root = document.getElementById('motion')!
  const svg = document.querySelector<SVGSVGElement>('#moving-drawing')!
  const range = document.querySelector<HTMLInputElement>('#travel')!
  const play = document.querySelector<HTMLButtonElement>('#play-assembly')!
  const part = document.getElementById('motion-part')!
  const tip = document.getElementById('motion-tip')!
  const draw = createAssemblyScene(sheet, svg)
  let running = false
  let frame = 0
  let elapsed = 0
  let lastTick = 0
  // The slider follows the animation. Its input precision must never set the
  // distance a part is allowed to move between consecutive animation frames.
  let progress = 0
  let width = 0
  let height = 0
  let previous = 0
  let currentStop = -1
  const marks = STOPS.map(([at, label]) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'btn'
    button.textContent = label
    button.dataset.at = String(at)
    button.style.setProperty('--stop', 'calc(' + at + '% + ' + (10 - at * 0.2) + 'px)')
    handleDrawingButton(button, () => {
      pause()
      seek(at)
    })
    document.getElementById('assembly-stops')!.append(button)
    return button
  })
  function updateAction() {
    const ended = progress === 100
    const label = play.querySelector('span')!
    const next = running ? '暂停' : ended ? '重播' : '播放'
    if (label.textContent === next) return
    label.textContent = next
    play.querySelector('i')!.className =
      'bi bi-' + (running ? 'pause-fill' : ended ? 'arrow-clockwise' : 'play-fill')
  }
  function refresh() {
    const p = progress
    const [, name, caption, activeParts] = CUES[cueAt(p)]
    let message = caption
    if (p < previous && p >= 70 && p < 76) message = '提起内锅，弹簧伸长，感温头跟着锅底向上移动。'
    if (p < previous && p >= 59 && p < 68) message = '锅底离开了感温头，弹簧不再伸长。'
    if (previous === p && root.dataset.progress === range.value) message = tip.textContent!
    previous = p
    draw(p, activeParts, width, height)
    root.dataset.progress = range.value
    range.style.setProperty('--position', p + '%')
    if (part.textContent !== name || tip.textContent !== message) {
      part.textContent = name
      tip.textContent = message
      range.setAttribute('aria-valuetext', name + '，' + message)
    }
    const stop = STOPS.findIndex(([, , start], i) => p >= start && p < (STOPS[i + 1]?.[2] ?? 101))
    if (stop !== currentStop) {
      marks[currentStop]?.setAttribute('aria-current', 'false')
      marks[stop].setAttribute('aria-current', 'step')
      currentStop = stop
    }
    if (!running) updateAction()
  }
  function seek(p: number) {
    progress = Math.max(0, Math.min(100, p))
    range.value = String(progress)
    refresh()
  }
  function pause() {
    running = false
    cancelAnimationFrame(frame)
    updateAction()
  }
  function tick(now: number) {
    if (!running) return
    // A delayed browser frame should not skip over a visible part of the movement.
    elapsed += Math.min(50, Math.max(0, now - lastTick))
    lastTick = now
    seek(progressAtTime(elapsed))
    if (progress >= 100) pause()
    else frame = requestAnimationFrame(tick)
  }
  handleDrawingButton(play, () => {
    if (running) {
      pause()
      return
    }
    if (progress >= 100) seek(0)
    running = true
    updateAction()
    elapsed = timeAtProgress(progress)
    lastTick = performance.now()
    frame = requestAnimationFrame(tick)
  })
  range.onpointerdown = pause
  range.oninput = () => {
    pause()
    progress = range.valueAsNumber
    refresh()
  }
  // Preserve a tenth of a division for keyboard inspection with a continuous track.
  range.onkeydown = (e) => {
    const direction = ['ArrowLeft', 'ArrowDown'].includes(e.key)
      ? -1
      : ['ArrowRight', 'ArrowUp'].includes(e.key)
        ? 1
        : 0
    if (!direction) return
    e.preventDefault()
    pause()
    seek((Math.round(progress * 10) + direction) / 10)
  }
  // The whole drawing can be scrubbed. The inner pot also follows a vertical drag.
  let drag: { id: number; x: number; y: number; p: number; vertical: boolean | null } | undefined
  svg.onpointerdown = (e) => {
    if (drag || e.button !== 0) return
    pause()
    svg.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p: progress, vertical: null }
  }
  svg.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (drag.vertical === null) {
      if (Math.hypot(dx, dy) < 3) return
      drag.vertical = drag.p >= 59 && drag.p < 78 && Math.abs(dy) > Math.abs(dx)
    }
    if (drag.vertical) {
      // The pause at 68–70 is for reading during playback only.
      const start = Math.min(drag.p, 68) + Math.max(0, Math.min(76, drag.p) - 70)
      const travel = start + dy / 7
      seek(travel <= 68 ? Math.max(59, travel) : Math.min(76, travel + 2))
    } else seek(drag.p + (dx * 100) / width)
  }
  svg.onlostpointercapture = () => {
    drag = undefined
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  function resizeDrawing() {
    width = svg.clientWidth
    height = svg.clientHeight
    if (width && height) refresh()
  }
  new ResizeObserver(resizeDrawing).observe(svg)
  resizeDrawing()
  return { pause, refresh: resizeDrawing }
}
