import { writeFileSync } from 'node:fs'
import { mouseShell } from '../mouse/outline.ts'

const cover = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-56 -54 112 92" fill="none" stroke-linecap="round" stroke-linejoin="round">
${mouseShell()}
</svg>`
writeFileSync(new URL('../mouse/exterior.svg', import.meta.url), cover)
