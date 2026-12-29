import { fanStudy } from './fan'
import { derailleurStudy } from './derailleur'
import type { Study } from './types'

const cookerStudy: Study = {
  subtitle: 'RICE COOKER',
  scope: '机械式电饭煲',
  clips: [
    [5, 6, 5],
    [3.6, 4.46, 4],
    [1.85, 3, 2],
    [3.8, 4.46, 4],
    [2.25, 3, 3],
  ],
  poses: [1, 0.935, 0.62, 0.5, 0.267, 0.205, 0],
  stages: [
    {
      label: '散件',
      title: '五组零件',
      caption: '从锅底往上看。发热盘留出的圆孔，正好能让哪一件零件穿过去？',
      focus: [],
      labels: [0, 1, 2, 3, 4],
    },
    {
      label: '感温',
      title: '会回弹的探头',
      caption: '弹簧托着感温头。内锅拿走时，感温头会向上弹起。',
      focus: [3],
      labels: [3],
      view: [2, 2.8, 7],
    },
    {
      label: '热盘',
      title: '盘心的圆孔',
      caption: '发热盘围住感温头，给它留出上下活动的空间。',
      focus: [2, 3],
      labels: [2, 3],
      view: [2, 6, 7],
    },
    {
      label: '锅底',
      title: '两处接触',
      caption: '宽大的铝盘把热量送到锅底，中央凸起的小圆钮感受锅底的温度。',
      focus: [2, 3, 4],
      labels: [2, 3, 4],
      view: [2, 15, 6],
    },
    {
      label: '内锅',
      title: '内锅落座',
      caption: '暂时隐去锅身和发热盘。慢慢往前拖，看锅底压下感温头，弹簧随之缩短。',
      focus: [1, 3],
      labels: [1, 3],
      view: [1, -0.18, 7],
      hold: 0.47,
    },
    {
      label: '锅盖',
      title: '蒸汽的出口',
      startsAt: 4.7,
      caption: '看看提把旁的小孔。水沸腾时，蒸汽能从这里排出去。',
      focus: [],
      labels: [0, 1, 4],
      view: [2, 5, 7],
    },
    {
      label: '整机',
      title: '机械式电饭煲',
      caption: '米饭吸水、水分减少后，锅底温度升高。达到设定温度时，温控器让煮饭开关跳起。',
      focus: [],
      labels: [0, 4],
    },
  ],
}
const televisionStudy: Study = {
  subtitle: 'LCD TELEVISION',
  scope: '直下式背光',
  clips: [
    [3.55, 4.11, 4],
    [2.94, 3.65, 3],
    [1.94, 3, 2],
    [0.98, 1.88, 1],
    [0.98, 1.88, 1],
    [4.84, 5.7, 5],
    [5.85, 6.37, 6],
    [6.32, 7, 7],
  ],
  stages: [
    {
      label: '散件',
      title: '屏幕后面',
      caption: '先找发光的小灯。它们和你看到的画面之间，还隔着哪几层？',
      focus: [],
      labels: [1, 2, 3, 5],
    },
    {
      label: '灯条',
      title: '光从这里来',
      caption: '一排排小灯朝向屏幕。灯条背后的白色反光层，把向后散开的光送回去。',
      focus: [3, 4],
      labels: [3, 4],
      view: [0.58, 0.38, 1],
    },
    {
      label: '扩散',
      title: '从亮点到亮面',
      hold: 0.34,
      caption: '光路示意。对照灯条和板上的光斑，看看相邻的光怎样叠在一起，铺匀整面背光。',
      focus: [2, 3, 4],
      labels: [2, 3, 4],
      view: [1.6, 0.45, 1],
    },
    {
      label: '面板',
      title: '控制透光',
      startsAt: 2.68,
      caption: '液晶面板自身不发光。每个像素控制透过的光量，配合彩色滤光片，组成不同颜色。',
      focus: [1, 2, 3, 4],
      labels: [1, 2, 4],
      view: [1.65, 0.32, 1],
    },
    {
      label: '前框',
      title: '压住边缘',
      caption: '沿着边角看，前框只盖住面板最外侧的一圈，留出中间的画面。',
      focus: [0, 1, 2, 3, 4],
      labels: [0, 1],
      view: [0.68, 0.29, 1],
    },
    {
      label: '电路',
      title: '背后的两块板',
      caption: '从背面看，主板处理图像信号，电源板给电路和背光灯供电。',
      focus: [4, 5],
      labels: [5, 4],
      view: [0.5, 0.22, -1],
    },
    {
      label: '后盖',
      title: '留出散热口',
      caption: '后盖护住电路，成排的小孔让空气流通。下方两只支脚向前后伸开。',
      focus: [],
      labels: [6, 7, 5],
      view: [-0.46, 0.26, -1],
    },
    {
      label: '整机',
      title: '点亮画面',
      startsAt: 6.86,
      caption: '液晶面板本身不发光。点「扩散」，看一排排小灯怎样照亮整块屏幕。',
      focus: [],
      labels: [0, 1, 7],
    },
  ],
}
export const studies: Record<string, Study> = {
  'rice-cooker': cookerStudy,
  television: televisionStudy,
  fan: fanStudy,
  derailleur: derailleurStudy,
}

const outlines: Record<string, string> = {
  'rice-cooker':
    '<path d="M4 15v13q0 5 5 5h22q5 0 5-5V15M1 18h3m32 0h3M4 15q0-7 16-7t16 7ZM15 8V5h10v3"/><rect x="15" y="20" width="10" height="7" rx="2" stroke="var(--accent)"/>',
  television:
    '<rect x="2" y="7" width="36" height="24" rx="2"/><path d="m10 31-4 4m24-4 4 4"/><path d="M7 25h26" stroke="var(--accent)"/>',
  fan: '<circle cx="20" cy="17" r="14"/><path d="M20 31v5m-8 0h16M20 17C8 7 26 0 20 17c16-5 13 14 0 0-3 17-17 6 0 0"/><circle cx="20" cy="17" r="2.4" fill="var(--accent)" stroke="none"/>',
  derailleur:
    '<circle cx="13" cy="11" r="8"/><circle cx="27" cy="29" r="8"/><path d="M19 6l14 18M7 16l14 18"/><g stroke="var(--accent)"><circle cx="13" cy="11" r="2.6"/><circle cx="27" cy="29" r="2.6"/></g>',
}
export function symbolFor(slug: string) {
  return `<svg viewBox="0 0 40 40" width="36" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${outlines[slug]}</svg>`
}
