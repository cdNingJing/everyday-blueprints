import './host.css'
import arrowLeft from 'bootstrap-icons/icons/arrow-left.svg?raw'
import './exhibit.css'

export function setupExhibitNavigation() {
  const showParts = new URLSearchParams(location.search).get('view') === 'parts'
  const home = document.querySelector<HTMLAnchorElement>('.exhibit-home')!
  home.innerHTML = arrowLeft
  const path = location.protocol === 'file:' ? '../index.html' : '../'
  home.href = path + (showParts ? '?view=parts' : '')
  return showParts
}

export function showStaticPreview(slug: 'cube' | 'mouse', showParts: boolean) {
  document.querySelector('.tools')!.classList.add('d-none')
  document.querySelector('footer')!.classList.add('d-none')
  const main = document.querySelector('main')!
  const preview = new Image()
  preview.src = '../objects/' + slug + (showParts ? '-parts' : '') + '.webp'
  preview.alt = showParts ? '零件展开图' : '完整外观图'
  const hint = document.createElement('p')
  hint.setAttribute('role', 'status')
  hint.textContent = '当前显示静态预览。请在支持 WebGL 2 的浏览器中打开三维视图。'
  main.classList.add('static-preview', 'text-center')
  main.replaceChildren(preview, hint)
}
