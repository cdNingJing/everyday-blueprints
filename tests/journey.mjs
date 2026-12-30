import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = process.env.APP_URL
  ? null
  : await preview({ preview: { port: 5189, host: '127.0.0.1' } })
const url = process.env.APP_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-webgl'] })
const folder = process.env.CAPTURE_DIR
const errors = []
const routes = {
  logo: '/logo/',
  cube: '/cube/',
  mouse: '/mouse/',
  'rice-cooker': '/rice-cooker-drawing/',
  fan: '/fan/',
  kettle: '/kettle/',
  fridge: '/fridge/',
}
const modes = ['sheet', 'motion', 'operation']
const exteriorPart = { cube: '2', mouse: '22', kettle: '2', fridge: '2' }
const stage = 'svg#plate-stage, #plate-stage > svg'
const han = /\p{Script=Han}/u

function monitorPage(page) {
  page.setDefaultTimeout(8000)
  page.on('pageerror', (error) => errors.push(page.url() + ' ' + error.message))
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url() + ' ' + res.status())
  })
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (/(?:^|\/)(?:three(?:[./_-]|$)|OrbitControls|STLLoader)|\.stl$/i.test(path))
      errors.push('Unexpected 3D asset ' + path)
  })
}

async function drag(page, mobile, from, to) {
  if (!mobile) {
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(to.x, to.y, { steps: 6 })
    await page.mouse.up()
    return
  }
  const session = await page.context().newCDPSession(page)
  const dispatch = (type, point) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] })
  await dispatch('touchStart', from)
  for (let step = 1; step <= 6; step++) {
    await dispatch('touchMove', {
      x: from.x + ((to.x - from.x) * step) / 6,
      y: from.y + ((to.y - from.y) * step) / 6,
    })
  }
  await dispatch('touchEnd')
  await session.detach()
}

async function checkLayout(page, gallery = false) {
  const issues = await page.evaluate((gallery) => {
    const problems = []
    if (document.querySelector('canvas')) problems.push('canvas')
    if (document.documentElement.scrollWidth > innerWidth + 1) problems.push('horizontal scroll')
    if (!gallery && document.documentElement.scrollHeight > innerHeight + 1)
      problems.push('vertical scroll')
    for (const el of document.querySelectorAll(
      'button,a.btn,select,#board,#drawing-area #plate-stage,#travel,#motion-part,#motion-tip',
    )) {
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height || !el.checkVisibility()) continue
      const name = el.id || el.innerText
      if (el.matches('button,a.btn') && !/\p{Script=Han}/u.test(el.innerText))
        problems.push('missing Chinese label ' + name)
      if (
        !gallery &&
        (rect.left < -1 ||
          rect.top < -1 ||
          rect.right > innerWidth + 1 ||
          rect.bottom > innerHeight + 1)
      )
        problems.push('clipped ' + name)
    }
    return problems
  }, gallery)
  assert.deepEqual(
    issues,
    [],
    page.url() + ' ' + JSON.stringify(page.viewportSize()) + ' ' + issues,
  )
}

async function checkFavicon(page) {
  const icon = page.locator('link[rel~="icon"]')
  assert.equal(await icon.getAttribute('href'), '/favicon.svg', page.url())
}

