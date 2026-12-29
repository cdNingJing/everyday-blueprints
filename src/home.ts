import { createLevelSwitch, isPartsView } from './common'
import 'bootstrap/js/dist/modal'
import { catalogue } from './catalogue'
import { OPEN_ICON } from './navigation-icons'
import './home.css'
const grid = document.querySelector('#objects')!
grid.innerHTML = catalogue
  .map(
    ({ id, name, question }, i) =>
      `<a class="specimen" data-id="${id}">
   <div class="figure-box">
    <img width="960" height="560" src="/objects/${id}.webp" alt="" draggable="false">
    <img width="960" height="560" src="/objects/${id}-parts.webp" alt="" draggable="false">
   </div>
   <div class="caption">
     <div><h2><span class="serial" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${name}</h2><p>${question}</p></div>
     <span class="entry-cue">${OPEN_ICON}</span>
   </div>
 </a>`,
  )
  .join('')
function displayAllPreviews(parts: boolean) {
  grid.classList.toggle('expanded', parts)
  grid.querySelectorAll<HTMLAnchorElement>('a').forEach((card) => {
    card.href = '/' + card.dataset.id + '/' + (parts ? '?view=parts' : '')
  })
}
createLevelSwitch(displayAllPreviews)
displayAllPreviews(isPartsView())
