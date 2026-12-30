// Decorative SVGs inherit the label and hit area of the containing Bootstrap control.
function icon(name: string, paths: string, stroke: number) {
  return `<svg class="nav-icon ${name}" width="22" height="22" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`
}

const CHEVRON = '<path d="M8.75 5.25 15 11.1Q15.95 12 15 12.9L8.75 18.75"/>'

export const OPEN_ICON = icon('open-icon', CHEVRON, 2.65)
export const BACK_ICON = icon('back-icon', `<g transform="rotate(180 12 12)">${CHEVRON}</g>`, 2.65)
