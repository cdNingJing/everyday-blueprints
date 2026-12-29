import { fanStudy } from './fan'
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
export const studies: Record<string, Study> = { 'rice-cooker': cookerStudy, fan: fanStudy }

const outlines: Record<string, string> = {
  'rice-cooker':
    '<path d="M4 15v13q0 5 5 5h22q5 0 5-5V15M1 18h3m32 0h3M4 15q0-7 16-7t16 7ZM15 8V5h10v3"/><rect x="15" y="20" width="10" height="7" rx="2" stroke="var(--accent)"/>',
  fan: '<circle cx="20" cy="17" r="14"/><path d="M20 31v5m-8 0h16M20 17C8 7 26 0 20 17c16-5 13 14 0 0-3 17-17 6 0 0"/><circle cx="20" cy="17" r="2.4" fill="var(--accent)" stroke="none"/>',
}
export function symbolFor(slug: string) {
  return `<svg viewBox="0 0 40 40" width="36" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${outlines[slug]}</svg>`
}
