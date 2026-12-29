import { createLevelSwitch, isPartsView } from './common'
import 'bootstrap/js/dist/modal'
import { catalogue } from './catalogue'
import { OPEN_ICON } from './navigation-icons'
import './home.css'
const grid = document.querySelector('#objects')!
document.querySelector('#count')!.textContent = String(catalogue.length).padStart(2, '0')
grid.innerHTML = catalogue
  .map(
    ({ id, name, question }, i) =>
      `<a class="card specimen" data-id="${id}">
   <div class="figure-box">
    <span class="serial">FIG. ${String(i + 1).padStart(2, '0')}</span>
    <img width="960" height="560" src="/objects/${id}.webp" alt="" draggable="false">
    <img width="960" height="560" src="/objects/${id}-parts.webp" alt="" draggable="false">
   </div>
   <div class="caption">
     <div><h2>${name}</h2><p>${question}</p></div>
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