async function checkDirectory(page) {
  await checkFavicon(page)
  await page.locator('link[rel~="icon"]').evaluate(async (icon) => {
    const image = new Image()
    image.src = icon.href
    await image.decode()
  })
  await page.locator('.specimen').first().waitFor()
  const items = await page
    .locator('.specimen')
    .evaluateAll((links) => links.map((link) => [link.dataset.id, link.getAttribute('href')]))
  assert.deepEqual(items, Object.entries(routes))
  const covers = page.locator('.specimen img')
  assert.equal(await covers.count(), items.length)
  assert.equal(await page.locator('.specimen[data-id="logo"] img').getAttribute('src'), '/mark.svg')
  for (const cover of await covers.all()) {
    assert.match(await cover.getAttribute('src'), /\.svg(?:[?#]|$)/i)
    await cover.evaluate((image) => image.decode())
  }
  await checkLayout(page, true)
}

async function checkLogo(page, use, shot, mobile) {
  const mark = page.locator('.logo-art')
  await checkLayout(page)
  const timeline = page.locator('#timeline')
  const play = page.locator('#play')
  const paint = mark.locator('#surfaces')
  await mark.waitFor()
  const checkTheme = async (theme) => {
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
    for (const id of ['light', 'dark']) {
      assert.equal(await page.locator('#' + id).getAttribute('aria-pressed'), String(id === theme))
    }
  }
  await checkTheme('light')
  assert.equal(await page.locator('canvas').count(), 0)
  await timeline.fill('400')
  assert.ok(await mark.locator('#sketch path').count())
  assert.equal(await paint.locator('path').count(), 0)
  await shot('logo-sketch')
  await use(play)
  await page.waitForFunction(() => document.querySelector('#timeline').valueAsNumber > 400)
  await use(play)
  assert.equal(await play.getAttribute('aria-label'), '播放')

  const colors = () =>
    paint
      .locator('stop')
      .evaluateAll((stops) => stops.map((stop) => stop.getAttribute('stop-color')))
  await timeline.fill('800')
  const guide = await mark.locator('#guides [stroke-dasharray]').first().elementHandle()
  const firstPath = paint.locator('path').first()
  const original = await firstPath.elementHandle()
  const before = await colors()
  const track = await timeline.boundingBox()
  const point = (at) => ({ x: track.x + track.width * at, y: track.y + track.height / 2 })
  await drag(page, mobile, point(0.8), point(0.9))
  assert.ok(Math.abs(Number(await timeline.inputValue()) - 900) < 50, 'logo timeline drag')
  // Normalize the endpoint to account for the slider thumb and whole-pixel pointer coordinates.
  await timeline.fill('900')
  assert.ok(await guide.evaluate((path) => path.isConnected))
  await guide.dispose()
  assert.ok(await firstPath.evaluate((current, initial) => current === initial, original))
  await original.dispose()
  const after = await colors()
  assert.equal(after.length, before.length)
  assert.ok(
    after.some((color, i) => color && before[i] && color !== before[i]),
    'static gradients',
  )

  await timeline.fill('1000')
  assert.ok(await paint.locator('path').count())
  const pearl = await colors()
  await shot('logo-complete')
  await page.locator('#palette').selectOption('silver')
  assert.notDeepEqual(await colors(), pearl)
  for (const theme of ['dark', 'light']) {
    await use(page.locator('#' + theme))
    await checkTheme(theme)
    assert.equal(await timeline.inputValue(), '1000')
  }
  await use(page.locator('#replay'))
  await page.waitForFunction(() => {
    const progress = document.querySelector('#timeline').valueAsNumber
    return progress > 0 && progress < 400
  })
  await use(page.locator('a[href="/"]'))
  await page.locator('#objects').waitFor()
}

async function checkDefaultSheet(page) {
  await page.locator('#board > svg').waitFor()
  assert.deepEqual(await page.locator('.modes button').allInnerTexts(), [
    '完整图纸',
    '装配动画',
    '工作演示',
  ])
  assert.equal(await page.locator('.modes [aria-pressed="true"]').getAttribute('id'), 'to-sheet')
  assert.equal(await page.locator('#motion').isVisible(), false)
}

async function checkMode(page, mode) {
  await page.locator('#to-' + mode + '[aria-pressed="true"]').waitFor()
  assert.equal(await page.locator('[id^="to-"][aria-pressed="true"]').count(), 1)
  const svg = page.locator(stage)
  await svg.waitFor()
  assert.ok(await svg.locator('path,rect,circle,polygon,line,use').count(), 'empty ' + mode)
  await checkLayout(page)
}

async function checkCubeAssemblyOrder(page, travel) {
  const snapshots = []
  for (const at of [0, 20, 33, 39, 48, 60, 79, 100]) {
    await travel.fill(String(at))
    for (const [selector, fittedAt] of [
      ['.insert-screw', 48],
      ['.insert-cap', 60],
    ]) {
      const opacity = await page
        .locator('#cube-axon ' + selector)
        .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).opacity))
      assert.ok(
        opacity.length && opacity.every((value) => value === (at >= fittedAt ? '1' : '0')),
        selector + ' visibility at ' + at,
      )
    }
    snapshots.push(
      await page.locator(stage).evaluate((svg) => {
        const parts = [
          '.housing',
          '.spring',
          '.washer',
          '.screw',
          '.cap',
          '.wing,.block[data-part="6"]',
          '.block[data-part="7"]',
        ]
        return parts.map((selector) =>
          [...svg.querySelectorAll(selector)].map((node) => {
            // Compare local offsets independently of each diagram's automatic zoom.
            const { e, f } = node.transform.baseVal.consolidate().matrix
            return [e, f]
          }),
        )
      }),
    )
  }
  // The clips flex at the mouth, then spring back inside the grooves, in either direction.
  const cap = page.locator('#section .right-branch .cap path')
  const profileAt = async (value) => {
    await travel.fill(String(value))
    return cap.getAttribute('d')
  }
  const open = await profileAt(48)
  const flexed = await profileAt(57)
  assert.notEqual(flexed, open)
  assert.equal(await profileAt(60), open)
  assert.equal(await profileAt(57), flexed)
  const context = page.locator('#section .other-branches')
  assert.equal(await context.getAttribute('opacity'), '0')
  await travel.fill('67')
  assert.equal(await context.getAttribute('opacity'), '1')

  // Each set of pieces stays loose until its own step, then stays in its final position.
  const loose = snapshots[0]
  const fitted = snapshots.at(-1)
  for (const [part, positions] of fitted.entries()) {
    assert.notDeepEqual(
      positions,
      loose[part],
      'stationary cube part ' + [2, 3, 8, 4, 5, 6, 7][part],
    )
    for (const [step, snapshot] of snapshots.entries())
      assert.deepEqual(snapshot[part], step > part ? positions : loose[part])
  }
}

