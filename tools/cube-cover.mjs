import { writeFileSync } from 'node:fs'
import { assembledCube, axonDefs } from '../cube/axon.ts'

const cover = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-108 -108 216 216" fill="none" stroke-linecap="round" stroke-linejoin="round">
${axonDefs()}
${assembledCube()}
</svg>`
writeFileSync(new URL('../cube/cover.svg', import.meta.url), cover)
