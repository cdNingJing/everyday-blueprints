import { callout, label } from '../src/drawing-ink'
import { lineArt as d, smooth } from '../src/plate-views'
import { section, stack } from './art'
import type { Scene } from '../src/plate'

const heat = '#d45e25'
// This is the steam switch, not the separate over-temperature limiter.
// The insulated pin transfers motion while keeping vapor off the contacts.
function detail() {
  return (
    d('M-59-52H-12V-63H-7V-47H-54V-10H-59ZM7-63H12V-52H59V-13H54V-47H7Z', '#d8e6e7') +
    d('M-54-47H54V-12H-54Z', '#f2f8f8', 0.4) +
    d('M-56-11H-48V-17H-39V-10H-34V-4H-56ZM56-11H48V-17H39V-10H34V-4H56Z', '#aec0c2') +
    d('M-52 11H-42V34H-52V40H-59V11ZM30 8H56V14H30Z', '#aebec6') +
    d('M32 14H42V18H32Z', '#e3aa6f') +
    '<g id="contact-arm">' +
    d('M-47 22H46V26H-47Z', '#dea56d') +
    d('M32 18H42V22H32Z', '#c47c43') +
    '</g>' +
    d('M-11 4H-5V15H-11ZM11 4H5V15H11Z', '#bdccd0') +
    '<path id="disc" fill="#e8a969" stroke="#203949" stroke-width=".97"/>' +
    '<g id="pin">' +
    d('M-4-11H4V-7H2.5V22H-2.5V-7H-4Z', '#ebece4') +
    '</g>' +
    '<g id="vapor-detail" stroke="#267b92" fill="none" stroke-width="1.65" stroke-dasharray="4 4"><path d="M0-62V-32Q0-28-6-25L-25-20M0-32Q0-28 6-25L25-20"/></g>' +
    d('M-47 27H-52V44H57V22H52V38H-52V32H-47Z', '#dae3e4', 0.65) +
    '<path id="contact-glow" d="M-47 24H37V11H55" fill="none" stroke="#c24e1c" stroke-width="2"/>'
  )
}
function kettle() {
  const bubbles = Array.from(
    { length: 28 },
    (_, i) =>
      `<circle r="${0.7 + (i % 4) * 0.5}" stroke-width=".73" stroke="#438c9b" fill="#f8ffff"/>`,
  ).join('')
  return (
    section[1] +
    d('M-51-23Q-27-25 1-23T51-23L54 39H-54Z', '#c4e5eb', 0.74, '#367b89') +
    '<g id="bubbles">' +
    bubbles +
    '</g>' +
    '<g id="heat-flow">' +
    [-29, 0, 23].map((x) => d(`M${x} 36q-4-6 0-12t0-10`, 'none', 1.55, heat)).join('') +
    '</g>' +
    stack
      .filter((id) => id !== 1)
      .map((id) => `<g id="work-${id}">${section[id]}</g>`)
      .join('') +
    '<path id="heater" stroke="#d34c19" stroke-width="3.3" d="M-32 50H-26M26 50H32M-36 43H37"/>' +
    '<defs><mask id="travel-mask" maskUnits="userSpaceOnUse" x="-45" y="-54" width="105" height="115"><path id="steam-front" pathLength="100" d="M-30-25C-20-38 1-45 36-45H41Q44-45 44-42V52" fill="none" stroke="white" stroke-width="7"/></mask></defs><path mask="url(#travel-mask)" id="steam" fill="none" stroke="#267b92" stroke-width="2.25" stroke-dasharray="4 3" d="M-30-25C-20-38 1-45 36-45H41Q44-45 44-42V52"/>' +
    '<circle cx="44" cy="57" r="12" stroke="#be5824" stroke-width="1.1" stroke-dasharray="3 1.8" fill="none"/>'
  )
}
export const mountOperation: Scene['mount'] = (svg) => {
  svg.innerHTML =
    '<g id="vessel">' + kettle() + '</g><g id="thermostat">' + detail() + '</g><g id="captions"/>'
  const get = (id: string) => svg.querySelector('#' + id)!
  const bubbles = [...get('bubbles').children]
  const set = (id: string, key: string, value: number | string) =>
    get(id).setAttribute(key, String(value))
  const fade = (id: string, value: number) => set(id, 'opacity', value)
  let last: boolean | undefined
  return (p, tall) => {
    if (last !== tall) {
      last = tall
      const x = tall ? 134 : 107,
        y = tall ? 101 : 105,
        k = tall ? 1.04 : 1.09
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
        mark(0, -41, l, -67, '蒸汽入口') +
        mark(29, -12, r, -46, '双金属片', true) +
        mark(-1, 10, l, 2, '绝缘推杆') +
        mark(37, 18, r, 44, '触点', true) +
        label(x + 10, tall ? 219 : 227, '水壶纵剖') +
        label(bx, tall ? 416 : 227, '壶底的蒸汽开关 · 放大')
    }
    const on = smooth(p, 4, 10),
      trip = smooth(p, 76, 78)
    const closed = on * (1 - trip)
    const watts = smooth(p, 10, 13) * (1 - trip)
    const boil = smooth(p, 24, 49) * (1 - smooth(p, 78, 98))
    const steam = smooth(p, 46, 65)
    const cooling = 1 - smooth(p, 80, 100)
    svg.dataset.switch = closed > 0.98 ? 'closed' : 'open'
    set('work-9', 'transform', `rotate(${closed * 12} 49 57)`)
    set('contact-arm', 'transform', `rotate(${(1 - closed) * 7.2} -47 24)`)
    set('pin', 'transform', `translate(0 ${trip * 6})`)
    const arch = -17 + 12 * trip
    set('disc', 'd', `M-40-11Q0 ${arch} 40-11V-8Q0 ${arch + 3}-40-8Z`)
    fade('contact-glow', closed > 0.98 ? 1 : 0)
    fade('heater', closed > 0.98 ? watts : 0)
    fade('heat-flow', watts * 0.88)
    set('heat-flow', 'transform', `translate(0 ${-3 * Math.sin(p * 0.73)})`)
    fade('steam', Math.min(1, steam * 5) * cooling)
    set('steam', 'pathLength', 100)
    set('steam', 'stroke-dashoffset', -p * 1.9)
    set('steam', 'stroke-dasharray', '2.5 2')
    // A reveal mask follows the first front of vapor before the switch heats.
    set('steam-front', 'stroke-dasharray', `${steam * 100} 101`)
    fade('vapor-detail', smooth(p, 63, 69) * cooling)
    set('vapor-detail', 'stroke-dashoffset', -p * 1.6)
    bubbles.forEach((el, i) => {
      const t = (p * (0.016 + (i % 5) * 0.003) + i * 0.273) % 1
      el.setAttribute('cx', String(-45 + ((i * 23) % 82) + Math.sin(i + 9 * t) * 1.7))
      el.setAttribute('cy', String(36 - 57 * t * boil))
      el.setAttribute('opacity', String(boil * Math.sin(t * Math.PI)))
    })
  }
}