async function checkCubeTurn(page, travel) {
  const sample = async (at) => {
    await travel.fill(String(at))
    return page.locator(stage).evaluate((svg) => {
      const { a, b } = svg.querySelector('#turning-layer').getCTM()
      const pieces = svg.querySelectorAll('#elevation .cube-piece[data-cell]')
      const positions = {}
      for (const piece of pieces) {
        const { e, f } = piece.getCTM()
        positions[piece.dataset.cell] = [e, f]
      }
      return {
        angle: Math.round((Math.atan2(b, a) * 180) / Math.PI),
        count: pieces.length,
        positions,
      }
    })
  }
  const start = await sample(0)
  const half = await sample(24)
  const aligned = await sample(48)
  assert.deepEqual([start.angle, half.angle, aligned.angle], [0, 45, 90])
  const lower = Object.keys(start.positions).filter((cell) => !cell.endsWith(',1'))
  assert.equal(lower.length, 17)
  for (const state of [start, half, aligned]) {
    assert.equal(state.count, 26)
    assert.equal(Object.keys(state.positions).length, 26)
    for (const cell of lower) assert.deepEqual(state.positions[cell], start.positions[cell], cell)
  }
  const tracked = '1,0,1'
  assert.notDeepEqual(half.positions[tracked], start.positions[tracked])
  assert.notDeepEqual(half.positions[tracked], aligned.positions[tracked])
  const [x, y] = aligned.positions[tracked]
  const [frontX, frontY] = start.positions['0,1,1']
  assert.ok(Math.hypot(x - frontX, y - frontY) < 0.1, 'blue-white edge did not reach the front')
  assert.deepEqual(await sample(100), start)
}

async function checkDesktopFan(page, mode) {
  if (mode === 'sheet') {
    const parts = page.locator('#parts')
    assert.equal(await parts.locator('option').count(), 18) // Placeholder and 17 parts.
    for (let id = 1; id <= 17; id++) {
      await parts.selectOption(String(id))
      assert.ok(await page.locator(`#plate-stage [data-part="${id}"].picked`).count())
    }
    await parts.selectOption('')
    return
  }

  const travel = page.locator('#travel')
  const original = await travel.inputValue()
  const sample = async (at) => {
    await travel.fill(String(at))
    const state = await page.locator('#fan-product').evaluate((fan) => {
      const paths = [...fan.querySelectorAll('[data-part="3"] path.blade-surface')]
      const blades = paths.map((path) => {
        const point = path.getPointAtLength(path.getTotalLength() / 2)
        const { x, y } = point.matrixTransform(path.getScreenCTM())
        return [Math.round(x), Math.round(y)]
      })
      const { angle, speed, yaw, clearance } = fan.dataset
      return {
        blades,
        rod: document.querySelector('#fan-link')?.getTotalLength(),
        base: fan.querySelector('[data-part="9"]')?.getBoundingClientRect().toJSON(),
        angle: Number(angle),
        speed: Number(speed),
        yaw: Number(yaw),
        clearance: Number(clearance),
      }
    })
    assert.equal(state.blades.length, 3)
    assert.equal(new Set(state.blades.map(String)).size, 3, 'overlapping fan blades')
    return state
  }
  try {
    const start = await sample(0)
    if (mode === 'motion') {
      assert.ok(start.clearance > 0)
      assert.equal((await sample(100)).clearance, 0)
      return
    }
    const running = await sample(36)
    const tilted = await sample(60)
    const turning = await sample(70)
    const stop = await sample(100)
    assert.ok(
      start.angle < running.angle && running.angle < turning.angle && turning.angle < stop.angle,
    )
    assert.equal(start.yaw, 0)
    assert.ok(Math.abs(tilted.yaw) > 0)
    assert.equal(start.speed, 0)
    assert.equal(stop.speed, 0)
    assert.ok(running.speed > 0 && tilted.speed > 0 && turning.speed > 0)
    assert.notDeepEqual(tilted.blades, running.blades)
    assert.ok(start.base.width > 0 && start.base.height > 0)
    for (const state of [running, tilted, turning, stop]) {
      assert.deepEqual(state.base, start.base)
      assert.ok(Math.abs(state.rod - start.rod) < 0.02, 'connecting rod changes length')
    }
  } finally {
    await travel.fill(original)
  }
}

