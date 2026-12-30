import { ease, group, move, setDrawingAttribute } from './assembly-ink'

// The illustration compresses cooking time. Heights and colour are qualitative.
export function cookingState(p: number) {
  const release = ease(p, 77, 79.6)
  const latched = ease(p, 0.3, 4.5) * (1 - release)
  const heating = p >= 4.4 && p < 78.4
  const warm = p >= 78.4
  const steam = ease(p, 24, 37) * (1 - ease(p, 60, 84))
  const boil = ease(p, 18, 34) * (1 - ease(p, 48, 67))
  const swell = ease(p, 20, 73)
  const water = ease(p, 18, 69)
  const temperature = ease(p, 10, 32) * 0.52 + ease(p, 67, 77) * 0.48 - ease(p, 81, 100) * 0.65
  const heat = ease(p, 4.4, 12) * (1 - ease(p, 78.4, 82))
  return { p, latched, heating, warm, steam, boil, swell, water, temperature, heat }
}
export type CookingState = ReturnType<typeof cookingState>

function noise(index: number) {
  const f = Math.sin(index * 17.374 + 12.3) * 22745.29
  return f - Math.floor(f)
}

// A single rounded, asymmetrical grain in the cut plane.
const GRAIN_PATH = 'M-2.35 0C-2.35 -1.43 2.14 -1.63 2.36 -.18C2.61 1.37 -2.23 1.64 -2.35 0Z'
function grain(x: number, y: number, angle: number, size: number, horizontal = false) {
  const transform = `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(1)}) scale(${size.toFixed(2)})`
  return horizontal
    ? `<use href="#slice-grain" transform="${transform}"/>`
    : `<path transform="${transform}" d="${GRAIN_PATH}"/>`
}

function drawRiceBed() {
  let content = ''
  for (let j = 0; j < 7; j++) {
    const count = j < 1 ? 18 : j < 2 ? 20 : 21
    for (let i = 0; i < count; i++) {
      const n = i + 24 * j
      const x = (i - (count - 1) / 2) * 4.72 + (noise(n) - 0.5) * 1.55 + Math.sin(j * 11) * 0.84
      const level = 77 - j * 2.24
      const y =
        level -
        noise(n + 47) * (j === 6 ? 2 : 0.95) +
        Math.min(j * 0.3, 1) * 0.51 * Math.sin(x * 0.23)
      content += grain(
        x,
        y,
        (noise(n + 93) - 0.5) * (j === 0 ? 20 : 68),
        0.84 + noise(n + 46) * 0.2,
      )
    }
  }
  return content
}
function drawGrainsInSlice() {
  let content = ''
  // Jittered sunflower layout avoids a rectangular lattice inside the circular cut.
  for (let i = 0; i < 337; i++) {
    const radius = Math.sqrt(i + 0.3) * 2.61
    const angle = i * 2.399963
    content += grain(
      Math.sin(angle) * radius,
      Math.cos(angle) * radius,
      noise(i + 29) * 180,
      1.08 + 0.24 * noise(i),
      true,
    )
  }
  return content
}
function createBubbles(parent: SVGGElement, fromAbove: boolean) {
  const g = group(parent, 'bubbles')
  const bubbles = Array.from({ length: fromAbove ? 26 : 22 }, (_, i) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
    const a = noise(i + 6) * Math.PI * 2
    const radius = Math.sqrt(noise(i + 4)) * 44
    const x = fromAbove ? Math.cos(a) * radius : (noise(i + 4) - 0.5) * 91
    const y = fromAbove ? Math.sin(a) * radius : 0
    g.append(node)
    return {
      node,
      x,
      y,
      offset: noise(i + 79),
      speed: 0.32 + 0.15 * noise(i + 92),
      size: 0.7 + noise(i + 96) * 1.25,
    }
  })
  return ({ p, boil }: CookingState, surface = 0, rice = 0) => {
    g.style.opacity = String(boil)
    if (!boil) return
    for (const { node, x, y, offset, speed, size } of bubbles) {
      const t = (p * speed + offset) % 1
      const r = size * Math.sin(t * Math.PI) ** 0.65 * boil
      setDrawingAttribute(node, 'cx', String(x + Math.sin(p * 1.8 + offset * 34) * 0.63))
      setDrawingAttribute(node, 'cy', String(fromAbove ? y : move(rice + 1, surface + 1, t)))
      setDrawingAttribute(node, 'r', String(fromAbove ? r * 1.7 : r))
    }
  }
}

