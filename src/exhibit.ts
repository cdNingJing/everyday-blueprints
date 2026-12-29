import './host.css'
import { BACK_ICON } from './navigation-icons'
import './exhibit.css'

export const isPartsView = () => document.body.dataset.view === 'parts'

export function selectView(parts: boolean) {
  const url = new URL(location.href)
  if (parts) url.searchParams.set('view', 'parts')
  else url.searchParams.delete('view')
  if (url.href !== location.href) history.replaceState(history.state, '', url)
  document.body.dataset.view = parts ? 'parts' : 'whole'
  for (const button of document.querySelectorAll<HTMLButtonElement>('#levels button')) {
    const active = button.dataset.view === document.body.dataset.view
    button.setAttribute('aria-pressed', String(active))
  }
}

export function setupExhibitNavigation() {
  const home = document.querySelector<HTMLAnchorElement>('.exhibit-home')!
  home.innerHTML = BACK_ICON
  home.href = location.protocol === 'file:' ? '../index.html' : '../'
  selectView(new URLSearchParams(location.search).get('view') === 'parts')
  return isPartsView()
}

// Both modes own one WebGL context. A mode change changes only the pose and URL.
export function bindViews(change: (parts: boolean) => void) {
  for (const button of document.querySelectorAll<HTMLButtonElement>('#levels button')) {
    button.onclick = () => {
      const next = button.dataset.view === 'parts'
      if (next === isPartsView()) return
      const apply = () => {
        selectView(next)
        change(next)
      }
      if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches)
        apply()
      else {
        const transition = document.startViewTransition(apply)
        // Resizing or starting a second gesture can cancel the visual transition.
        // Chrome still runs the state update.
        void transition.ready.catch((error: DOMException) => {
          if (!['AbortError', 'InvalidStateError'].includes(error.name)) throw error
        })
      }
    }
  }
  // Leave the first product image in place until the canvas has a rendered frame.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => document.getElementById('poster')?.remove()),
  )
}

export function showStaticPreview(slug: string, showParts: boolean) {
  document.querySelector('.tools')!.classList.add('d-none')
  document.querySelector('footer')!.classList.add('d-none')
  const main = document.querySelector('main')!
  const preview = new Image()
  const display = (parts: boolean) => {
    preview.src = '../objects/' + slug + (parts ? '-parts' : '') + '.webp'
    preview.alt = parts ? '零件展开图' : '完整外观图'
  }
  display(showParts)
  const hint = document.createElement('p')
  hint.setAttribute('role', 'status')
  hint.textContent = '当前显示静态预览。请在支持 WebGL 2 的浏览器中打开三维视图。'
  main.classList.add('static-preview', 'text-center')
  main.replaceChildren(preview, hint)
  bindViews(display)
}
