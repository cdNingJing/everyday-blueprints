import type { Plate } from '../src/plate'
import { capProfile, defs, ease, looseWasher, mechanism, setGroupPosition } from './mechanism'
import { axonDefs, assembleCube, project } from './axon'
import { mountExterior, mountSheet } from './sheet'
import { operation } from './turn'
import { callout, type Point } from '../src/drawing-ink'

const parts = ['六向轴架', '中心块', '弹簧', '调节螺钉', '中心盖', '棱块', '角块', '垫片']

function mountAssembly(svg: SVGSVGElement) {
  svg.innerHTML =
    defs +
    axonDefs() +
    `
    <g id="section">
     <path class="axis" opacity=".42"/>
     ${mechanism}
    </g>
    <g id="cube-axon"></g>
    <g id="assembly-tags"></g>
    <g text-anchor="middle">
      <text id="cut-name">中间层剖面</text>
      <text id="front-name">轴测装配图</text>
    </g>`
  const section = svg.querySelector('#section')!
  const guides = section.querySelector('.axis')!
  const branches = section.querySelector('.other-branches')!
  const crosshair = section.querySelector(':scope > g > .axis')!
  const cover = section.querySelector('.right-branch .cap path')!
  const washerCut = section.querySelector('.right-branch .washer path')!
  washerCut.insertAdjacentHTML('afterend', `<g>${looseWasher}</g>`)
  const ring = washerCut.nextElementSibling!
  const cutTitle = svg.querySelector('#cut-name')!
  const axon = svg.querySelector<SVGElement>('#cube-axon')!
  const tags = svg.querySelector('#assembly-tags')!
  const assemble = assembleCube(axon)
  const groups = ['.housing', '.spring', '.washer', '.screw', '.cap', '.wing'].map((cls) =>
    section.querySelectorAll(cls),
  )

  return (p: number, tall: boolean) => {
    const loose = (from: number, to: number) => 1 - ease(p, from, to)
    const body = loose(4, 20),
      spring = loose(20, 33)
    const washer = loose(33, 39),
      screw = loose(39, 48),
      gap = 87 * loose(48, 55) + 6 * loose(55, 60)
    const edge = loose(60, 79),
      corner = loose(79, 97)
    const distances = [body * 10, spring * 39, washer * 44, screw * 88, gap, edge * 25]
    groups.forEach((nodes, i) => {
      for (const node of nodes) setGroupPosition(node, i === 5 ? distances[i] : 0, -distances[i])
    })
    cover.setAttribute('d', capProfile(gap))
    const seated = ease(p, 36, 38)
    washerCut.setAttribute('opacity', String(seated))
    ring.setAttribute('opacity', String(1 - seated))
    assemble(body * 17, edge * 29, corner * 41, screw, gap / 93)
    const cx = tall ? 150 : 124,
      cy = tall ? 97 : 107
    const ax = tall ? 150 : 374,
      ay = tall ? 310 : 107
    // Follow the right-hand stack before revealing the other three cut axes.
    const reveal = ease(p, 60, 64)
    const context = ease(p, 64, 67)
    const extent = 63 + distances[4]
    const fit = (tall ? 82 : 91) / Math.max(extent, 63 + distances[5])
    const detail = (tall ? 260 : 218) / (extent + 25)
    const zoom = detail + (fit - detail) * reveal
    const origin = cx - (1 - reveal) * zoom * (extent - 25) * 0.5
    const reach = 68 + distances[5]
    guides.setAttribute(
      'd',
      `M${-30 - (reach - 30) * reveal} 0H${Math.max(extent + 5, reach * reveal)}`,
    )
    crosshair.setAttribute('opacity', String(0.65 * context))
    branches.setAttribute('opacity', String(context))
    cutTitle.textContent = reveal < 0.5 ? '中心块装配剖面' : '中间层剖面'
    const k = (tall ? 88 : 97) / (1.56 * (63 + 41 * corner))
    setGroupPosition(section, origin, cy, zoom)
    setGroupPosition(axon, ax, ay, k)
    setGroupPosition(cutTitle, cx, tall ? 202 : 231)
    setGroupPosition(svg.querySelector('#front-name')!, ax, tall ? 419 : 231)
    const active = [4, 20, 33, 39, 48, 60, 79, 97].findIndex((end) => p < end)
    const activeId = [1, 2, 3, 8, 4, 5, 6, 7][active]
    const cut = (x: number, y: number): Point => [origin + zoom * x, cy + zoom * y]
    const face = (x: number, y: number, z: number): Point => {
      const [u, v] = project([x, y, z])
      return [ax + k * u, ay + k * v]
    }
    const tag = (id: number, point: Point, x: number, y: number, right = false) => {
      const current = id === activeId
      const title = id === 1 ? '轴架' : parts[id - 1]
      return `<g class="part-tag ${current ? 'lit' : ''}" data-part="${id}">${callout(point, x, y, id + ' ' + title, right ? 'end' : 'start', current, { clearance: tall ? 12 : 10 })}</g>`
    }
    const margin = tall ? 139 : 118
    const left = cx - margin,
      right = cx + margin
    const outer = tall ? 82 : 93
    const d = 42 + corner * 41
    const upper = cy - (tall ? 70 : 80)
    const lower = cy + (tall ? 81 : 91)
    const bottom = cy + (tall ? 89 : 102)
    const annotations =
      reveal < 0.5
        ? tag(1, cut(-14, 1), left, upper) +
          tag(3, cut(42 + distances[1], -5), cx - 17, upper) +
          tag(4, cut(52 + distances[3], -2), right, upper, true) +
          tag(2, cut(43 + distances[0], 18), left, lower) +
          tag(8, cut(49 + distances[2], 5), cx - 6, lower) +
          tag(5, cut(61 + distances[4], 14), right, lower, true)
        : tag(1, cut(-4, 0), left, cy - 18) +
          tag(2, cut(-18, 43 + distances[0]), left, bottom) +
          tag(3, cut(-5, -42 - distances[1]), left, cy - outer) +
          tag(4, cut(2, -51 - distances[3]), right, cy - outer, true) +
          tag(8, cut(49 + distances[2], 4), right, cy - 18, true) +
          tag(5, cut(14, 61 + distances[4]), right, bottom, true)
    tags.innerHTML =
      `<g opacity="${1 - ease(p, 60, 62) + context}">${annotations}</g>` +
      tag(6, face(0, 42 + 29 * edge, 62 + 29 * edge), ax - margin, ay - outer) +
      tag(7, face(d + 20, d, -d), ax + margin, ay + outer, true)
  }
}

