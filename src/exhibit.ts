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