async function checkAnimation(page, use, mobile, shot, dragToPercent) {
  const play = page.locator('#play-assembly')
  const travel = page.locator('#travel')
  const initialDrawing = await page.locator(stage).innerHTML()
  const progress = async () => Number(await travel.inputValue())
  const stops = page.locator('#assembly-stops button[data-at]')
  const positions = await stops.evaluateAll((buttons) => buttons.map((b) => Number(b.dataset.at)))
  assert.ok(positions.length >= 4)
  assert.equal(positions[0], 0)
  assert.equal(positions.at(-1), 100)
  assert.equal(await progress(), 0)
  assert.match(await play.innerText(), /播放/)
  await use(play)
  await page.waitForFunction(() => Number(document.querySelector('#travel').value) > 0)
  assert.match(await play.innerText(), /暂停/)
  await use(play)
  assert.match(await play.innerText(), /播放|继续/)
  const paused = await progress()
  await checkLayout(page)
  assert.equal(await progress(), paused)

  const captions = new Set()
  for (const [index, position] of positions.entries()) {
    if (index) assert.ok(position > positions[index - 1])
    await use(stops.nth(index))
    await page.waitForFunction(
      (at) => Math.abs(Number(document.querySelector('#travel').value) - at) < 0.01,
      position,
    )
    const caption = await page.locator('#motion-part').innerText()
    assert.match(caption, han)
    captions.add(caption)
    assert.match(await page.locator('#motion-tip').innerText(), han)
    await checkLayout(page)
  }
  assert.ok(captions.size > 1, 'unchanged stage labels')
  assert.match(await play.innerText(), /重播|重新播放/)
  await shot('end')
  await use(play)
  await page.waitForFunction(
    () =>
      document.querySelector('#play-assembly').innerText.includes('暂停') &&
      Number(document.querySelector('#travel').value) < 100,
  )
  await use(play)
  await use(stops.first())
  await page.waitForFunction(() => Number(document.querySelector('#travel').value) === 0)
  const track = await travel.boundingBox()
  const start = { x: track.x + 8, y: track.y + track.height / 2 }
  await drag(page, mobile, start, { ...start, x: track.x + (track.width * dragToPercent) / 100 })
  const middle = await progress()
  assert.ok(Math.abs(middle - dragToPercent) < 5, 'range drag ' + middle)
  await shot('middle')
  assert.ok(initialDrawing !== (await page.locator(stage).innerHTML()), 'static SVG while dragging')
  return middle
}

async function checkFridgeCycle(page) {
  const travel = page.locator('#travel')
  const readPoint = async (p) => {
    await travel.fill(String(p))
    return page.locator('#parcel').getAttribute('transform')
  }
  // Each segment of the refrigerant loop must meet the next, including suction.
  const gaps = await page.locator('#loop [id^="line-"]').evaluateAll((paths) =>
    paths.map((path, i) => {
      const a = path.getPointAtLength(path.getTotalLength())
      const b = paths[(i + 1) % paths.length].getPointAtLength(0)
      return Math.hypot(a.x - b.x, a.y - b.y)
    }),
  )
  assert.equal(gaps.length, 6)
  assert.ok(
    gaps.every((n) => n < 0.01),
    'broken refrigerant circuit',
  )
  const start = await readPoint(0)
  const liquid = await readPoint(48)
  assert.match(await page.locator('#phase').textContent(), /高压液体/)
  await readPoint(70)
  assert.match(await page.locator('#phase').textContent(), /吸热汽化/)
  assert.equal(await readPoint(100), start)
  assert.equal(await readPoint(48), liquid)
  await travel.fill('0')
}

