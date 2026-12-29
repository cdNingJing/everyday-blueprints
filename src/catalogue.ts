import type { Exhibit } from '../models/types'

export const catalogue = [
  { id: 'cube', name: '三阶魔方', question: '转动时，小方块为什么不会掉？' },
  { id: 'mouse', name: '蓝牙鼠标', question: '滚轮为什么既能滚，又能按？' },
  { id: 'rice-cooker', name: '电饭煲', question: '内锅底下的小圆钮有什么用？' },
  { id: 'fan', name: '电风扇', question: '扇叶是怎么固定在转轴上的？' },
  { id: 'derailleur', name: '自行车变速器', question: '两只小轮子各有什么用？' },
  { id: 'television', name: '电视', question: '液晶屏幕的光从哪里来？' },
]

export async function loadExhibit(slug: string): Promise<Exhibit> {
  switch (slug) {
    case 'rice-cooker':
      return (await import('../models/cooker')).createCooker()
    case 'fan':
      return (await import('../models/fan')).createFan()
    case 'derailleur':
      return (await import('../models/derailleur')).createDerailleur()
    case 'television':
      return (await import('../models/television')).createTelevision()
    default:
      throw Error('Unknown exhibit')
  }
}
