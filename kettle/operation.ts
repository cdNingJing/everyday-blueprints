import { callout, label } from '../src/drawing-ink'
import { smooth } from '../src/plate-views'
import { section, stack } from './art'
import { finishes } from './solid'
import { switchDetail, mountSwitch } from './switch'
import { waterLayer, steamLayer, mountWater } from './water'
import type { Scene } from '../src/plate'

function kettle() {
  return (
    section[1] +
    waterLayer +
    stack
      .filter((id) => id !== 1)
      .map((id) => `<g id="work-${id}">${section[id]}</g>`)
      .join('') +
    '<g id="heater" fill="#cf5e23"><path d="M-46 42H38" stroke="#d78042" stroke-width=".86"/>' +
    '<circle cx="-29" cy="50" r="1.65"/><circle cx="29" cy="50" r="1.65"/></g>' +
    steamLayer +
    '<circle cx="44" cy="57" r="11.6" stroke="#ae643f" stroke-width=".61" fill="none"/>'
  )
}
export const mountOperation: Scene['mount'] = (svg) => {
  svg.innerHTML =
    finishes +
    '<g id="vessel">' +
    kettle() +
    '</g><g id="thermostat">' +
    switchDetail() +
    '</g><g id="captions"/>'
  const get = (id: string) => svg.querySelector('#' + id)!
  const paintSwitch = mountSwitch(svg),
    paintWater = mountWater(svg)
  const set = (id: string, key: string, value: number | string) =>
    get(id).setAttribute(key, String(value))
  const fade = (id: string, value: number) => set(id, 'opacity', value)
  let last: boolean | undefined
  return (p, tall) => {
    if (last !== tall) {
      last = tall
      const x = tall ? 134 : 107,
        y = tall ? 101 : 105,
        k = tall ? 1.04 : 1.1
      const bx = tall ? 150 : 373,
        by = tall ? 330 : 113,
        bk = tall ? 1.12 : 1.25
      set('vessel', 'transform', `translate(${x} ${y}) scale(${k})`)
      set('thermostat', 'transform', `translate(${bx} ${by}) scale(${bk})`)
      const mark = (u: number, v: number, tx: number, ty: number, name: string, right = false) =>
        callout([bx + u * bk, by + v * bk], tx, by + ty, name, right ? 'end' : 'start', false, {
          clearance: 11,
        })
      const l = tall ? 9 : 254,
        r = tall ? 291 : 492
      get('captions').innerHTML =
        callout([x + 44 * k, y - 25 * k], tall ? 290 : 231, 28, '导汽管', 'end') +
        callout([x - 29 * k, y + 50 * k], 9, 174, '发热管', 'start') +
        mark(0, -50, l, -67, '蒸汽入口') +
        mark(29, -10, r, -46, '双金属片', true) +
        mark(0, 9, l, 2, '绝缘推杆') +
        mark(39, 16, r, 44, '触点', true) +
        label(x + 10, tall ? 219 : 227, '水壶纵剖') +
        label(bx, tall ? 416 : 227, '蒸汽开关 · 放大剖面')
    }
    const on = smooth(p, 4, 10),
      trip = smooth(p, 76, 78)
    const closed = on * (1 - trip)
    const watts = smooth(p, 10, 13) * (1 - trip)

    svg.dataset.switch = closed > 0.98 ? 'closed' : 'open'
    set('work-9', 'transform', `rotate(${closed * 12} 49 57)`)
    set('mini-disc', 'd', `M36 56Q44 ${52 + 8 * trip} 51 56`)
    fade('heater', closed > 0.98 ? watts : 0)
    paintWater(p, watts)
    paintSwitch(p, closed, trip, smooth(p, 63, 69) * (1 - smooth(p, 80, 100)))
  }
}