async function checkKettleAssembly(page) {
  const travel = page.locator('#travel')
  const start = await travel.inputValue()
  const pieces = page.locator('#plate-stage [id^="fit-"]')
  assert.equal(await pieces.count(), 12)
  for (const p of [0, 22, 33, 48, 57, 65, 70, 75, 82, 87, 91, 96, 100]) {
    await travel.fill(String(p))
    const cropped = await pieces.evaluateAll((nodes) =>
      nodes
        .filter((node) => {
          if (Number(node.getAttribute('opacity')) === 0) return false
          const b = node.getBoundingClientRect()
          const stage = node.ownerSVGElement.getBoundingClientRect()
          return (
            b.left < stage.left - 1 ||
            b.right > stage.right + 1 ||
            b.top < stage.top - 1 ||
            b.bottom > stage.bottom + 1
          )
        })
        .map((node) => node.id),
    )
    assert.deepEqual(cropped, [], 'cropped kettle part at ' + p)
  }
  await travel.fill(start)
}

async function checkKettleCutoff(page) {
  const travel = page.locator('#travel')
  const sample = async (p) => {
    await travel.fill(String(p))
    return page.locator('#plate-stage').evaluate((el) => ({
      contact: el.dataset.switch,
      heater: Number(el.querySelector('#heater').getAttribute('opacity')),
      steam: Number(el.querySelector('#vapor-detail').getAttribute('opacity')),
      disc: el.querySelector('#disc').getAttribute('d'),
      mist: el.querySelector('#kw-mist path')?.getAttribute('d'),
      plume: Number(el.querySelector('#kw-mist').getAttribute('opacity')),
      water: el.querySelector('#kw-edges').getAttribute('d'),
    }))
  }
  const initial = await sample(0)
  const heating = await sample(28)
  const steaming = await sample(71)
  const tripped = await sample(83)
  assert.deepEqual(
    [initial.contact, heating.contact, steaming.contact, tripped.contact],
    ['open', 'closed', 'closed', 'open'],
  )
  assert.deepEqual([initial.heater, heating.heater, steaming.heater, tripped.heater], [0, 1, 1, 0])
  assert.equal(heating.plume, 0)
  assert.ok(steaming.mist && steaming.plume > 0 && steaming.water)
  assert.deepEqual(await sample(71), steaming)
  assert.equal(heating.steam, 0)
  assert.equal(steaming.steam, 1)
  assert.notEqual(tripped.disc, steaming.disc)
  assert.deepEqual(await sample(28), heating)
  await travel.fill('0')
}

async function checkMouseAssembly(page, travel) {
  const start = await travel.inputValue()
  async function sample(at) {
    await travel.fill(String(at))
    return page.locator('#mb-cut').evaluate((cut) => {
      const origin = (id) => document.querySelector('#mb-fit-' + id).getAttribute('transform')
      return {
        board: origin(4),
        body: origin(1),
        cover: origin(21),
        fastener: origin(19),
        cell: origin(18),
        receiver: origin(20),
        lid:
          cut.getAttribute('opacity') === '0'
            ? null
            : cut.querySelector('.upper-cover').getAttribute('transform'),
      }
    })
  }
  try {
    const board = await sample(61)
    assert.equal(board.body, board.board)
    assert.notEqual(board.cover, board.body)
    const cover = await sample(71)
    assert.equal(cover.cover, cover.body)
    assert.notEqual(cover.fastener, cover.body)
    const fixed = await sample(75)
    assert.equal(fixed.fastener, fixed.body)
    assert.notEqual(fixed.cell, fixed.body)
    assert.notEqual(fixed.receiver, fixed.body)
    const open = await sample(87)
    assert.equal(open.cell, open.body)
    assert.equal(open.receiver, open.body)
    for (const id of [22, 23, 24]) {
      await page.locator(`#mb-cut .upper-cover [data-part="${id}"]`).first().waitFor()
    }
    const closed = await sample(100)
    assert.notEqual(closed.lid, open.lid)
    assert.deepEqual(await sample(87), open)
    assert.deepEqual(await sample(61), board)
  } finally {
    await travel.fill(start)
  }
}

