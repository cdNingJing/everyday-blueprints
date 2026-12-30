import type { Scene } from '../src/plate'
import { ease, makeFace, red, setGroupPosition, tile } from './mechanism'

const blue = '#4485be'
const colors = [red, '#2d9581', '#ef9e41', blue]
const band = [-42, 0, 42]
const dot =
  '<circle r="6" fill="white" stroke="#152e42" stroke-width=".7"/><circle r="3.6" fill="#152e42"/>'

// The top and front views describe the same turn. Positive y points to the front.
// Orthographic widths of the red and blue strips are proportional to cos θ and sin θ.
function mountTurn(svg: SVGSVGElement) {
  const row = (color: string, tracked = false) =>
    band
      .map(
        (x) =>
          `<g transform="translate(${x} 0)">${tile(color)}${x === 0 && tracked ? dot : ''}</g>`,
      )
      .join('')
  const strips = colors
    .map(
      (color, i) =>
        `<g transform="rotate(${90 * i})">` +
        band
          .map(
            (x) =>
              `<rect x="${x - 20.3}" y="64" width="40.6" height="5.6" rx="1.25" fill="${color}" stroke="#1c3342" stroke-width=".55"/>`,
          )
          .join('') +
        '</g>',
    )
    .join('')
  svg.innerHTML = `
  <g id="overhead">
    <path d="M0 -94V94M-94 0H94" class="axis"/>
    <rect x="-63" y="-63" width="126" height="126" stroke="#7792a6" stroke-width=".5" stroke-dasharray="3 2"/>
    <g id="turning-layer">${makeFace('#fdfdfb')}${strips}<g transform="translate(42 0)">${dot}</g></g>
    <circle r="8" stroke="#839cab" stroke-width=".45"/><path d="M-11 0H11M0 -11V11" class="axis"/>
    <circle r="2" fill="#263d50"/>
    <path d="M48 0A48 48 0 0 1 0 48" stroke="#426b92" stroke-width=".85" stroke-dasharray="2 2"/>
    <g id="follow"><path d="M0 0L36 -14H66" stroke="#384f65" stroke-width=".52"/>
      <text x="66" y="-17" text-anchor="end">蓝白棱块</text></g>
    <text text-anchor="middle" y="-87" id="angle"/>
  </g>
  <g id="elevation">
    <g transform="translate(0 42)">${row(red)}</g>${row(red)}
    <g id="red-band">${row(red)}</g>
    <g id="blue-band">${row(blue, true)}</g>
    <path class="axis" d="M-99 -21H99"/>
    <path stroke="#31495a" stroke-width=".56" d="M70 -16H75V57H70M75 20H81"/>
    <text x="84" y="23" text-anchor="start">不动</text>
    <path d="M0 -82V-68" stroke="#3e627e" stroke-width=".5"/>
    <text x="0" y="-87" text-anchor="middle">只转最上层</text>
  </g>
  <g text-anchor="middle">
    <text id="overhead-title">俯视图 · 彩边表示侧面的颜色</text>
    <text id="elevation-title">正视图 · 看最上面一排</text>
  </g>`
  const select = (id: string) => svg.querySelector('#' + id)!
  const redBand = select('red-band'),
    blueBand = select('blue-band'),
    angle = select('angle')
  const layer = select('turning-layer'),
    line = select('follow').querySelector('path')!
  return (p: number, tall: boolean) => {
    const deg = 90 * (ease(p, 5, 43) - ease(p, 58, 96))
    const radians = (deg * Math.PI) / 180
    const c = Math.cos(radians),
      s = Math.sin(radians)
    setGroupPosition(select('overhead'), tall ? 150 : 125, tall ? 98 : 113, tall ? 0.92 : 1)
    setGroupPosition(select('elevation'), tall ? 150 : 367, tall ? 316 : 113, tall ? 0.92 : 1)
    setGroupPosition(select('overhead-title'), tall ? 150 : 125, tall ? 206 : 229)
    setGroupPosition(select('elevation-title'), tall ? 150 : 367, tall ? 416 : 229)
    layer.setAttribute('transform', 'rotate(' + deg + ')')
    angle.textContent = (p > 58 ? '回转 · ' : '顺时针 · ') + Math.round(deg) + '°'
    redBand.setAttribute('transform', `translate(${-63 * s} -42) scale(${c} 1)`)
    blueBand.setAttribute('transform', `translate(${63 * c} -42) scale(${s} 1)`)
    line.setAttribute('d', `M${42 * c + 5} ${42 * s - 3}L77 -17H117`)
    select('follow').querySelector('text')!.setAttribute('transform', 'translate(51 -3)')
  }
}
export const operation: Scene = {
  cues: [
    [0, '转动最上层', '找到俯视图右边带圆点的棱块。它的顶面是白色，右侧是蓝色。'],
    [5, '绕中心转动', '从上面看，四个角块和四个棱块一起绕中心转。'],
    [24, '转过半程', '从正面看，蓝色从右边转进来，红色从左边转出去。'],
    [43, '转过 90°', '圆点到了正面。顶面还是白色，正面最上排已经换成蓝色。'],
    [58, '反向转回', '跟着圆点往回看，蓝色的一排慢慢回到右侧。'],
    [96, '回到起点', '中心块的位置没变，周围八块都回到了原位。'],
  ],
  stops: [
    [0, '起点'],
    [24, '半程'],
    [48, '对齐'],
    [76, '转回'],
    [100, '复位'],
  ],
  mount: mountTurn,
}
