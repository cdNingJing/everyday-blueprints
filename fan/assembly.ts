import { callout, drawAssembly, label } from './product'
import { driveCut } from './section'
import { ease } from './projection'

// This is a second drawing of the joint, with deliberately exaggerated gaps.
// All offsets use the same seating stages as the full assembly.
export function mountAssembly(svg: SVGSVGElement) {
  svg.innerHTML = `<g class="assembly-view"></g><g class="shaft-inspection">
  <g class="drive-cut">${driveCut}</g><g class="joint-notes"></g></g>`
  const main = svg.querySelector('.assembly-view')!,
    joint = svg.querySelector('.shaft-inspection')!
  const cut = joint.querySelector('.drive-cut')!,
    notes = joint.querySelector('.joint-notes')!
  const pieces = [2, 3, 4, 5].map((n) => cut.querySelector(`[data-part="${n}"]`)!)
  return (p: number, tall: boolean) => {
    main.innerHTML = drawAssembly(p, tall)
    const opacity = tall ? 1 : ease(p, 18, 30) * (1 - ease(p, 76, 84))
    joint.setAttribute('opacity', String(opacity))
    if (!opacity) return
    const cap = -135 * (1 - ease(p, 64, 75)),
      hub = -97 * (1 - ease(p, 49, 64))
    const lock = -64 * (1 - ease(p, 36, 46)),
      rear = -31 * (1 - ease(p, 21, 36))
    const offsets = [cap, hub, lock, rear]
    pieces.forEach((piece, i) => piece.setAttribute('transform', 'translate(' + offsets[i] + ' 0)'))
    const k = (tall ? 253 : 122) / (191 - cap)
    const x = (tall ? 150 : 197) - (51 + cap / 2) * k,
      y = tall ? 311 : 202
    cut.setAttribute('transform', `translate(${x} ${y}) scale(${k})`)
    if (!tall) {
      notes.innerHTML = label(197, 237, '轴端剖面 · 放大间隙')
      return
    }
    notes.innerHTML =
      label(150, 210, '轴端剖面 · 放大间隙') +
      callout([x + (cap - 35) * k, y + 11 * k], 13, 392, '2 风叶锁母', 'start', p >= 64 && p < 78) +
      callout([x + (hub - 14) * k, y - 21 * k], 15, 245, '3 叶毂', 'start', p >= 49 && p < 64) +
      callout(
        [x + (lock + 34) * k, y - 17 * k],
        133,
        236,
        '4 网罩锁母',
        'middle',
        p >= 36 && p < 49,
      ) +
      callout([x + 12 * k, y + 9 * k], 148, 407, '6 横销', 'middle', p >= 49 && p < 64) +
      callout([x + 99 * k, y + 12 * k], 283, 395, '11 转子', 'end') +
      callout([x + 103 * k, y - 30 * k], 284, 238, '10 定子绕组', 'end')
  }
}
