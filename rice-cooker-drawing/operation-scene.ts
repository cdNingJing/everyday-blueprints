import './operation.css'
import type { Cue, Stop } from './assembly-player'
import {
  at,
  copyDrawingDefinitions,
  copyPiece,
  ease,
  group,
  place,
  setDrawingAttribute,
} from './assembly-ink'
import { cookingState, createHorizontalCut, createPanContents, type CookingState } from './cooking'

export const OPERATION_STOPS: Stop[] = [
  [0, '就绪', 0],
  [17, '加热', 3],
  [38, '沸腾', 30],
  [58, '吸水', 49],
  [80, '跳起', 74],
  [100, '保温', 84],
]
export const OPERATION_CUES: Cue[] = [
  [0, '按下煮饭键', '按键压下杠杆一端，另一端把磁铁顶到感温片上。', []],
  [5, '磁铁吸住感温片', '手松开后，磁铁仍吸在感温片上，按键保持按下。', []],
  [11, '热量从哪里来？', '看锅底的橙色标记。热量从发热盘传到内锅。', []],
  [16, '发热盘升温', '锅底把热量传给米和水，锅底中央的感温头也跟着升温。', []],
  [23, '锅底开始冒泡', '沿 B—B 横着切开，看米粒之间的水。', []],
  [30, '水沸腾了', '气泡升到水面，水蒸气向上飘。煮饭灯还亮着。', []],
  [41, '为什么还在煮？', '锅里还有水在沸腾，锅底温度不会迅速升高。', []],
  [49, '米粒吸水膨胀', '米粒吸走一部分水，另一部分水变成蒸汽。', []],
  [60, '水越来越少', '看看横切面，米粒变大了，米粒之间的水变少了。', []],
  [68, '锅底继续升温', '锅底的水快没了，锅底温度上升，感温片也变热。', []],
  [74, '煮饭键弹起', '感温片受热后吸力减弱，内弹簧推开磁铁，按键弹起。', []],
  [81, '切换加热方式', '煮饭灯熄灭，保温灯亮起，电饭煲改用小功率补热。', []],
  [90, '米饭保温', '感温头仍贴着锅底，磁铁和感温片已经分开。', []],
]

function createSwitch(layer: SVGGElement) {
  const mechanism = group(
    layer,
    'mechanism',
    `
    <path class="pot-base" d="M-77 -3H-5V1H-77Z"/>
    <path class="case" d="M-64 5H-60V35H-45V38H-64ZM-18 5H-22V35H-37V38H-18Z"/>
    <path class="cap" d="M-66 1H-16V6H-66Z"/>
    <rect class="sensitive" x="-52" y="6" width="22" height="5" rx=".6"/>
    <path class="spring-inside"/>
    <g class="magnetic-slider">
      <path class="stem" d="M-43 16H-39V43H-43Z"/>
      <rect class="magnet" x="-51" y="11" width="20" height="7" rx="1"/>
      <path class="carrier" d="M-59 18H-23V21H-59Z"/>
    </g>
    <path class="fulcrum" d="M0 60L7 49L14 60ZM-2 60H16"/>
    <g class="rocker">
      <rect class="lever" x="-45" y="47.5" width="107" height="3" rx="1.5"/>
      <circle cx="-41" cy="49" r="1.5"/><circle cx="55" cy="49" r="1.5"/>
    </g>
    <circle cx="7" cy="49" r="2.5"/><circle class="pin" cx="7" cy="49" r=".8"/>
    <path class="slot" d="M46 33V25H64V33M46 35H64"/>
    <g class="press-key">
      <rect class="stem" x="53.4" y="25" width="3.2" height="24"/>
      <rect class="key" x="40" y="21" width="30" height="5" rx="1.5"/>
      <path d="M45 22h20"/>
    </g>
    <g class="pilot"><circle class="cook-lamp" cx="34" cy="0" r="3.1"/>
      <text x="41" y="2.4">煮饭</text>
      <circle class="warm-lamp" cx="74" cy="0" r="3.1"/>
      <text x="81" y="2.4">保温</text>
    </g>
    <g class="guide">
      <path d="M-48 8H-72L-81 2H-116"/><circle cx="-48" cy="8" r="1"/>
      <text x="-115" y="-1">感温片</text>
      <path class="magnet-line"/><text x="-115" y="21">磁铁</text>
      <path d="M-55 15L-72 40H-116"/><text x="-115" y="37">内弹簧</text>
      <path d="M7 51V62H-16"/><text x="-19" y="64" text-anchor="end">杠杆</text>
      <path class="key-line"/><text x="110" y="37" text-anchor="end">煮饭键</text>
    </g>
    <text class="figure-title" y="78" text-anchor="middle">温控器与按键 · 原理示意</text>`,
  )
  mechanism.dataset.role = 'thermostat'
  const slider = mechanism.querySelector('.magnetic-slider')!
  const lever = mechanism.querySelector('.rocker')!
  const press = mechanism.querySelector('.press-key')!
  const magnetLine = mechanism.querySelector('.magnet-line')!
  const keyLine = mechanism.querySelector('.key-line')!
  const spring = mechanism.querySelector('.spring-inside')!
  const sense = mechanism.querySelector<SVGPathElement>('.sensitive')!
  return ({ latched, temperature }: CookingState) => {
    const drop = (1 - latched) * 12
    const angle = (Math.asin((6 - drop) / 48) * 180) / Math.PI
    setDrawingAttribute(slider, 'transform', `translate(0 ${drop})`)
    setDrawingAttribute(lever, 'transform', `rotate(${angle} 7 49)`)
    setDrawingAttribute(press, 'transform', `translate(0 ${6 - drop})`)
    setDrawingAttribute(magnetLine, 'd', `M-49 ${14.5 + drop}L-74 24H-116`)
    setDrawingAttribute(keyLine, 'd', `M70 ${29.5 - drop}L81 40H111`)
    const coils = [-55, -27].map((x) => {
      let d = 'M' + x + ' 6'
      for (let i = 1; i <= 10; i++) d += `L${x + (i % 2 ? 2 : -2)} ${6 + (i * (12 + drop)) / 10}`
      return d
    })
    setDrawingAttribute(spring, 'd', coils.join(''))
    sense.style.fill = `hsl(${39 - 26 * temperature} 84% ${85 - 32 * temperature}%)`
  }
}

