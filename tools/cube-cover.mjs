import { writeFileSync } from 'node:fs'
import { defs, mechanism, makeFace, red } from '../cube/mechanism.ts'
const cover = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-70 -70 140 140" fill="none" stroke-linecap="round" stroke-linejoin="round">
${defs}
<clipPath id="face"><path d="M-69 -69H21V-21H-21V21H-69Z"/></clipPath>
<clipPath id="cut"><path d="M21 -69V-21H-21V21H-69V69H69V-69Z"/></clipPath>
<g clip-path="url(#face)">${makeFace(red)}</g>
<g clip-path="url(#cut)">${mechanism}</g>
<path d="M0 -20V68M-20 0H68" stroke="#42616e" stroke-width=".3" stroke-dasharray="10 2 .5 2"/>
</svg>`
writeFileSync(new URL('../cube/cover.svg', import.meta.url), cover)
