// Coordinates are in millimetres on the 1:2 teaching drawing. The illustrated
// lift is chosen for legibility, not measured travel or spring-force data.
export const PAN_TRAVEL = 12
export const HEAD_TRAVEL = 3
const WIRE_RADIUS = 0.45
const TURN_COUNT = 5
const HEAD_FLANGE = 82.5
const LOWER_SEAT = 92

export function getSpringSection(head: number, detail: boolean) {
  const top = HEAD_FLANGE - head + WIRE_RADIUS
  const pitch = (LOWER_SEAT - WIRE_RADIUS - top) / (TURN_COUNT * 2 - 1)
  const turns = Array.from({ length: TURN_COUNT }, (_, i) => {
    const left = top + 2 * i * pitch
    const right = top + (2 * i + 1) * pitch
    const wire = detail
      ? `M-6.6 ${left - WIRE_RADIUS}L6.6 ${right - WIRE_RADIUS}v${2 * WIRE_RADIUS}L-6.6 ${left + WIRE_RADIUS}Z`
      : `M-6.6 ${left}L6.6 ${right}`
    return { left, right, wire }
  })
  return { turns, radius: WIRE_RADIUS, labelY: turns[TURN_COUNT - 2].right }
}
