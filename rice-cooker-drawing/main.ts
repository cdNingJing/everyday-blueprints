import 'bootstrap/js/dist/modal'
import { BACK_ICON } from '../src/navigation-icons'
import sheet from './assembly.svg?raw'
import sheetUrl from './assembly.svg?url'
import { attachPaperViewport } from './paper-viewport'

const board = document.getElementById('board')!
board.innerHTML = sheet
document.getElementById('home')!.insertAdjacentHTML('afterbegin',BACK_ICON)
document.querySelector<HTMLAnchorElement>('#download')!.href = sheetUrl
document.querySelector<HTMLImageElement>('#print-sheet')!.src = sheetUrl
document.getElementById('print')!.onclick=()=>window.print()
const svg=board.querySelector('svg')!
const parts=document.querySelector<HTMLSelectElement>('#parts')!
const tip=document.getElementById('tip')!
const buttons=document.querySelectorAll<HTMLButtonElement>('nav [data-view]')
const viewport=attachPaperViewport(board,svg)
const regions:Record<string,[number,number,number,number]> = {
  all:[0,0,420,297],
  front:[9,10,197,142],
  top:[12,139,194,151],
  section:[198,8,213,139],
  detail:[185,132,119,118],
  schedule:[297,157,118,98]
}
const hints:Record<string,string>={
  all:'点图中的序号或明细栏里的名称，找出对应的零件。',
  front:'从正面看，左右把手之间的总宽标为 328 毫米。',
  top:'找到两侧的 A。沿这条线竖直切开，再看剖视图。',
  section:'斜线表示被切到的实体。点序号看零件，圆圈里的锅底可以在局部图放大看。',
  detail:'内锅底既贴着发热盘，也压在中间的感温头上。',
  schedule:'点一行，再切换视图，可以跟着同一零件看它装在哪里。'
}
const relationships:Record<string,string>={
  1:'提手两端固定在锅盖上，握持的位置与盖面留有空隙。',
  2:'锅盖搭在内锅口沿。俯视图右上方的小孔用来排气。',
  3:'内锅底贴着发热盘，正中间抵住感温头。',
  4:'两个把手分装在锅身两侧。剖视图能看到固定处。',
  5:'锅身围住内锅，两者的侧壁之间留有间隙。',
  6:'发热盘与内锅底接触。中间的孔为感温头留出空间。',
  7:'温控器上端的感温头贴住内锅底，外弹簧从下方托住它。',
  8:'弹簧套在温控器外侧，向上顶住感温头。',
  9:'最下方的底座带有支脚，支脚让锅底离开桌面。',
  10:'开关组件位于锅身正面。按键上方是煮饭和保温指示灯。'
}
const rows=[...svg.querySelectorAll<SVGGElement>('#schedule [data-item]')].reverse()
for (const row of rows) {
  const id=row.dataset.item!
  const name=row.querySelectorAll('text')[1].textContent
  parts.add(new Option(id+'　'+name,id))
}
// Color belongs to the reader only. The independent SVG stays monochrome.
for (const suffix of ['', 'd']){
  const hatch=svg.querySelector('#h1'+suffix)!.cloneNode(true) as SVGPatternElement
  hatch.id=suffix?'active-hatch-detail':'active-hatch'
  hatch.querySelector('path')!.setAttribute('stroke','#d84300')
  const base=document.createElementNS(svg.namespaceURI,'rect')
  base.setAttribute('width','2')
  base.setAttribute('height','2')
  base.setAttribute('fill','#ffdfc8')
  hatch.prepend(base)
  svg.querySelector('defs')!.append(hatch)
}
const groups=[...svg.querySelectorAll<SVGGElement>('g[id]')]
const items=svg.querySelectorAll<SVGGElement>('[data-item]')
let currentView='all'
function showsPart(view:string,id:string) {
  return view==='all' || !!svg.querySelector('#'+view+' [data-item="'+id+'"]')
}
function showView(view:string) {
  currentView=view
  for(const group of groups) group.style.display=view==='all'||group.id===view?'':'none'
  for(const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.view===view))
  viewport.fitRegion(...regions[view])
  updateHint()
}

function updateHint(){
  const id=parts.value
  if(!id) {
    tip.textContent=hints[currentView]
  } else if (showsPart(currentView,id)) {
    tip.textContent=relationships[id]
  } else {
    const target=id==='10'?'主视图':'剖视图'
    tip.textContent='这个视图里看不到所选零件，切换到'+target+'可以找到它。'
  }
}

function selectPart(id:string, locate=false) {
  parts.value=id
  for (const item of items) item.classList.toggle('picked',item.dataset.item===id)
  if (locate && id && (currentView==='schedule'|| !showsPart(currentView,id)||viewport.zoomed)) {
    showView(id==='10'?'front':'section')
  } else updateHint()
}

parts.onchange=()=>selectPart(parts.value,true)
svg.addEventListener('click',event=>{
  const id=(event.target as Element).closest<SVGGElement>('[data-item]')?.dataset.item
  if(id) selectPart(parts.value===id?'':id)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.body.classList.contains('modal-open'))selectPart('')
})
for (const button of buttons) button.onclick=()=>showView(button.dataset.view!)
showView(matchMedia('(max-width:700px)').matches?'section':'all')
