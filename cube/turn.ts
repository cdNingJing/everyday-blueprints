import type { Scene } from '../src/plate'
import { ease, makeFace, red, setGroupPosition } from './mechanism'
import { axonDefs, turnCube } from './axon'

const blue = '#4485be'
const colors = [red, '#2d9581', '#ef9e41', blue]
const band = [-42, 0, 42]
const dot =
  '<circle r="6" fill="white" stroke="#152e42" stroke-width=".7"/><circle r="3.6" fill="#152e42"/>'

// Both views use the same angle and track the same blue-white edge.
function mountTurn(svg: SVGSVGElement) {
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
  svg.innerHTML =
    axonDefs() +
    `
  <g id="overhead">
    <path d="M0 -94V94M-94 0H94" class="axis"/>
    <rect x="-63" y="-63" width="126" height="126" stroke="#7792a6" stroke-width=".5" stroke-dasharray="3 2"/>
    <g id="turning-layer">${makeFace('#fdfdfb')}${strips}<g transform="translate(42 0)">${dot}</g></g>
    <circle r="8" stroke="#839cab" stroke-width=".45"/><path d="M-11 0H11M0 -11V11" class="axis"/>
    <circle r="2" fill="#263d50"/>
    <path d="M42 0A42 42 0 0 1 0 42" stroke="#426b92" stroke-width=".85" stroke-dasharray="2 2"/>
    <g id="follow"><path d="M0 0L36 -14H66" stroke="#384f65" stroke-width=".52"/>
      <text x="117" y="81" text-anchor="end">蓝白棱块</text></g>
    <text text-anchor="start" x="-115" y="-84" id="angle"/>
  </g>
  <g id="elevation"></g>
    <g text-anchor="middle">
      <text id="overhead-title">俯视图 · 追踪蓝白棱块</text>
      <text id="elevation-title">轴测图 · 只转最上层</text>
    </g>`
  const select = (id: string) => svg.querySelector<SVGElement>('#' + id)!
  const turn = turnCube(select('elevation'))
  const angle = select('angle')
  const layer = select('turning-layer'),
    line = select('follow').querySelector('path')!
  return (p: number, tall: boolean) => {
    const deg = 90 * (ease(p, 5, 43) - ease(p, 58, 96))
    const radians = (deg * Math.PI) / 180
    const c = deg === 90 ? 0 : Math.cos(radians),
      s = Math.sin(radians)
    setGroupPosition(select('overhead'), tall ? 150 : 125, tall ? 99 : 113, tall ? 0.92 : 1)
    setGroupPosition(select('elevation'), tall ? 150 : 372, tall ? 312 : 111, tall ? 0.92 : 1.04)
    setGroupPosition(select('overhead-title'), tall ? 150 : 125, tall ? 206 : 229)
    setGroupPosition(select('elevation-title'), tall ? 150 : 367, tall ? 416 : 229)
    layer.setAttribute('transform', 'rotate(' + deg + ')')
    angle.textContent = (p > 58 ? '回转 · ' : '顺时针 · ') + Math.round(deg) + '°'
    turn(deg)
    line.setAttribute('d', `M${42 * c + 4} ${42 * s + 5}L75 84H117`)
  }
}
export const operation: Scene = {
  cues: [
    [0, '转动最上层', '两幅图里的圆点标着同一块棱块。它的顶面是白色，右侧是蓝色。'],
    [5, '绕中心转动', '从上面看，四个角块和四个棱块一起绕中心转。'],
    [24, '转过半程', '从上面看，圆点沿着弧线走。对照立体图，下面两层没有动。'],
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