export function createPanContents(parent: SVGGElement) {
  const contents = group(parent, 'contents')
  const pool = group(contents, 'water', '<path/><path class="waterline"/>')
  const fill = pool.firstElementChild!
  const line = pool.lastElementChild!
  const bedFill = group(contents, 'bed-fill', '<path/>')
  const bed = group(contents, 'rice', drawRiceBed())
  const transfer = group(contents, 'transfer')
  const marks = [-33, -18, 18, 33].map((x) =>
    group(transfer, 'heat-path', `<path d="M${x - 1.9} 1.6l1.9 -1.6 1.9 1.6"/>`),
  )
  const bubbles = createBubbles(contents, false)
  const vapour = group(contents, 'vapour')
  const curls = Array.from({ length: 7 }, () => {
    const curl = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    vapour.append(curl)
    return curl
  })
  return (state: CookingState) => {
    const { p, water, swell, steam, boil } = state
    const surface = 42 + water * 25
    const top = 62 - swell * 13.4
    const width = 53.4 - ((surface - 25) * 2) / 42
    const wobble = boil * 0.66
    let path = `M${-width} ${surface}`
    for (let i = 0; i < 12; i++) {
      path += ` q${width / 12} ${wobble * Math.sin(p * 2 + i * 2.4)} ${width / 6} 0`
    }
    setDrawingAttribute(fill, 'd', path + 'L51.4 67Q51 78.5 40 78.5H-40Q-51 78.5 -51.4 67Z')
    setDrawingAttribute(line, 'd', path)
    pool.style.opacity = String(1 - ease(p, 49, 68))
    const border = 53.4 - ((top + 1 - 25) * 2) / 42
    setDrawingAttribute(
      bedFill.firstElementChild!,
      'd',
      `M${-border} ${top + 1}H${border}L51.4 67Q51 78.5 40 78.5H-40Q-51 78.5 -51.4 67Z`,
    )
    bedFill.style.opacity = String(ease(p, 39, 67) * 0.86)
    const power = state.heat * (1 - ease(p, 26, 33))
    transfer.style.opacity = String(power)
    if (power)
      marks.forEach((mark, index) => {
        const t = (p * 0.23 + (index % 3) * 0.26) % 1
        setDrawingAttribute(mark, 'transform', `translate(0 ${76.5 - t * 20})`)
        mark.style.opacity = String(Math.sin(t * Math.PI) ** 0.6)
      })
    setDrawingAttribute(
      bed,
      'transform',
      `translate(0 78.5) scale(1 ${1 + swell * 0.82}) translate(0 -78.5)`,
    )
    bubbles(state, Math.min(surface, top), top)
    vapour.style.opacity = String(steam)
    if (!steam) return
    const source = Math.min(surface, top) - 2
    curls.forEach((curl, i) => {
      const t = (p * 0.17 + noise(i + 38)) % 1
      const x = (i - 3) * 12 + Math.sin(p * 0.85 + i * 9) * 2
      const y = move(source, 24 + Math.abs(x) * 0.11, t)
      const wave = Math.sin(p * 1.2 + i * 2) * 2
      setDrawingAttribute(curl, 'd', `M${x} ${y}q${wave + 1} -2.5 .3 -5t.6 -5`)
      curl.style.opacity = String(0.8 * Math.sin(Math.PI * t))
    })
  }
}

export function createHorizontalCut(layer: SVGGElement) {
  // B–B at y=68 in the sheet's coordinates. The switch in front is omitted.
  const cut = group(
    layer,
    'transverse',
    `
    <defs><path id="slice-grain" d="${GRAIN_PATH}"/></defs>
    <circle class="shell-ring" r="63.35"/><circle class="lining-ring" r="57.1"/>
    <circle class="pot-ring" r="52"/><circle class="slice-rice" r="51.3"/>
    <circle class="slice-water" r="51.3"/>`,
  )
  cut.dataset.role = 'cross-section'
  const water = cut.querySelector<SVGCircleElement>('.slice-water')!
  group(cut, 'rice', drawGrainsInSlice())
  const grainShape = cut.querySelector('#slice-grain')!
  const bubbles = createBubbles(cut, true)
  return (state: CookingState) => {
    const { swell, p } = state
    water.style.opacity = String(1 - ease(p, 32, 72))
    setDrawingAttribute(grainShape, 'transform', `scale(${0.69 + 0.31 * swell})`)
    bubbles(state)
  }
}