async function checkMouseSwitch(page, use, parts, shot) {
  const cut = page.locator('.mb-cut')
  const sample = () =>
    cut.evaluate(async (drawing) => {
      await Promise.all(
        drawing.getAnimations({ subtree: true }).map((animation) => animation.finished),
      )
      const section = drawing.querySelector('.mb-section')
      // Measure within the cut so that a change in page layout cannot look like a button press.
      const local = section.getCTM().inverse()
      const center = (selector) => {
        const node = section.querySelector(selector)
        const { x, y, width, height } = node.getBBox()
        const point = new DOMPoint(x + width / 2, y + height / 2)
          .matrixTransform(node.getCTM())
          .matrixTransform(local)
        return [point.x, point.y].map((value) => Math.round(value * 100) / 100)
      }
      return {
        post: center('.mb-key .mb-case')[1],
        button: center('.mb-trigger .mb-signal')[1],
        shell: center('[data-part="7"] .mb-metal'),
      }
    })
  const released = await sample()
  for (const id of ['22', '7']) {
    await use(cut.locator(`.mb-moving-tag [data-part="${id}"] text`))
    assert.equal(await parts.inputValue(), id)
    const pressed = await sample()
    if (id === '22') await shot('button')
    const postTravel = pressed.post - released.post
    const buttonTravel = pressed.button - released.button
    assert.ok(postTravel > 0 && buttonTravel > 0, 'switch did not depress')
    assert.ok(Math.abs(postTravel - buttonTravel) < buttonTravel * 0.1, 'uneven switch travel')
    assert.deepEqual(pressed.shell, released.shell)
    await parts.selectOption('')
    assert.deepEqual(await sample(), released, 'switch did not spring back')
  }
}

async function checkSheetZoom(page, use, continuous) {
  // Long sheets scale their paper. The fan instead zooms into its fixed viewport.
  const scale = () =>
    page.locator(stage).evaluate((svg, continuous) => {
      const { width, height } = svg.getBoundingClientRect()
      return continuous ? [width, height] : [1 / svg.viewBox.baseVal.width]
    }, continuous)
  const original = await scale()
  await use(page.locator('#in'))
  const zoomed = await scale()
  assert.ok(zoomed[0] > original[0], 'zoom in')
  if (continuous) {
    assert.ok(Math.abs(zoomed[0] / original[0] - zoomed[1] / original[1]) < 0.001)
  }
  await use(page.locator('#out'))
  assert.ok((await scale())[0] < zoomed[0], 'zoom out')
}

async function checkBoardScroll(page, mobile) {
  const board = page.locator('#board')
  const movement = await board.evaluateHandle((el) => {
    const state = { start: el.scrollTop, ended: false }
    el.addEventListener(
      'scrollend',
      () => {
        state.ended = true
      },
      { once: true },
    )
    return state
  })
  const width = () => page.locator(stage).evaluate((svg) => svg.getBoundingClientRect().width)
  const original = await width()
  const rect = await board.boundingBox()
  if (mobile) {
    const x = rect.x + rect.width / 2
    await drag(
      page,
      true,
      { x, y: rect.y + rect.height * 0.8 },
      { x, y: rect.y + rect.height * 0.2 },
    )
  } else {
    await board.hover()
    await page.mouse.wheel(0, Math.round(rect.height * 0.8))
  }
  // A touchscreen may continue scrolling even after several unchanged animation frames.
  await page.waitForFunction(
    (state) => state.ended && document.querySelector('#board').scrollTop > state.start,
    movement,
  )
  await movement.dispose()
  assert.equal(await width(), original, 'scrolling changed the drawing scale')
  await board.press('Home')
  await page.waitForFunction(() => document.querySelector('#board').scrollTop === 0)
}

async function checkContinuousSheet(page, use, shot, id, mobile) {
  const parts = page.locator('#parts')
  assert.ok(await parts.isVisible())
  assert.equal(await page.locator('#sheet-exterior, #sheet-parts').count(), 0)
  const sheets = page.locator('#plate-stage [data-sheet]')
  const expected = ['mouse', 'kettle'].includes(id)
    ? ['exterior', 'parts', 'joints']
    : ['exterior', 'parts']
  assert.deepEqual(
    await sheets.evaluateAll((items) => items.map((item) => item.dataset.sheet)),
    expected,
  )
  for (const sheet of await sheets.all()) assert.ok(await sheet.isVisible())
  const views = ['front', 'left', 'top']
  const view = (name) => page.locator(`[data-sheet="exterior"] [data-view="${name}"]`)
  for (const name of views) assert.ok(await view(name).isVisible(), 'missing projection ' + name)
  if (id === 'cube') assert.equal(await page.locator('#cube-axon .cube-piece').count(), 26)
  else assert.ok(await page.locator('#' + id + '-axon').isVisible())
  await shot('exterior')
  await checkBoardScroll(page, mobile)

  const target = `[data-part="${exteriorPart[id]}"]`
  await use(view('top').locator(target).first())
  assert.equal(await parts.inputValue(), exteriorPart[id])
  assert.ok(await page.locator(`[data-sheet="parts"] ${target}.picked:not(.part-tag)`).count())
  assert.equal(await sheets.locator(target + ':not(.picked)').count(), 0)
  let linkedViews = 0
  for (const name of views) {
    const pieces = view(name).locator(target)
    if (!(await pieces.count())) continue
    assert.ok(
      await view(name)
        .locator(target + '.picked:visible')
        .count(),
      'unlinked ' + name,
    )
    linkedViews++
  }
  assert.ok(linkedViews >= 2, 'expected the same part in multiple projections')
  await parts.selectOption('')
  assert.equal(await page.locator('#plate-stage .picked').count(), 0)
  await page.locator('#board').press('Home')
  const inside = id === 'cube' ? '8' : '5'
  await parts.selectOption(inside)
  await page.waitForFunction((part) => {
    const board = document.querySelector('#board')
    const bounds = board.getBoundingClientRect()
    const pieces = board.querySelectorAll(
      `[data-sheet="parts"] [data-part="${part}"].picked:not(.part-tag)`,
    )
    return (
      board.scrollTop > 0 &&
      [...pieces].some((el) => {
        const box = el.getBoundingClientRect()
        const cy = box.y + box.height / 2
        return box.width && box.height && cy > bounds.top && cy < bounds.bottom
      })
    )
  }, inside)
  await parts.selectOption('')
  await checkLayout(page)
}

