import { RESET_ICON, DRAG_ICON } from './navigation-icons'
import full from 'bootstrap-icons/icons/fullscreen.svg?raw'
import normal from 'bootstrap-icons/icons/fullscreen-exit.svg?raw'
import layers from 'bootstrap-icons/icons/layers-half.svg?raw'
import mouse from 'bootstrap-icons/icons/mouse.svg?raw'
import { setupExhibitNavigation } from './exhibit'

export function renderPlayer(name: string, subtitle: string, symbol: string, detail: string) {
  document.querySelector('#app')!.innerHTML =
    `<header class="d-flex align-items-center justify-content-between">
        <div class="identity d-flex align-items-center">
          <a
            class="btn tool exhibit-home"
            href="../index.html"
            aria-label="返回首页"
            title="返回首页"
          ></a>
          <span class="vr" aria-hidden="true"></span>
          ${symbol}
          <h1>${name}<small>${subtitle}</small></h1>
        </div>
        <div id="levels" class="btn-group" role="group" aria-label="查看方式">
          <button class="btn" type="button" data-view="whole">观察</button>
          <button class="btn" type="button" data-view="parts">拆解</button>
        </div>
        <div class="tools d-flex align-items-center">
          <button class="btn tool" id="inside" aria-pressed="false"><span></span>全景</button>
          <button class="btn tool" id="reset" aria-label="复位视角" title="复位视角"></button>
          <button class="btn tool" id="full" aria-label="全屏" title="全屏"></button>
        </div>
      </header>
      <main>
        <div id="viewport">
          <canvas
            id="studio"
            tabindex="0"
            aria-label="${name}三维结构。拖动旋转视角，方向键调整视角，滚轮或双指缩放，右键拖动平移。回车键选择零件。"
          ></canvas>
          <div id="part-callouts" role="list" aria-label="当前画面中的零件" hidden></div>
        </div>
        <article>
          <div class="eyebrow d-flex align-items-center">
            <span id="part"></span><span id="mode"></span>
          </div>
          <h2 id="chapter" aria-live="polite"></h2>
          <p id="caption"></p>
          ${detail}
        </article>

        <div class="tips d-flex align-items-center justify-content-center">
          <span id="hand"></span>拖动旋转<span class="divider"></span><span id="mouse"></span
          ><span id="zoom">滚轮缩放</span><span class="divider"></span
          ><span>点选零件</span>
        </div>
      </main>
      <footer>
        <button class="btn rounded-circle" id="play" aria-label="播放" title="播放"></button>
        <div id="timeline">
          <div id="ruler" aria-hidden="true"></div>
          <input
            class="form-range"
            type="range"
            id="progress"
            min="0"
            max="100"
            value="0"
            step="0.1"
            aria-label="装配探索进度"
          />
          <nav aria-label="结构阶段"></nav>
        </div>
        <output for="progress"><span id="percent">0</span><small>%</small></output>
      </footer>`
  const el = (id: string) => document.getElementById(id)!
  el('inside').querySelector('span')!.innerHTML = layers
  el('hand').innerHTML = DRAG_ICON
  el('mouse').innerHTML = mouse
  if (matchMedia('(pointer:coarse)').matches) {
    el('zoom').textContent = '双指缩放'
  }
  el('reset').innerHTML = RESET_ICON
  const screen = el('full')
  screen.innerHTML = full
  screen.hidden = !document.fullscreenEnabled
  screen.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  document.addEventListener('fullscreenchange', () => {
    screen.innerHTML = document.fullscreenElement ? normal : full
    screen.title = document.fullscreenElement ? '退出全屏' : '全屏'
    screen.setAttribute('aria-label', screen.title)
  })
  return setupExhibitNavigation()
}
