import './motion.css'
import { createAssemblyScene } from './assembly-scene'

const DURATION_MS = 34000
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
  [3, '5　锅身组件', '同一个锅身，正面看像一只桶，从上面看是一个圆。', [5]],
  [7, '4　侧把手', '两个把手装在锅身两侧。换个方向看，还是同一对把手。', [4]],
  [14, '10　开关组件', '正面能看见按键和指示灯。从上面看，只露出凸起的边。', [10]],
  [23, '9　底座组件', '底下的脚撑起锅身，上面的支架托住发热盘。', [9]],
  [27, '6　发热盘', '剖开看像两块，从上面看是一整圈。中间的孔留给谁？', [6]],
  [34, '8　外弹簧', '弹簧下端抵在支架上，上端用来托住感温头。', [8]],
  [42, '7　中央温控器', '感温头从圆孔里露出来，比发热盘高一点。', [7]],
  [51, '5 ＋ 9　锅身与底座', '想象从中间切开锅身。刚才装好的发热盘藏在底部。', [5, 9]],
  [59, '3　内锅', '放下内锅时，锅底先碰到感温头，还是发热盘？', [3]],
  [67.8, '3 ＋ 7　内锅与感温头', '锅底先碰到感温头，和两旁的发热盘还隔着一道缝。', [3, 7, 8]],
  [70, '8　外弹簧', '锅底压下感温头，弹簧缩短，下端仍抵在支架上。', [3, 7, 8]],
  [75.7, '3 ＋ 6　内锅与发热盘', '锅底贴住发热盘，弹簧把感温头顶在锅底上。', [3, 6]],
  [78, '1　锅盖提手', '提手固定在盖子上，中间留出的空隙刚好能伸进手指。', [1]],
  [83, '2　锅盖', '锅盖搭在内锅边沿。从上面看，提手旁的小孔用来排出蒸汽。', [1, 2]],
  [90, '同一台电饭煲', '想象沿两个 A 之间的橙线竖直切开，就得到剖视图。', []],
  [94, '4　同一对侧把手', '看橙色的把手。在哪幅图里能看到里面的螺钉？', [4]],
  [98, '4　同一对侧把手', '正面和上面能看清把手的外形，剖开看才能找到固定它的螺钉。', [4]],
]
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
  let startTime = 0
  let previous = 0
  const marks = STOPS.map(([at, label]) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'btn'
    button.textContent = label
    button.dataset.at = String(at)
    button.style.setProperty('--stop', 'calc(' + at + '% + ' + (10 - at * 0.2) + 'px)')
    const jump = () => {
      pause()
      seek(at)
    }
    // Chrome can suppress the synthetic click just after a touch drag on the drawing.
    button.onpointerup = (e) => {
      if (e.pointerType !== 'touch') return
      if (button.contains(document.elementFromPoint(e.clientX, e.clientY))) jump()
    }
    button.onclick = (e) => {
      if (e.pointerType !== 'touch') jump()
    }
    document.getElementById('assembly-stops')!.append(button)
    return button
  })
  function updateAction() {
    const ended = range.valueAsNumber === 100
    play.querySelector('span')!.textContent = running ? '暂停' : ended ? '重播' : '播放'
    play.querySelector('i')!.className =
      'bi bi-' + (running ? 'pause-fill' : ended ? 'arrow-clockwise' : 'play-fill')
  }
  function refresh() {
    const p = range.valueAsNumber
    const [, name, caption, activeParts] = CUES.filter(([at]) => at <= p).at(-1)!
    let message = caption
    if (p < previous && p >= 70 && p < 75.7)
      message = '提起内锅，弹簧伸长，感温头跟着锅底向上移动。'
    if (p < previous && p >= 59 && p < 67.8) message = '锅底离开了感温头，弹簧不再伸长。'
    if (previous === p && root.dataset.progress === String(p)) message = tip.textContent!
    previous = p
    draw(p, activeParts)
    root.dataset.progress = String(p)
    range.style.setProperty('--position', p + '%')
    if (name !== part.textContent) part.textContent = name
    if (tip.textContent !== message) tip.textContent = message
    range.setAttribute('aria-valuetext', name + '，' + message)
    marks.forEach((button, i) => {
      const active = p >= STOPS[i][2] && p < (STOPS[i + 1]?.[2] ?? 101)
      button.setAttribute('aria-current', active ? 'step' : 'false')
    })
    if (!running) updateAction()
  }
  function seek(p: number) {
    range.value = String(p)
    refresh()
  }
  function pause() {
    running = false
    cancelAnimationFrame(frame)
    updateAction()
  }
  function tick(now: number) {
    if (!running) return
    seek(((now - startTime) * 100) / DURATION_MS)
    if (range.valueAsNumber >= 100) pause()
    else frame = requestAnimationFrame(tick)
  }
  play.onclick = () => {
    if (running) {
      pause()
      return
    }
    if (range.valueAsNumber >= 100) seek(0)
    running = true
    updateAction()
    startTime = performance.now() - (range.valueAsNumber * DURATION_MS) / 100
    frame = requestAnimationFrame(tick)
  }
  range.onpointerdown = pause
  range.oninput = () => {
    pause()
    refresh()
  }
  // The whole drawing can be scrubbed. The inner pot also follows a vertical drag.
  let drag: { id: number; x: number; y: number; p: number; vertical: boolean | null } | undefined
  svg.onpointerdown = (e) => {
    if (drag || e.button !== 0) return
    pause()
    svg.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p: range.valueAsNumber, vertical: null }
  }
  svg.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (drag.vertical === null) {
      if (Math.hypot(dx, dy) < 3) return
      drag.vertical = drag.p >= 59 && drag.p <= 77 && Math.abs(dy) > Math.abs(dx)
    }
    if (drag.vertical) seek(Math.max(59, Math.min(76, drag.p + dy / 7)))
    else seek(drag.p + (dx * 100) / svg.clientWidth)
  }
  svg.onlostpointercapture = () => {
    drag = undefined
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  new ResizeObserver(refresh).observe(svg)
  refresh()
  return { pause, refresh }
}
