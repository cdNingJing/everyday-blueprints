import { ease, group, move, setDrawingAttribute } from './assembly-ink'

// The illustration compresses cooking time. Heights and colour are qualitative.
export function cookingState(p: number) {
  const release = ease(p, 77, 79.6)
  const latched = ease(p, 3, 6) * (1 - release)
  const heating = p >= 5.9 && p < 78.4
  const warm = p >= 78.4
  const steam = ease(p, 24, 37) * (1 - ease(p, 60, 84))
  const boil = ease(p, 20, 34) * (1 - ease(p, 48, 69))
  const swell = ease(p, 20, 73)
  const water = ease(p, 18, 69)
  const temperature = ease(p, 10, 32) * 0.52 + ease(p, 67, 77) * 0.48 - ease(p, 81, 100) * 0.65
  const heat = ease(p, 6, 17) * (1 - ease(p, 78, 88))
  return { p, latched, heating, warm, steam, boil, swell, water, temperature, heat }
}
export type CookingState = ReturnType<typeof cookingState>

function noise(index: number) {
  const f = Math.sin(index * 17.374 + 12.3) * 22745.29
  return f - Math.floor(f)
}

// A single rounded, asymmetrical grain in the cut plane.
function grain(x: number, y: number, angle: number, size: number) {
  return `<path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(1)}) scale(${size.toFixed(2)})"
  d="M-2.35 0C-2.35 -1.43 2.14 -1.63 2.36 -.18C2.61 1.37 -2.23 1.64 -2.35 0Z"/>`
}

function drawRiceBed() {
  let content = ''
  for (let j = 0; j < 7; j++) {
    const count = j < 1 ? 18 : j < 2 ? 20 : 21
    for (let i = 0; i < count; i++) {
      const n = i + 24 * j
      const x = (i - (count - 1) / 2) * 4.72 + (noise(n) - 0.5) * 0.72
      const y = 77 - (j * 2.12 + noise(n + 47) * 0.85) + 0.31 * Math.sin(x * 0.23)
      content += grain(x, y, (noise(n + 93) - 0.5) * 45, 0.86 + noise(n + 46) * 0.13)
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
  const bed = group(contents, 'rice', drawRiceBed())
  const bubbles = createBubbles(contents, false)
  const vapour = group(contents, 'vapour')
  const curls = Array.from({ length: 7 }, () => {
    const curl = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    vapour.append(curl)
    return curl
  })
  return (state: CookingState) => {
    const { p, water, swell, steam, boil } = state
    const surface = 42 + water * 29
    const top = 62 - swell * 14
    const width = 53.4 - ((surface - 25) * 2) / 42
    const wobble = boil * 0.66
    let path = `M${-width} ${surface}`
    for (let i = 0; i < 12; i++) {
      path += ` q${width / 12} ${wobble * Math.sin(p * 2 + i * 2.4)} ${width / 6} 0`
    }
    setDrawingAttribute(fill, 'd', path + 'L51.4 67Q51 78.5 40 78.5H-40Q-51 78.5 -51.4 67Z')
    setDrawingAttribute(line, 'd', path)
    pool.style.opacity = String(1 - ease(p, 49, 68))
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
      const y = move(source, 23, t)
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
    <circle class="shell-ring" r="63.35"/><circle class="lining-ring" r="57.1"/>
    <circle class="pot-ring" r="52"/><circle class="slice-rice" r="51.3"/>
    <circle class="slice-water" r="51.3"/>`,
  )
  cut.dataset.role = 'cross-section'
  const water = cut.querySelector<SVGCircleElement>('.slice-water')!
  const grains = group(cut, 'rice', drawGrainsInSlice())
  const bubbles = createBubbles(cut, true)
  const grainNodes = Array.from(grains.children)
  const grainSizes = grainNodes.map((node) => node.getAttribute('transform'))
  let lastSize = -1
  return (state: CookingState) => {
    const { swell, p } = state
    water.style.opacity = String(1 - ease(p, 32, 72))
    const size = Math.round((0.69 + 0.31 * swell) * 100)
    if (size !== lastSize) {
      lastSize = size
      grainNodes.forEach((grain, i) =>
        grain.setAttribute('transform', grainSizes[i] + ' scale(' + size / 100 + ')'),
      )
    }
    bubbles(state)
  }
}
