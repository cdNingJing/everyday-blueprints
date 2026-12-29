import type { Exhibit } from '../models/types'

export const catalogue = [
  { id: 'cube', name: '三阶魔方' },
  { id: 'mouse', name: '蓝牙鼠标' },
  { id: 'rice-cooker', name: '电饭煲' },
  { id: 'fan', name: '电风扇' },
]

export async function loadExhibit(slug: string): Promise<Exhibit> {
  switch (slug) {
    case 'rice-cooker':
      return (await import('../models/cooker')).createCooker()
    case 'fan':
      return (await import('../models/fan')).createFan()
    default:
      throw Error('Unknown exhibit')
  }
}
