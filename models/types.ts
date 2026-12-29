import type { Group } from 'three'
export type Exhibit = {
  root: Group
  view: [number, number, number]
  parts: { object: Group; name: string; description: string }[]
  pose: (progress: number) => void
}
