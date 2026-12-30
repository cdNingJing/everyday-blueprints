import type { Plate } from '../src/plate'
import { defs, ease, makeFace, mechanism, red, setGroupPosition } from './mechanism'
import { operation } from './turn'

const parts = ['六向轴架', '中心块', '弹簧', '调节螺钉', '中心盖', '棱块', '角块']
const counts = [1, 6, 6, 6, 6, 12, 8]

function mountAssembly(svg: SVGSVGElement, sheet: boolean) {
  const call = (id: number, x: number, y: number) => `<g class="part-tag" data-part="${id}">
    <path stroke="#4e6877" stroke-width=".5"/><circle r="1.35" fill="#234353"/>
    <text x="${x}" y="${y - 3}" text-anchor="${x < 0 ? 'start' : 'end'}">0${id} ${parts[id - 1]}${sheet ? ' ×' + counts[id - 1] : ''}</text>
    </g>`
  svg.innerHTML =
    defs +
    `
    <g id="section">
    <g class="guides" opacity=".6" stroke="#76949f" stroke-width=".36" stroke-dasharray="4 2">
      <path d="M-102 0H102M0 -102V102M-85 -85L85 85M-85 85L85 -85"/>
    </g>
    ${mechanism}
    ${call(1, -120, -23)}${call(2, -120, 98)}${call(3, 120, -92)}${call(4, 120, 98)}${call(5, -120, -92)}
    </g>
    <g id="front">
      <g class="guides" stroke="#89a0a8" stroke-width=".35" stroke-dasharray="4 2">
       <rect x="-63" y="-63" width="126" height="126"/><path d="M0 -96V96M-96 0H96"/>
      </g>
      ${makeFace(red)}
      ${call(2, -120, -92)}${call(6, 120, -92)}${call(7, 120, 103)}
    </g>
    <g text-anchor="middle"><text id="cut-name">中间层剖面 · 看里面</text><text id="front-name">正视图 · 看表面</text></g>`
  const section = svg.querySelector('#section')!,
    front = svg.querySelector('#front')!
  const groups = ['.housing', '.spring', '.screw', '.cap', '.wing'].map((cls) => [
    ...section.querySelectorAll(cls),
  ])
  const tiles = [...front.querySelectorAll('.block')]
  const annotations = [...svg.querySelectorAll<SVGGElement>('.part-tag')]
  const guides = svg.querySelectorAll('.guides')
  let vertical = false
  const labels = annotations.map((group) => {
    const path = group.querySelector('path')!,
      dot = group.querySelector('circle')!,
      text = group.querySelector('text')!
    const initialX = Number(text.getAttribute('x')),
      y = Number(text.getAttribute('y')) + 3
    return (px: number, py: number) => {
      const x = vertical ? Math.sign(initialX) * (group.dataset.part === '1' ? 146 : 137) : initialX
      text.setAttribute('x', String(x))
      const bend = x - Math.sign(x) * (sheet ? (vertical ? 82 : 66) : vertical ? 62 : 48)
      path.setAttribute('d', `M${x} ${y}H${bend}L${px} ${py}`)
      dot.setAttribute('cx', String(px))
      dot.setAttribute('cy', String(py))
    }
  })
  return (p: number, tall: boolean) => {
    const activePart = [4, 20, 33, 48, 60, 79, 97].findIndex((end) => p < end) + 1
    vertical = tall
    annotations.forEach((label) => {
      const current = activePart > 1 && Number(label.dataset.part) === activePart
      label.classList.toggle('lit', current)
      label.setAttribute('opacity', String(activePart > 1 && !current ? 0.52 : 1))
    })
    const scale = tall ? 0.93 : 1
    const x = tall ? 150 : 127,
      right = tall ? 150 : 374
    setGroupPosition(section, x, tall ? 97 : 110, scale)
    setGroupPosition(front, right, tall ? 312 : 110, scale)
    setGroupPosition(svg.querySelector('#cut-name')!, x, tall ? 206 : 229)
    setGroupPosition(svg.querySelector('#front-name')!, right, tall ? 420 : 229)
    const body = 10 * (1 - ease(p, 4, 20)),
      spring = 21 * (1 - ease(p, 20, 33))
    const bolt = 28 * (1 - ease(p, 33, 48)),
      cap = 35 * (1 - ease(p, 48, 60))
    const edge = 21 * (1 - ease(p, 60, 79)),
      corner = 27 * (1 - ease(p, 79, 97))
    const loose = [body, spring, bolt, cap, edge]
    groups.forEach((collection, index) => {
      for (const node of collection) setGroupPosition(node, index === 4 ? edge : 0, -loose[index])
    })
    tiles.forEach((node, i) => {
      const x = (i % 3) - 1,
        y = Math.floor(i / 3) - 1
      const d = 42 + (x && y ? corner : edge)
      setGroupPosition(node, x * d, y * d)
      if (i === 4) node.setAttribute('opacity', String(0.15 + 0.85 * ease(p, 4, 20)))
    })
    guides.forEach((g) => g.setAttribute('opacity', String(0.6 * (1 - ease(p, 61, 90)))))
    labels[0](-4, -5)
    labels[1](-18, 42 + body)
    labels[2](5, -42 - spring)
    labels[3](1, 52 + bolt)
    labels[4](-14, -61 - cap)
    labels[5](-10, -9)
    labels[6](11, -47 - edge)
    labels[7](52 + corner, 49 + corner)
  }
}

export const plate: Plate = {
  title: '三阶魔方',
  parts,
  notes: [
    '轴架的六个方向各有一根轴。正对你的那根轴，在剖面中心看起来是个圆。',
    '六个中心块各有一个颜色。转动一层时，它的中心块仍在原来的轴上。',
    '螺钉穿过弹簧。弹簧压住中心块，也给它留出少量活动空间。',
    '螺钉拧进轴架，螺钉头下方的垫片压住弹簧。',
    '中心盖扣在中心块的开口上，挡住里面的螺钉。',
    '每个棱块有两种颜色，藏在里面的弯脚会被相邻零件挡住。',
    '角块有三个颜色。剖面经过中间层，所以切不到八个角块。',
  ],
  scenes: {
    assembly: {
      cues: [
        [0, '从散件到魔方', '点播放，或拖动进度条。两幅图是同一个魔方。'],
        [4, '01 轴架 · 02 中心块', '六个中心块分别对准六根轴。剖面上能看到其中四个。'],
        [20, '03 弹簧', '看中心块里的橙色弹簧，它给中心块留出一点活动余量。'],
        [33, '04 调节螺钉', '螺钉穿过弹簧，拧进轴架，把中心块留在轴上。'],
        [48, '05 中心盖', '盖子扣住开口，从外面就看不见螺钉了。'],
        [60, '06 棱块', '棱块有两个颜色，里面的弯脚伸到相邻中心块下方。'],
        [79, '07 角块', '每个角块有三种颜色。看正视图，四个角正好填满空位。'],
        [97, '装配完成', '六个中心块、十二个棱块和八个角块，围在同一个轴架外。'],
      ],
      stops: [
        [0, '散件'],
        [18, '中心'],
        [32, '弹簧'],
        [47, '螺钉'],
        [58, '中心盖'],
        [74, '棱块'],
        [89, '角块'],
        [100, '整机'],
      ],
      mount: (svg) => mountAssembly(svg, false),
    },
    drawing: {
      cues: [[0, '三阶魔方', '点图上的零件，或按序号查找。乘号后是整个魔方中这种零件的数量。']],
      stops: [],
      mount: (svg) => mountAssembly(svg, true),
    },
    operation,
  },
}
