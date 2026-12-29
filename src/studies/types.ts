// The player runs from loose parts to the assembled object. All indices are zero-based.
export interface AssemblyStage {
  label: string // 2-3 characters for the timeline
  title: string // short heading
  caption: string // 1-2 brief sentences
  focus: number[] // only these groups are in the local view; [] shows all
  labels: number[] // visible callout priorities, ideally 2-4
  startsAt?: number // override the midpoint when the operation starts late
  hold?: number // keep the camera still for this fraction of the next interval
  view?: [number, number, number] // optional camera direction, otherwise the model default
}
export interface Study {
  subtitle: string // e.g. TABLE FAN
  scope: string // e.g. 四叶台扇
  poses?: number[]
  stages: AssemblyStage[] // equally spaced from 0 through 100; endpoints show all
  // Start, end, and pinned view in stage coordinates, indexed by the model's part order.
  clips: [number, number, number][]
}
export function stageAtPosition(stages: AssemblyStage[], progress: number) {
  const phase = (progress * (stages.length - 1)) / 100
  const next = Math.min(stages.length - 1, Math.floor(phase) + 1)
  return phase >= (stages[next].startsAt ?? next - 0.5) ? next : next - 1
}
