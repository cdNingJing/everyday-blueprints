import { mouseBase, mousePoint, mouseSkirt, palmPanel, keyPanel, rubberWheel } from './outline'
import { callout,line, path } from '../src/drawing-ink'

type Plan = (...ids:number[])=>string

// Bring the existing wiring and battery plan into the shell's drawing plane.
// Successive offsets in this section are diagram heights, not measured dimensions.
function layer(height:number,content:string){
 const [a,b]=mousePoint(1,0,0)
 const [c,d]=mousePoint(0,1,0)
 const [,y]=mousePoint(0,0,height)
 return `<g transform="matrix(${a} ${b} ${c} ${d} 0 ${y})">${content}</g>`
}

function buttonHousing(x:number,plan:Plan){
 const side=path(line([
  mousePoint(x-3.25,-36,8.5),mousePoint(x+3.25,-36,8.5),
  mousePoint(x+3.25,-36,12),mousePoint(x-3.25,-36,12),
  mousePoint(x-3.25,-23,12),mousePoint(x-3.25,-23,8.5),
  mousePoint(x-3.25,-36,8.5),
 ]),'#99b3be','#253d46',.46)
 const [u,v]=mousePoint(x,-33.2,12.5)
 return side+layer(12,plan(x<0?7:9))+
 `<ellipse cx="${u}" cy="${v}" rx="1.8" ry="1.1" fill="#ed8035" stroke="#293943" stroke-width=".45"/>`
}

function floatingKey(side:number){
 const [x,y]=mousePoint(side*16.25,-33.2,12.5)
 return `<path d="M${x-1.5} ${y-5}v5q1.5 1.3 3 0v-5" fill="#acc3ca" stroke="#1b3644" stroke-width=".56"/>`+
 keyPanel(side)
}
export function mountClosure(group:SVGGElement,plan:Plan) {
 group.innerHTML =
  mouseBase()+
  layer(7,plan(4))+layer(8.5,plan(4,5,6,8,10,11,19,20,16,17))+
  layer(10,plan(18))+layer(14,plan(18))+
  buttonHousing(16.25,plan)+buttonHousing(-16.25,plan)+
  `<g class="bridge">${layer(16,plan(21))}</g>`+
  mouseSkirt(true)+
  `<g class="opening">${mouseSkirt()}</g>
   <g class="post-lines" stroke="#ad5525" stroke-width=".6" stroke-dasharray="2 1.5">
    ${[-16.25,16.25].map(x=>{
      const [u,v]=mousePoint(x,-33.2,12.5)
      return `<path d="M${u} ${v}v-38"/>`
    }).join('')}
   </g>
   <g class="grip">${palmPanel()}</g>
   <g class="keys">${floatingKey(1)+floatingKey(-1)}</g>
   ${rubberWheel()}`
 const select=(cls:string)=>group.querySelector('.'+cls)!
 const bridge=select('bridge'),grip=select('grip'),keys=select('keys'),opening=select('opening'),guides=select('post-lines')
 return (bracket:number,buttons:number,palm:number,tall:boolean)=>{
   const k=(tall?1.84:2.04)-palm*.28
   const cy=(tall?308:106)+k*(9+19*palm)
   group.setAttribute('transform',`translate(${tall?150:371} ${cy}) scale(${k})`)
   bridge.setAttribute('transform',`translate(0 ${-bracket*17})`)
   keys.setAttribute('transform',`translate(0 ${-buttons*38})`)
   grip.setAttribute('transform',`translate(0 ${-palm*38})`)
   opening.setAttribute('opacity',String(1-palm))
   guides.setAttribute('opacity',String(buttons))
 }
}

// The open plan stays beside the descending keys so the two contact points
// remain visible even when the shell hides them.
export function closureLabels(x:number,y:number,k:number,tall:boolean){
 const margin=tall?134:110
 const tag=(a:number,b:number,v:number,name:string,right=false)=>
  callout([x+a*k,y+b*k],x+(right?margin:-margin),y+v,name,right?'end':'start',false,{clearance:11})
 return tag(-16.25,-33.2,-66,'7 左微动')+
  tag(16.25,-33.2,-66,'9 右微动',true)+
  tag(-9,20.5,56,'18 电池')+
  tag(19,-12,42,'21 支架',true)
}
