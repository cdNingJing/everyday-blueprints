import { writeFile } from 'node:fs/promises'
import { createLogoArtwork, duration, getCompletedInk } from '../logo/artwork.js'

// Render the same final frame without the player or hidden construction circles.
const artwork = createLogoArtwork('pearl', true)
const frame = artwork.frameAt(duration / 1000)
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="52 11 1518 976">
<title>万物图纸 · 鹤望兰</title>
<g style="--glint:${artwork.glint}">${artwork.paint}</g>
<g opacity="${frame.inkOpacity}" style="--wire:${frame.inkColor}">${getCompletedInk()}</g>
</svg>\n`
await writeFile(
  new URL('../public/mark.svg', import.meta.url),
  svg.replaceAll('<path ', '\n<path '),
)
