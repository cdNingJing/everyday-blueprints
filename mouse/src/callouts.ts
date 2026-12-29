import { PARTS, type PartId } from './assembly'
import { createCallouts } from '../../src/callouts'
import type { createSurfaceSampler, SurfacePoint } from '../../src/visible-parts'
// Prefer the current operation, then its mating surfaces. The surface pass
// removes parts which have already disappeared under a cover or the PCB.
function currentParts(p: number, visible: ReadonlyMap<PartId, SurfacePoint<PartId>>): PartId[] {
  if (p < 2.5) return ['base', 'board', 'cell', 'back', 'tire', 'keyL', 'middle', 'frontPad']
  if (p < 6.8) return ['radio', 'sensor', 'board', 'power', 'left', 'right']
  if (p < 10.4) return ['power', 'sensor', 'radio', 'left', 'board', 'middle', 'right']
  if (p < 18.6) return ['left', 'middle', 'right', 'board', 'sensor', 'radio', 'power']
  if (p < 32.5) return ['tire', 'hub', 'axle', 'encoder']
  if (p < 45.8) return ['axle', 'encoder', 'middle', 'tire', 'board', 'hub', 'left', 'right']
  if (p < 50.5) return ['frontPad', 'rearPad', 'base', 'lens', 'negative', 'positive', 'board']
  if (p < 59) return ['lens', 'negative', 'positive', 'base', 'board', 'tire']
  if (p < 64.5) return ['board', 'lens', 'base', 'sensor', 'tire', 'negative', 'positive']
  if (p < 72.4) return ['screwL', 'screwR', 'board', 'base', 'tire', 'sensor']
  if (p < 80.5) return ['bridge', 'keyL', 'keyR', 'left', 'right', 'tire', 'base']
  if (p < 88) return ['cell', 'negative', 'positive', 'base', 'board', 'bridge', 'keyL', 'keyR']
  if (p < 93.5) return ['back', 'cell', 'keyL', 'keyR', 'base', 'tire']
  if (visible.has('power') || visible.has('lens')) {
    return ['power', 'lens', 'frontPad', 'rearPad', 'base']
  }
  return ['back', 'tire', 'keyL', 'keyR', 'base', 'frontPad', 'rearPad']
}

export function createMouseCallouts(
  sample: ReturnType<typeof createSurfaceSampler<PartId>>,
  replay: (id: PartId, name: string) => void,
) {
  return createCallouts(
    sample,
    (id) => PARTS[id],
    currentParts,
    (id) => replay(id, PARTS[id][1]),
  )
}
