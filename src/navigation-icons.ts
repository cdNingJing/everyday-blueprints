// Decorative SVGs inherit the label and hit area of the containing Bootstrap control.
function icon(name: string, paths: string, stroke: number) {
  return `<svg class="nav-icon ${name}" width="22" height="22" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`
}

const CHEVRON = '<path d="M8.75 5.25 15 11.1Q15.95 12 15 12.9L8.75 18.75"/>'

export const OPEN_ICON = icon('open-icon', CHEVRON, 2.65)
export const BACK_ICON = icon('back-icon', `<g transform="rotate(180 12 12)">${CHEVRON}</g>`, 2.65)
export const RESET_ICON = icon(
  'reset-icon',
  '<path d="M4.5 9A8 8 0 1 1 4.34 14.3M2.95 4.7 4.19 8.52Q4.45 9.33 5.26 9.07L9.08 7.83"/>',
  2.15,
)
export const DRAG_ICON = icon(
  'drag-icon',
  '<path d="m8.7 5.4 2.7-2.65q.6-.6 1.2 0l2.7 2.65M18.6 8.7l2.65 2.7q.6.6 0 1.2l-2.65 2.7M15.3 18.6l-2.7 2.65q-.6.6-1.2 0l-2.7-2.65M5.4 15.3l-2.65-2.7q-.6-.6 0-1.2l2.65-2.7"/>',
  2.15,
)