async function checkSheet(page, use, shot, study, mobile) {
  if (exteriorPart[study]) await checkContinuousSheet(page, use, shot, study, mobile)
  await shot('full')
  const parts = page.locator('#parts')
  assert.equal(await parts.inputValue(), '')
  const values = await parts.locator('option').evaluateAll((options) => options.map((o) => o.value))
  assert.ok(values.length > 1)
  assert.deepEqual(
    values,
    values.map((_, i) => (i ? String(i) : '')),
  )
  await parts.selectOption('1')
  await page.locator('#plate-stage [data-part="1"].picked').first().waitFor()
  await shot('selected')
  await parts.selectOption('')
  assert.equal(await page.locator('#plate-stage .picked').count(), 0)

  if (study === 'cube') {
    await use(page.locator('[data-sheet="parts"] .part-tag[data-part="5"] text').last())
    assert.equal(await parts.inputValue(), '5')
    await shot('clip')
    await use(page.locator('[data-sheet="parts"] .part-tag[data-part="7"] text').first())
    assert.equal(await parts.inputValue(), '7')
    assert.equal(values.length, 9)
    assert.match(await parts.locator('option[value="8"]').innerText(), /垫片/)
  }

  if (exteriorPart[study]) {
    if (study === 'mouse') assert.equal(values.length, 25)
    for (const id of values.slice(1)) {
      await parts.selectOption(id)
      assert.equal(await parts.inputValue(), id)
      assert.ok(
        await page
          .locator(`[data-sheet="parts"] [data-part="${id}"].picked:not(.part-tag):visible`)
          .count(),
        'missing part ' + id,
      )
      if (study === 'cube') {
        assert.ok(await page.locator('.cube-feet').isVisible())
        assert.ok(await page.locator('.cube-joint').isVisible())
      }
    }
  }

  if (study === 'kettle') {
    const detail = page.locator('[data-sheet="joints"]')
    for (const n of ['6', '7', '8', '9', '11']) {
      await use(detail.locator('.part-tag[data-part="' + n + '"] text').last())
      assert.equal(await parts.inputValue(), n)
      const active = detail.locator('.picked:not(.part-tag)[data-part="' + n + '"]').first()
      assert.ok(await active.isVisible())
      assert.match(await active.evaluate((el) => getComputedStyle(el).filter), /kt-selected/)
    }
  }
  if (study === 'mouse') {
    await parts.selectOption('')
    await checkMouseSwitch(page, use, parts, shot)
    for (const id of ['5', '12']) {
      await use(page.locator(`[data-sheet="parts"] .part-tag[data-part="${id}"] text`))
      assert.equal(await parts.inputValue(), id)
      await page
        .locator(`[data-sheet="parts"] .mb-plan [data-part="${id}"].picked`)
        .first()
        .waitFor()
    }
  }
  await checkSheetZoom(page, use, !!exteriorPart[study])
}

