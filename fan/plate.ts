import type { Plate } from '../src/plate'
import cover from './cover.svg?raw'
import { section } from './section'

const parts = [
  '前网罩',
  '叶帽',
  '扇叶',
  '网罩锁母',
  '后网罩',
  '电机与转轴',
  '机壳与摇头钮',
  '支柱',
  '底座与调速钮',
]

type Mode = 'assembly' | 'drawing' | 'operation'
type Point = [number, number]

// Position of each leader end, expressed in the section's own coordinates.
const joints: Point[] = [
  [-31, -51],
  [-24, 8],
  [-3, -71],
  [21, 16],
  [28, -62],
  [63, -17],
  [95, -41],
  [57, 75],
  [-2, 142],
]

const unpacked: Point[] = [
  [-159, 0],
  [-128, 0],
  [-112, 0],
  [-95, 0],
  [-53, 0],
  [0, 0],
  [73, 0],
  [0, 28],
  [0, 46],
]

const intervals: Point[] = [
  [84, 98],
  [73, 83],
  [59, 72],
  [47, 58],
  [34, 46],
  [0, 0],
  [21, 33],
  [12, 20],
  [1, 11],
]

function ease(p: number, start: number, end: number) {
  if (end <= start) return 1
  const t = Math.min(1, Math.max(0, (p - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

// Integrate a piecewise linear speed profile so that dragging backwards is reversible.
function travel(p: number, start: number, end: number) {
  const dt = Math.max(0, p - start)
  const duration = end - start
  return dt < duration ? (0.5 * dt * dt) / duration : dt - 0.5 * duration
}

const airflow = [1, -1]
  .map(
    (sign) => `
  <g transform="scale(1 ${sign})">
    ${[0, 1, 2, 3]
      .map((i) => {
        const h = 34 + i * 15
        const outlet = h + i * 9 - 10
        const path = `M159 ${h + 21} Q64 ${h - 4} 0 ${h} T-158 ${outlet}`
        return `<path d="${path}" stroke-width=".6" opacity=".4"/>
      <path d="M-151 ${outlet - 4}L-158 ${outlet}L-151 ${outlet + 4}" stroke-width="1.45"/>
      <path d="${path}" stroke-width="1.6" stroke-dasharray="11 42"/>`
      })
      .join('')}
  </g>`,
  )
  .join('')

function mountFan(svg: SVGSVGElement, mode: Mode) {
  const assembling = mode === 'assembly'
  const running = mode === 'operation'
  const drawing = mode === 'drawing'
  const labels = parts
    .map(
      (_, i) => `
    <g data-part="${i + 1}" class="fan-callout">
      <path stroke="#597475" stroke-width=".55"/>
      <circle r="1.9" stroke="white" stroke-width=".7" fill="#bb581f"/>
      <text text-anchor="middle" dominant-baseline="central">${i + 1}${drawing ? ' ' + parts[i] : ''}</text>
    </g>`,
    )
    .join('')
  svg.innerHTML = `
    <g id="fan-side">
      <path id="fan-axis" stroke="#7c9297" stroke-width=".63" stroke-dasharray="12 3 2 3"/>
      ${running ? `<g id="fan-air" stroke="#108988" stroke-linecap="round">${airflow}</g>` : ''}
      ${section}
      ${
        running
          ? `
        <g id="fan-drive" stroke="#d0712a" stroke-width="2.9" stroke-linecap="round">
          <path d="M-15 0H88"/>
          <circle r="10" stroke-width=".8" cx="10" stroke-dasharray="2 2"/>
        </g>`
          : ''
      }
    </g>
    <g id="fan-face">
      ${cover.replace('<svg ', '<svg x="-220" y="-105" ')}
      ${
        running
          ? `
        <g id="fan-turn" stroke="#c86123" stroke-width="1.6">
          <path d="M-76 -76 A107.5 107.5 0 0 1 76 -76"/>
          <path d="M68 -78L76 -76L74 -84" stroke-linejoin="round"/>
          <circle id="fan-spot" cx="23" cy="-65" r="4" stroke="white" fill="#d07235"/>
        </g>`
          : ''
      }
    </g>
    ${
      running
        ? `
      <text id="fan-inlet" text-anchor="middle">进风</text>
      <text id="fan-outlet" text-anchor="middle">出风</text>`
        : labels
    }
    <text id="fan-side-caption" text-anchor="middle">${running ? '侧剖面 · 气流方向' : '侧剖面'}</text>
    <text id="fan-face-caption" text-anchor="middle">${running ? '正面 · 扇叶转动' : '正面'}</text>`

  const get = (selector: string) => svg.querySelector<SVGElement>(selector)!
  const side = get('#fan-side')
  const face = get('#fan-face')
  const sideParts = parts.map((_, i) => get(`#fan-side [data-part="${i + 1}"]`))
  const faceParts = parts.map((_, i) => get(`#fan-face [data-part="${i + 1}"]`))
  const leaders = [...svg.querySelectorAll<SVGElement>('.fan-callout')].map((group) => ({
    group,
    dot: group.querySelector('circle')!,
    line: group.querySelector('path')!,
    text: group.querySelector('text')!,
  }))
  const air = get('#fan-air')
  const drive = get('#fan-drive')
  const turn = get('#fan-turn')
  const spot = get('#fan-spot')
  const dial = get('#fan-dial')
  const transform = (node: Element, x: number, y: number, scale = 1) =>
    node.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`)

  return (p: number, tall: boolean) => {
    const center = tall ? 150 : 132
    const faceX = tall ? 150 : 375
    const faceY = tall ? 294 : 94
    const sideY = tall ? 81 : 94
    // Keep the outer grille in frame until the final stroke closes the gap.
    const close = assembling ? ease(p, 84, 98) : 1
    const settle = assembling ? ease(p, 18, 60) : 1
    const scale = tall ? 0.55 + 0.11 * settle + 0.04 * close : 0.61 + 0.07 * settle + 0.12 * close
    const sideX =
      center - (running ? 0 : 34 * close * scale) + (tall ? 0 : 14 * settle * (1 - close))
    transform(face, faceX, faceY, tall ? 0.699 : 0.8)
    transform(side, sideX, sideY, scale)
    transform(get('#fan-side-caption'), center, tall ? 207 : 233)
    transform(get('#fan-face-caption'), faceX, tall ? 419 : 233)
    const axisSize = 124 + (1 - close) * 83
    get('#fan-axis').setAttribute('d', `M${-axisSize} 0H${axisSize}`)

    if (running) {
      const speed = travel(p, 6, 25) + 0.8 * travel(p, 49, 63) - 1.8 * travel(p, 79, 100)
      const power = ease(p, 5, 16) * (1 - ease(p, 77, 82))
      const wind = ease(p, 13, 30) * (1 - ease(p, 80, 100))
      const angle = 16 * speed
      faceParts[2].setAttribute('transform', `rotate(${angle})`)
      spot.setAttribute('transform', `rotate(${angle})`)
      const setting = 55 * ease(p, 0, 6) + 70 * ease(p, 48, 51) - 125 * ease(p, 74, 79)
      dial.setAttribute('transform', `rotate(${setting} 0 144)`)
      air.setAttribute('stroke-dashoffset', String(-speed * 6))
      air.setAttribute('opacity', String(wind))
      drive.setAttribute('opacity', String(power))
      turn.setAttribute('opacity', String(ease(p, 7, 18) * (1 - ease(p, 89, 100))))
      transform(get('#fan-inlet'), sideX + 143 * scale, sideY - 7)
      transform(get('#fan-outlet'), sideX - 132 * scale, sideY - 7)
      return
    }

    const left = center - (tall ? 106 : 92)
    const right = center + (tall ? 100 : 101)
    const fixed: Point[] = [
      [left, sideY - 26],
      [left, sideY + 16],
      [left, sideY - 62],
      [left, sideY + 50],
      [right, sideY - 66],
      [right, sideY + 22],
      [right, sideY - 30],
      [right, sideY + 55],
      [left, sideY + 102],
    ]
    const spread: Point[] = [
      [-189, -113],
      [-146, 60],
      [-108, -120],
      [-73, 83],
      [-23, -119],
      [54, -81],
      [174, -92],
      [121, 106],
      [-58, 172],
    ]
    leaders.forEach(({ group, dot, line, text }, i) => {
      const [start, end] = intervals[i]
      const seated = assembling ? ease(p, start, end) : 1
      const dx = unpacked[i][0] * (1 - seated)
      const dy =
        i === 8 && assembling
          ? 18 * (1 - seated) + 28 * (1 - ease(p, ...intervals[7]))
          : unpacked[i][1] * (1 - seated)
      const selected = assembling && p >= start - 1 && p < end
      if (assembling) {
        transform(sideParts[i], dx, dy)
        sideParts[i].setAttribute('stroke', selected ? '#bf591d' : '#20353d')
        faceParts[i].setAttribute('opacity', String(0.36 + 0.64 * seated))
        faceParts[i].setAttribute('stroke', selected ? '#bf591d' : '#20353d')
        group.setAttribute('opacity', String(1 - ease(p, 7, 13)))
        dot.setAttribute('fill', selected ? '#ba4b13' : '#527679')
      }
      const x = sideX + (joints[i][0] + dx) * scale
      const y = sideY + (joints[i][1] + dy) * scale
      const [labelX, labelY] = drawing
        ? fixed[i]
        : [center + spread[i][0] * scale, sideY + spread[i][1] * scale]
      const distance = drawing ? (tall ? 6 : 4.3) * (parts[i].length + 1.7) : 0
      const sign = labelX < center ? 1 : -1
      const endpoint = labelX + sign * distance
      const mid = endpoint + sign * 9
      transform(text, labelX, labelY)
      transform(dot, x, y)
      line.setAttribute(
        'd',
        drawing
          ? `M${x} ${y} L${mid} ${labelY}H${endpoint}`
          : `M${x} ${y} L${labelX} ${labelY + (labelY < y ? 8 : -8)}`,
      )
    })
  }
}

export const plate: Plate = {
  title: '电风扇',
  parts,
  notes: [
    '细密的网丝挡在扇叶前面，空气可以从网孔中通过。',
    '叶帽紧贴扇叶中心，挡住扇叶，防止它沿轴向前滑出。',
    '扇叶中心的槽扣住轴上的小横销，转轴转动时，四片叶片一起转动。',
    '网罩锁母压紧后网罩。转轴穿过锁母中央的孔，仍能自由转动。',
    '后网罩扣住前网罩，中心固定在机壳前端，与扇叶留有间隙。',
    '电机中间的转子与细长的转轴连成一体，转轴把转动传给扇叶。',
    '机壳包住电机，顶部的摇头钮控制机头是否左右摆动。',
    '支柱托住机头，顶端的圆轴让机头可以上下调整角度。',
    '宽底座支撑整台风扇。前面的旋钮用来开关风扇和调节风速。',
  ],
  scenes: {
    assembly: {
      cues: [
        [0, '09 底座与调速钮', '从侧面看，宽底座托住整台风扇，旋钮朝前。'],
        [11, '08 支柱', '支柱连接底座和机头，顶部的圆轴让机头可以俯仰。'],
        [20, '06 电机与转轴 · 07 机壳与摇头钮', '电机藏在机壳内，细长的转轴从前端伸出。'],
        [33, '05 后网罩', '后网罩的中心孔套在电机前端的固定套筒上。'],
        [46, '04 网罩锁母', '锁母压紧后网罩，中心的转轴仍然可以转动。'],
        [58, '03 扇叶', '扇叶中心的槽扣住轴上的小横销，转轴就能带动扇叶。'],
        [72, '02 叶帽', '叶帽压住扇叶中心，防止它沿着转轴滑出。'],
        [83, '01 前网罩', '前后网罩在外沿扣合，扇叶与网罩之间留有空隙。'],
        [98, '装配完成', '对照侧剖面和正面，看看转轴穿过了哪些固定件。'],
      ],
      stops: [
        [0, '底座'],
        [20, '机头'],
        [33, '后网'],
        [58, '扇叶'],
        [83, '前网'],
        [100, '整机'],
      ],
      mount: (svg) => mountFan(svg, 'assembly'),
    },
    drawing: {
      cues: [[0, '四叶台扇', '正面能看清扇叶和网罩，侧剖面能看清转轴穿过的位置。']],
      stops: [],
      mount: (svg) => mountFan(svg, 'drawing'),
    },
    operation: {
      cues: [
        [0, '旋钮接通电源', '看底座上的旋钮，转到送风挡后电机开始工作。'],
        [6, '转轴带动扇叶', '跟着橙色标记看，扇叶绕中心转动，网罩保持不动。'],
        [23, '空气从后方进入', '倾斜的叶片推动空气向前，后面的空气不断补进来。'],
        [48, '调高风速', '扇叶转得更快，流过网罩的空气也随之加快。'],
        [74, '关闭电源', '电机停止驱动，扇叶靠惯性继续转动，逐渐慢下来。'],
        [100, '扇叶停稳', '空气阻力和轴承摩擦让扇叶停下，送风也随之停止。'],
      ],
      stops: [
        [0, '开机'],
        [23, '送风'],
        [48, '加速'],
        [74, '断电'],
        [100, '停稳'],
      ],
      mount: (svg) => mountFan(svg, 'operation'),
    },
  },
}