export const plate: Plate = {
  title: '三阶魔方',
  parts,
  exterior: {
    mount: mountExterior,
    hint: '点一个色块，对照各视图中的同类方块。向下滑动，查看卡脚和轴架。',
    notes: {
      2: '每面正中各有一块。中心盖下面藏着调节螺钉。',
      6: '一块棱块跨在两个面上，有两种颜色。',
      7: '一块角块占着三个面的交角，有三种颜色。',
    },
  },
  notes: [
    '轴架的六个方向各有一根轴。正对你的那根轴，在剖面中心看起来是个圆。',
    '六个中心块各有一个颜色。转动一层时，它的中心块仍在原来的轴上。',
    '螺钉穿过弹簧。弹簧压住中心块，也给它留出少量活动空间。',
    '螺钉拧进轴架，螺钉头下方的垫片压住弹簧。',
    '中心盖两边的小凸缘扣进中心块的凹槽，盖住螺钉头。',
    '每个棱块有两种颜色，藏在里面的弯脚会被相邻零件挡住。',
    '角块有三个颜色。朝向轴心的卡脚伸到棱块内侧，转动时跟着相邻棱块一起移动。',
    '垫片夹在螺钉头和弹簧之间。它比螺钉杆宽，能压住弹簧的端部。',
  ],
  scenes: {
    assembly: {
      cues: [
        [0, '从散件到魔方', '点播放，或拖动进度条。两幅图是同一个魔方。'],
        [4, '01 轴架 · 02 中心块', '六个中心块各对准一根轴。剖面里放大了其中一组。'],
        [20, '03 弹簧', '看中心块里的橙色弹簧，它给中心块留出一点活动余量。'],
        [33, '08 垫片', '垫片平放在弹簧端部，中间的孔给螺钉杆让路。'],
        [39, '04 调节螺钉', '螺钉穿过弹簧，拧进轴架，把中心块留在轴上。'],
        [48, '05 中心盖', '看蓝色盖子两侧的卡扣。它们先向里弯，滑进凹槽后再弹开。'],
        [60, '06 棱块', '棱块有两个颜色，里面的弯脚伸到相邻中心块下方。'],
        [79, '07 角块', '角块有三种颜色，卡脚藏在棱块内侧。图中沿对角线展开，方便看清位置。'],
        [97, '装配完成', '六个中心块、十二个棱块和八个角块，围在同一个轴架外。'],
      ],
      stops: [
        [0, '散件'],
        [18, '中心'],
        [32, '弹簧'],
        [38, '垫片'],
        [47, '螺钉'],
        [58, '中心盖'],
        [74, '棱块'],
        [89, '角块'],
        [100, '整机'],
      ],
      mount: mountAssembly,
    },
    drawing: {
      cues: [[0, '三阶魔方', '点 5 号中心盖，对照卡扣和凹槽，再看分开的零件。']],
      stops: [],
      mount: mountSheet,
    },
    operation,
  },
}