function createCooker(sheet: SVGSVGElement, layer: SVGGElement) {
  const contents = createPanContents(layer)
  const parts = [5, 4, 9, 6, 8, 7, 3, 2, 1].map((id) => copyPiece(sheet, layer, 'section', id))
  const heater = parts[3]
  const probe = parts[5]
  const hotPlate = group(
    layer,
    'hot-plate',
    `<path d="M-42.5 80.6H-10 M10 80.6H42.5"/>
    <circle cx="30" cy="83.4" r="1.6"/><circle cx="-30" cy="83.4" r="1.6"/>`,
  )
  const plate = heater.querySelectorAll<SVGElement>('.edge')
  const base = group(layer, 'hot-floor', '<path d="M-40 79.25H40"/>')
  const thermometer = probe.querySelector<SVGPathElement>('.paper')!
  group(
    layer,
    'cut-position',
    `
    <path d="M-70 68H70"/><path d="M-73 68H-65M65 68H73"/>
    <text x="-76" y="70" text-anchor="end">B</text><text x="76" y="70">B</text>`,
  )
  group(
    layer,
    'guide',
    `
    <path d="M-32 83L-30 124H-78"/><circle cx="-32" cy="83" r=".8"/>
    <text x="-77" y="121">6 发热盘</text>
    <path d="M1 81L32 124H78"/><circle cx="1" cy="81" r=".8"/>
    <text x="77" y="121" text-anchor="end">7 感温头</text>`,
  )
  return (state: CookingState) => {
    contents(state)
    const { heat, temperature } = state
    for (const part of plate) part.style.fill = state.heating ? 'var(--highlight)' : ''
    hotPlate.style.opacity = String(heat)
    base.style.opacity = String(temperature)
    thermometer.style.fill = `hsl(${39 - 26 * temperature} 84% ${90 - 38 * temperature}%)`
  }
}

export function createOperationScene(sheet: SVGSVGElement, stage: SVGSVGElement) {
  const profile = group(stage, 'working-pot')
  const cut = group(stage, 'slice-view')
  const switchView = group(stage, 'switch-view')
  const cooker = createCooker(sheet, profile)
  const slice = createHorizontalCut(cut)
  group(
    cut,
    'guide',
    `<path d="M-52 0H-81L-92 -12H-125"/>
    <text x="-124" y="-16">内锅壁</text>
    <path d="M33 -17L76 -35H119"/><circle cx="33" cy="-17" r="1"/>
    <text x="118" y="-39" text-anchor="end" class="rice-label">生米</text>
    <path class="water-guide" d="M33 17L76 35H119"/><circle class="water-guide" cx="33" cy="17" r="1"/>
    <text x="118" y="31" text-anchor="end" class="water-guide">水</text>
    <text class="figure-title" y="79" text-anchor="middle">B—B 横切面 · 从上往下看</text>`,
  )
  const riceLabel = cut.querySelector('.rice-label')!
  const waterLabel = cut.querySelectorAll<SVGElement>('.water-guide')
  const mechanism = createSwitch(switchView)
  copyDrawingDefinitions(sheet, stage, 'work-')
  let layout = ''
  return (p: number, width: number, height: number) => {
    const portrait = height > width * 0.94
    const w = portrait ? 292 : 508,
      h = portrait ? 438 : 242
    if (layout !== width + 'x' + height) {
      layout = width + 'x' + height
      stage.setAttribute('viewBox', `0 0 ${w} ${h}`)
      const scale = Math.min(width / w, height / h)
      const type = Math.min(14, Math.max(5.4, 14 / scale))
      const bodySize = portrait ? 1.38 : 1.5
      const sliceSize = portrait ? 0.87 : 0.81
      const switchSize = portrait ? 1.16 : 1
      place(profile, at(portrait ? 146 : 139, portrait ? 5 : 24, bodySize))
      place(cut, at(portrait ? 146 : 385, portrait ? 243 : 60, sliceSize))
      place(switchView, at(portrait ? 146 : 385, portrait ? 342 : 154, switchSize))
      for (const [node, k] of [
        [profile, bodySize],
        [cut, sliceSize],
        [switchView, switchSize],
      ] as const)
        node.style.setProperty('--label-size', type / k + 'px')
    }
    const state = cookingState(p)
    switchView.classList.toggle('switching', p < 11 || (p >= 68 && p < 84))
    profile.classList.toggle('sensing', p >= 68 && p < 84)
    const mode =
      p < 3
        ? 'ready'
        : p < 30
          ? 'cook'
          : p < 49
            ? 'boil'
            : p < 74
              ? 'absorb'
              : p < 84
                ? 'release'
                : 'warm'
    setDrawingAttribute(stage, 'data-state', mode)
    setDrawingAttribute(stage, 'data-power', state.heating ? 'cook' : state.warm ? 'warm' : 'off')
    const name = p < 24 ? '生米' : p < 65 ? '米粒' : '米饭'
    if (riceLabel.textContent !== name) riceLabel.textContent = name
    for (const node of waterLabel) node.style.opacity = String(1 - ease(p, 53, 65))
    cooker(state)
    slice(state)
    mechanism(state)
  }
}
