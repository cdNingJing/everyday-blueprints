import {
  heightScale,
  lidHeight,
  slope,
  lid,
  mouseBase,
  mouseLayer,
  mousePoint,
  rubberWheel,
} from './outline'
import { callout } from '../src/drawing-ink'

type Plan = (...ids: number[]) => string

const travel = 38
function placement(tall: boolean, gap: number) {
  const k = (tall ? 1.85 : 2.12) - gap * 0.36
  return { k, x: tall ? 150 : 371, y: (tall ? 308 : 106) + k * (9 + 19 * gap) }
}

// Decompose the projection into a rotation and a shear. Direct interpolation
// of the four matrix entries would shrink the cover halfway through the turn.
export function projectCover(tall: boolean, t: number, scale: number) {
  const { x, y, k } = placement(tall, 1)
  const [a, b] = mousePoint(1, 0, 0)
  const [c, d] = mousePoint(0, 1, slope)
  const width = Math.hypot(a, b)
  const angle = (Math.atan2(b, a) * 180) / Math.PI
  const shear = (a * c + b * d) / width
  const height = (a * d - b * c) / width
  const startX = tall ? 250 : 450
  const startY = tall ? 308 : 111
  const endY = y - k * (travel + lidHeight * heightScale)
  const sx = scale * (1 - t) + t * k * width
  const sy = scale * (1 - t) + t * k * height
  return `translate(${startX + (x - startX) * t} ${startY + (endY - startY) * t}) rotate(${angle * t}) matrix(${sx} 0 ${shear * k * t} ${sy} 0 0)`
}

function posts() {
  return [-15, 15]
    .map((x) => {
      const [a, b] = mousePoint(x, -35, 15.7)
      return `<path d="M${a - 1.45} ${b - 2}v4q1.45 1.3 2.9 0v-4" fill="#c4d1d2" stroke="#1b3644" stroke-width=".45"/>`
    })
    .join('')
}

// Only the skin moves. The battery, wheel and switch buttons stay in the case.
// The two contact axes end at the undersides of the descending push posts.
export function mountClosure(group: SVGGElement, plan: Plan) {
  const axes = [-15, 15]
    .map((x) => {
      const [a, b] = mousePoint(x, -35, 16.2 - 35 * slope)
      return `<path transform="translate(${a} ${b})" d="M0 0V-38"/>`
    })
    .join('')
  group.innerHTML =
    mouseBase() +
    mouseLayer(16.25, plan(4, 7, 8, 9, 10, 13, 14, 16, 17), true) +
    mouseLayer(16.5, plan(21, 19, 18, 20), true) +
    rubberWheel() +
    `<g class="post-lines" stroke="#ad5525" stroke-width=".6" stroke-dasharray="2 1.5">${axes}</g>
   <g class="upper-cover">${posts()}${lid()}</g>
   <g class="through-slot"></g>`
  const cover = group.querySelector('.upper-cover')!
  const guides = group.querySelector('.post-lines')!
  const wheel = group.querySelector('.through-slot')!
  return (gap: number, tall: boolean) => {
    const { x, y, k } = placement(tall, gap)
    group.setAttribute('transform', `translate(${x} ${y}) scale(${k})`)
    cover.setAttribute('transform', `translate(0 ${-gap * travel})`)
    for (const axis of guides.children) axis.setAttribute('d', `M0 0V${-gap * travel}`)
    wheel.innerHTML = rubberWheel((gap * travel) / heightScale)
  }
}

export function closureLabels(x: number, y: number, k: number, tall: boolean) {
  const margin = tall ? 134 : 113
  const tag = (a: number, b: number, v: number, name: string, right = false) =>
    callout(
      [x + a * k, y + b * k],
      x + (right ? margin : -margin),
      y + v,
      name,
      right ? 'end' : 'start',
      false,
      { clearance: 11 },
    )
  return (
    tag(-15, -35, -75, '7 左微动') +
    tag(15, -35, -75, '9 右微动', true) +
    tag(-7, 23, 58, '18 电池') +
    tag(11, 27, 64, '20 接收器', true)
  )
}