async function checkJourney(mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1320, height: 860 }
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile })
  monitorPage(page)
  const use = async (target) => (mobile ? target.tap() : target.click())
  const shot = async (name) => {
    if (folder)
      await page.screenshot({
        path: folder + '/' + name + (mobile ? '-mobile' : '') + '.png',
        fullPage: true,
      })
  }
  await page.goto(url)
  await checkDirectory(page)
  await shot('gallery')
  if (mobile) {
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [740, 360],
    ]) {
      await page.setViewportSize({ width, height })
      const bottom = await page
        .locator('.specimen')
        .last()
        .evaluate((el) => el.getBoundingClientRect().bottom)
      assert.ok(bottom <= height + 1, 'Last case outside the viewport at ' + width)
      await checkLayout(page, true)
    }
    await page.setViewportSize(viewport)
  }
  const about = page.locator('#about')
  await use(page.getByText('图鉴说明', { exact: true }))
  // Bootstrap ignores dismissal while its opening transition is still running.
  await about.locator('.modal-dialog').waitFor({ state: 'visible' })
  await about.evaluate(async (dialog) => {
    await Promise.all(dialog.getAnimations({ subtree: true }).map((item) => item.finished))
  })
  await use(about.getByRole('button', { name: '关闭' }))
  await about.waitFor({ state: 'hidden' })

  for (const [id, route] of Object.entries(routes)) {
    if (id === 'rice-cooker') continue // Covered by drawing.mjs.
    await use(page.locator('.specimen[data-id="' + id + '"]'))
    await page.waitForURL(new URL(route, url).href)
    await checkFavicon(page)
    await page.evaluate(() => document.fonts.ready)
    if (id === 'logo') {
      await checkLogo(page, use, shot, mobile)
      console.log(id, mobile ? 'touch' : 'desktop', 'OK')
      continue
    }
    const modeButton = (mode) => page.locator('#to-' + mode)
    const pickMode = async (mode) => {
      await use(modeButton(mode))
      await checkMode(page, mode)
    }
    await checkDefaultSheet(page)
    await checkMode(page, 'sheet')
    const saved = {}
    let selectedPart
    let scrollTop
    for (const mode of modes) {
      if (mode !== 'sheet') await pickMode(mode)
      const capture = (name) => shot(id + '-' + mode + '-' + name)
      if (id === 'fan' && !mobile) await checkDesktopFan(page, mode)
      if (mode === 'sheet') {
        await checkSheet(page, use, capture, id, mobile)
        selectedPart = await page.locator('#parts').inputValue()
        scrollTop = await page.locator('#board').evaluate((el) => el.scrollTop)
      } else {
        await capture('start')
        if (id === 'cube' && !mobile) {
          const travel = page.locator('#travel')
          const original = await travel.inputValue()
          try {
            if (mode === 'motion') await checkCubeAssemblyOrder(page, travel)
            else await checkCubeTurn(page, travel)
          } finally {
            await travel.fill(original)
          }
        }
        if (id === 'mouse' && mode === 'motion')
          await checkMouseAssembly(page, page.locator('#travel'))
        if (id === 'kettle' && mode === 'motion') await checkKettleAssembly(page)
        if (id === 'kettle' && mode === 'operation') await checkKettleCutoff(page)
        if (id === 'fridge' && mode === 'operation') await checkFridgeCycle(page)
        // Distinct positions catch modes that accidentally share a playhead.
        saved[mode] = await checkAnimation(page, use, mobile, capture, mode === 'motion' ? 43 : 61)
      }
    }
    await pickMode('sheet')
    if (exteriorPart[id]) {
      assert.ok(selectedPart)
      assert.ok(scrollTop > 0, 'missing parts sheet scroll position')
      await page.waitForFunction(
        (top) => Math.abs(document.querySelector('#board').scrollTop - top) <= 1,
        scrollTop,
      )
      assert.equal(await page.locator('#parts').inputValue(), selectedPart)
      assert.ok(
        await page
          .locator(`[data-sheet="parts"] [data-part="${selectedPart}"].picked:visible`)
          .count(),
      )
    }
    for (const [mode, position] of Object.entries(saved)) {
      await pickMode(mode)
      assert.equal(Number(await page.locator('#travel').inputValue()), position)
      assert.match(await page.locator('#play-assembly').innerText(), /播放|继续/)
    }
    if (mobile) {
      for (const [width, height] of [
        [320, 568],
        [568, 320],
        [768, 1024],
      ]) {
        await page.setViewportSize({ width, height })
        for (const mode of modes) await pickMode(mode)
      }
      await page.setViewportSize(viewport)
    }
    await use(page.locator('#home'))
    await page.locator('#objects').waitFor()
    console.log(id, mobile ? 'touch' : 'desktop', 'OK')
  }
  await page.goto(new URL('/rice-cooker/', url).href)
  await page.waitForURL(new URL(routes['rice-cooker'], url).href)
  await checkDefaultSheet(page)
  await checkFavicon(page)
  await checkLayout(page)
  await page.close()
}

try {
  if (folder) await mkdir(folder, { recursive: true })
  await checkJourney(false)
  await checkJourney(true)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
