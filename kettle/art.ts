import { part } from '../src/drawing-ink'
import { exteriorDrawing, lineArt as d } from '../src/plate-views'
import cover from './cover.svg?raw'

const shell = '#dcebe6',
  steel = '#c4d3d6',
  dark = '#425967',
  hot = '#e9a16a',
  white = '#fbfcfb'
const fine = (s: string) => d(s, 'none', 0.48)
const nuts = (xs: number[], y: number) =>
  xs
    .map(
      (x) =>
        `<circle cx="${x}" cy="${y}" r="1.65" fill="#eef2f1" stroke="#304555" stroke-width=".6"/>` +
        fine(`M${x - 1} ${y}h2m-1 -1v2`),
    )
    .join('')
const handle =
  d('M51-56H69Q97-56 97-30V11Q97 42 58 43H56V30Q80 29 80 9V-25Q80-39 67-39H51Z', shell) +
  d('M54-40H65Q81-40 81-26V11Q81 29 56 31V36Q87 32 87 9V-29Q87-46 65-46H54Z', dark) +
  fine('M62-53Q94-55 94-29V13M90-13V10M58 33L59 42') +
  d('M60-56V-59H76L79-55Z', dark)
const lid =
  d('M-51-62Q-48-68-14-68V-73Q0-77 14-73V-68Q44-68 51-62V-59H-51Z', white) +
  d('M-14-68V-73Q0-77 14-73V-68Z', dark) +
  fine('M-50-62H49M-42-64H42') +
  d('M42-62H54V-57H42Z', steel) +
  nuts([48], -59.5)
const base =
  d('M-60 79Q-60 73-54 73H54Q60 73 60 79V83H-60Z', dark) +
  fine('M-58 76H58M-59 80H59') +
  d('M-49 83H-37V85H-49ZM37 83H49V85H37Z', dark)
const collar =
  d('M-58 41H58L55 67Q55 71 51 71H-51Q-55 71-55 67Z', steel) +
  fine('M-57 45H57M-55 66H55M-54 69H54')
const side =
  d('M-53-60H53L58 41H-58Z', shell) +
  d('M-54-59H54V-54H-54Z', steel) +
  fine('M-55 38H55M-50-53L-55 36M50-53L55 36')
const gauge =
  d('M-7-33Q0-41 7-33V25Q0 33-7 25Z', white) +
  d('M-4-9H4V24Q0 29-4 24Z', '#9bcfcd') +
  fine('M0-28H4M2-22H4M2-16H4M0-10H4M2-4H4M2 2H4M0 8H4M2 14H4M0 20H4')
const toggle = d('M45 56L76 49L80 53L46 61Z', dark) + d('M58 53L76 49L78 51L59 55Z', hot)
const front =
  part(4, handle) +
  part(1, side + gauge + d('M-53-59L-84-64Q-73-58-62-36L-54-32Z', steel) + fine('M-80-62L-53-56')) +
  part(2, lid) +
  part(10, collar) +
  part(9, toggle) +
  part(12, base)
const end =
  part(
    1,
    side +
      d('M-19-60Q-12-35 0-32Q12-35 19-60L12-64H-12Z', steel) +
      fine('M-12-61Q0-54 12-61M-9-55V-49M9-55V-49'),
  ) +
  part(2, lid) +
  part(10, collar) +
  part(12, base)
const top =
  part(12, d('M-60 0a60 60 0 1 0 120 0a60 60 0 1 0-120 0Z', dark)) +
  part(4, d('M49-10H87Q97-10 97 0T87 10H49Z', shell) + fine('M60-6H87Q94-6 94 0T87 6H60Z')) +
  part(1, d('M-56-19A58 58 0 1 1-56 19L-84 5V-5Z', shell) + d('M-53-16L-80-4V4L-53 16Z', steel)) +
  part(
    2,
    d('M-51 0A51 51 0 1 0 51 0A51 51 0 1 0-51 0Z', white) +
      fine('M-46 0A46 46 0 1 0 46 0A46 46 0 1 0-46 0Z') +
      d('M-14 0A14 14 0 1 0 14 0A14 14 0 1 0-14 0Z', dark) +
      d('M42-7H54V7H42Z', steel),
  )
