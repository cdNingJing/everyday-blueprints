import { createStudio } from '../src/studio'
import type { Exhibit } from '../models/types'

async function createPreviewObject(slug: string): Promise<Pick<Exhibit, 'root' | 'view' | 'pose'>> {
  if (slug === 'cube') {
    const { createModel } = await import('../cube/src/model')
    const model = createModel()
    return {
      root: model.root,
      view: [6.45, 5.2, 8.7],
      pose(p) {
        model.positionAllComponents(p * 30)
      },
    }
  }
  if (slug === 'mouse') {
    const { createAssembly } = await import('../mouse/src/assembly')
    const model = createAssembly()
    return {
      root: model.rig,
      view: [0, 0, 1],
      pose(p) {
        model.pose(100, 1.4, false, 0)
        for (const item of model.all) {
          const level = ['back', 'keyL', 'keyR'].includes(item.id)
            ? 58
            : item.id === 'bridge'
              ? 39
              : item.id === 'cell'
                ? 28
                : ['base', 'frontPad', 'rearPad', 'lens'].includes(item.id)
                  ? 0
                  : 14
          item.object.position.y += level * p
        }
      },
    }
  }
  const { loadExhibit } = await import('../src/catalogue')
  return loadExhibit(slug)
}
export async function renderObjectViews(slug: string) {
  const object = await createPreviewObject(slug)
  const studio = createStudio(object, document.createElement('canvas'))
  studio.renderer.setSize(960, 560)
  const images: Record<string, string> = {}
  for (const p of [0, 1]) {
    object.pose(p)
    const { center, size } = studio.measure()
    studio.frame(center, size, 0.9)
    studio.draw()
    images[p ? '-parts' : ''] = studio.renderer.domElement.toDataURL('image/webp', 0.96)
  }
  studio.renderer.dispose()
  studio.renderer.forceContextLoss()
  return images
}
