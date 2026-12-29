import './host.css'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './common.css'
export const isPartsView = () => new URLSearchParams(location.search).get('view') === 'parts'
export function createLevelSwitch(onChange: (parts: boolean) => void) {
  const container = document.querySelector('#levels')!
  container.innerHTML =
    '<div class="btn-group levels" role="group" aria-label="探索层次">' +
    [
      ['eye', '观察'],
      ['layers', '拆解'],
      ['play-circle', '运行'],
      ['lightbulb', '推理'],
      ['pencil', '创造'],
    ]
      .map(
        ([icon, label], i) =>
          `<button type="button" class="btn level" ${i > 1 ? 'disabled aria-disabled="true" title="暂未开放"' : ''}><i class="bi bi-${icon}" aria-hidden="true"></i>${label}</button>`,
      )
      .join('') +
    '</div>'
  const available = container.querySelectorAll<HTMLButtonElement>('button:enabled')
  function select(parts: boolean) {
    available.forEach((el, i) => el.setAttribute('aria-pressed', String(Number(parts) === i)))
    const url = new URL(location.href)
    if (parts) url.searchParams.set('view', 'parts')
    else url.searchParams.delete('view')
    if (url.href !== location.href) history.replaceState(null, '', url)
  }
  available.forEach((el, i) =>
    el.addEventListener('click', () => {
      select(i === 1)
      onChange(i === 1)
    }),
  )
  select(isPartsView())
  return select
}