export const exterior = exteriorDrawing({
  slug: 'kettle',
  cover,
  bounds: [181, 160, 120, 6.5],
  views: [
    `<g transform="translate(0 -5)">${front}</g>`,
    `<g transform="translate(0 -5)">${end}</g>`,
    top,
  ],
  marks: [
    [2, [2, -71], '壶盖', -89, false],
    [4, [92, 0], '手柄', -76, true],
    [1, [-33, 8], '壶身', 32, false],
    [9, [73, 53], '开关', 40, true],
    [12, [-29, 84], '供电座', 97, false],
  ],
})

export const section: Record<number, string> = {
  1:
    d('M-51-60H51L56 39H-56Z', '#eff5f3', 0.43, '#8da9af') +
    fine('M-49-57H49M-50-52H50M-51 36H52') +
    d(
      'M-55-60H-49V-55L-80-62Q-68-49-60-34L-50-30L-54 40H-58L-54-28L-62-31Q-73-54-85-65L-55-60ZM49-60H54L59 40H54Z',
      shell,
    ) +
    fine(
      'M-52-28L-56 37M51-58L56.5 38M-82-63L-53-58M-54-26L-50-23M-55-8L-51-5M-56 8L-52 11M-57 25L-53 28M50-44L54-41M51-26L55-23M52-8L56-5M53 11L57 14M54 28L58 31',
    ) +
    d('M-59 38H-53V42H-59ZM53 38H59V42H53Z', steel),
  2: lid + d('M-44-59H-39V-55H39V-59H44V-53H-44Z', steel) + fine('M-33-58H32'),
  3:
    d('M-53-55H-48L-50-30H-55Z', steel) +
    Array.from({ length: 10 }, (_, i) =>
      fine(`M${-52.8 - 0.18 * i} ${-53 + 2.2 * i}l4.4 1.3`),
    ).join('') +
    d('M-54-56H-47V-53H-54ZM-56-32H-49V-29H-56Z', dark),
  4: handle + nuts([59], -48) + nuts([62], 36),
  5:
    d('M36-49H43Q48-49 48-44V51H46V-43Q46-47 42-47H36ZM36-42H40V51H42V-42Q42-44 40-44H36Z', steel) +
    d('M38 36H43V44H38ZM45 36H50V44H45Z', dark),
  6:
    d('M-54 39H40V44H-52V41H-54ZM48 39H54V42H52V44H48Z', steel) +
    fine('M-52 41H39M-39 42H36') +
    d('M-35 44H-23V46H-35ZM23 44H35V46H23Z', '#b0c2c7'),
  7:
    '<path d="M-29 50C-28 43 28 43 29 50" fill="none" stroke-width="3.5" stroke="#d9a478" stroke-dasharray="1.6 1.6"/>' +
    [-29, 29]
      .map(
        (x) =>
          `<g transform="translate(${x} 50)">` +
          d('M-4.8-4.5H4.8V1Q4.8 5 0 5T-4.8 1Z', hot) +
          d('M-1.8 0A1.8 1.8 0 1 0 1.8 0A1.8 1.8 0 1 0-1.8 0Z', dark) +
          fine('M-3.5-3H3.5') +
          '</g>',
      )
      .join(''),
  8:
    d('M35 50H52V65H22V56H35Z', white) +
    d('M36 51H51V56H36Z', '#cce6e5') +
    d('M36 56Q44 52 51 56L51 57Q44 53 36 57Z', hot, 0.65) +
    d('M37 58H48V63H37Z', dark) +
    nuts([27], 61),
  9: toggle + nuts([49], 57),
  10:
    d('M-59 42H-55L-52 65H-15V71H-54ZM59 42H55L54 54H58ZM57 60H53V65H15V71H54Z', steel) +
    fine('M-53 68H-16M16 68H53') +
    nuts([-40, 40], 68),
  11:
    d('M-16 66V55H-11V51H11V55H16V66H11V60H-11V66Z', dark) +
    d('M-11 60H-8V70H-11ZM8 60H11V70H8Z', hot) +
    d('M-6 60H6V64H-6Z', steel) +
    fine('M-14 55H14M-10 53H10'),
  12:
    base +
    d('M-15 73V65H-12V71H-7V64H7V71H12V65H15V73Z', steel) +
    d('M-3 64H3V71H-3Z', hot) +
    fine('M-54 76H-18L-13 80H19L23 76H53'),
}
export const stack = [12, 10, 11, 7, 6, 4, 1, 3, 5, 8, 9, 2]
