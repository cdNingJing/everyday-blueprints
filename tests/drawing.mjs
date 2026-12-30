import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = process.env.APP_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 5198 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-webgl'] })
const folder = process.env.CAPTURE_DIR
const errors = []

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

async function checkMotionProgress(page, expected) {
  assert.equal(Number(await page.locator('#travel').inputValue()), expected)
  assert.equal(Number(await page.locator('#motion').getAttribute('data-progress')), expected)
  assert.match(await page.locator('#motion-tip').innerText(), /\p{Script=Han}/u)
}

async function checkStartingPieces(page) {
  const visible = await page.locator('#moving-drawing [data-piece]').evaluateAll((pieces) => {
    const seen = new Set()
    for (const piece of pieces) {
      // A second projection can share a part number. Ignore hidden and off-sheet copies.
      if (!piece.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue
      const bounds = piece.getBoundingClientRect()
      const stage = piece.ownerSVGElement.getBoundingClientRect()
      if (
        bounds.width &&
        bounds.height &&
        bounds.right > stage.left &&
        bounds.left < stage.right &&
        bounds.bottom > stage.top &&
        bounds.top < stage.bottom
      )
        seen.add(Number(piece.dataset.piece))
    }
    return [...seen].sort((a, b) => a - b)
  })
  assert.deepEqual(visible, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
}

// Compare actual SVG positions in both the section and the magnifier. At first
// contact there is still clearance between the bottom of the pan and the heater.
async function checkPotContact(page, progress) {
  const gaps = await page.evaluate(() => {
    const measure = (selector) => {
      const part = (id) => document.querySelector(selector + ' > [data-piece="' + id + '"]')
      const y = (id, value) => new DOMPoint(0, value).matrixTransform(part(id).getScreenCTM()).y
      const turns = part(8).querySelectorAll('circle')
      const upper = turns[0].cy.baseVal.value - turns[0].r.baseVal.value
      const lower =
        turns[turns.length - 1].cy.baseVal.value + turns[turns.length - 1].r.baseVal.value
      const unit = y(6, 81) - y(6, 80)
      return [
        (y(7, 80) - y(3, 80)) / unit,
        (y(6, 80) - y(3, 80)) / unit,
        (y(8, upper) - y(7, 82.5)) / unit,
        (y(9, 92) - y(8, lower)) / unit,
      ]
    }
    return [measure('#moving-drawing'), measure('#moving-drawing .enlarged')]
  })
  const expected = progress === 68 ? 3 : progress === 73 ? 1.5 : 0
  for (const [probe, plate, upper, lower] of gaps) {
    assert.ok(
      [probe, plate - expected, upper, lower].every((value) => Math.abs(value) < 0.01),
      JSON.stringify({ progress, probe, plate, upper, lower }),
    )
  }
}

async function checkDrawing(mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 940 },
    hasTouch: mobile,
    isMobile: mobile,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (res) => {
    if (res.status() >= 400 || /OrbitControls|three\.module/.test(res.url())) errors.push(res.url())
  })
  page.setDefaultTimeout(5000)
  const use = async (locator) => (mobile ? locator.tap() : locator.click())
  const pick = async (view) => use(page.locator('nav [data-view="' + view + '"]'))
  const board = page.locator('#board')
  const sheet = board.locator('svg')
  const box = async () => sheet.getAttribute('viewBox')
  const parts = page.locator('#parts')
  const shot = async (name) => {
    if (folder)
      await page.screenshot({
        path: folder + '/drawing-' + name + (mobile ? '-mobile' : '') + '.png',
      })
  }
  const checkSize = async () => {
    const failures = await page.evaluate(() => {
      const problems = []
      if (
        document.documentElement.scrollWidth > innerWidth + 1 ||
        document.documentElement.scrollHeight > innerHeight + 1
      )
        problems.push('overflow')
      for (const button of document.querySelectorAll(
        'a.btn,button,select,#board svg,#drawing-area svg,#travel,#motion-part,#motion-tip',
      )) {
        const rect = button.getBoundingClientRect()
        if (!rect.width) continue
        if (
          rect.x < -0.5 ||
          rect.right > innerWidth + 0.5 ||
          rect.top < -0.5 ||
          rect.bottom > innerHeight + 0.5
        )
          problems.push(button.id || button.textContent)
        if (button.matches('a.btn,button') && !/\p{Script=Han}/u.test(button.innerText))
          problems.push('label ' + button.id)
      }
      const marks = [...document.querySelectorAll('#assembly-stops .btn')].map((b) =>
        b.getBoundingClientRect(),
      )
      if (marks.some((box, i) => i > 0 && box.left < marks[i - 1].right - 0.1))
        problems.push('touch targets overlap')
      return problems
    })
    assert.deepEqual(failures, [], JSON.stringify(page.viewportSize()))
  }
  await page.goto(process.env.APP_URL || server.resolvedUrls.local[0])
  await use(page.locator('.specimen[data-id="rice-cooker"]'))
  const travel = page.locator('#travel')
  const motion = page.locator('#motion')
  const play = page.locator('#play-assembly')
  const progress = async () => Number(await travel.inputValue())
  const drawing = page.locator('#moving-drawing')
  await sheet.waitFor()
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('canvas, #print, [download], .modal').count(), 0)
  assert.deepEqual(await page.locator('.modes button').allInnerTexts(), [
    '完整图纸',
    '装配动画',
    '工作演示',
  ])
  assert.equal(await page.locator('.modes [aria-pressed="true"]').getAttribute('id'), 'to-sheet')
  assert.equal(await board.getAttribute('data-view'), 'all')
  assert.equal(await motion.isVisible(), false)
  await checkSize()
  await use(page.locator('#to-motion'))
  await page.locator('#motion[data-progress]').waitFor()
  await drawing.waitFor()
  assert.equal(await board.isVisible(), false)
  assert.equal(await page.locator('#to-motion').getAttribute('aria-pressed'), 'true')
  await checkSize()
  await checkMotionProgress(page, 0)
  await checkStartingPieces(page)
  await shot('loose')

  const startPlaying = async () => {
    await use(play)
    await page.waitForFunction(
      () =>
        document.querySelector('#play-assembly').textContent.includes('暂停') &&
        Number(document.querySelector('#travel').value) > 0,
    )
  }
  await startPlaying()
  await use(play)
  const paused = await progress()
  assert.ok(paused > 0 && paused < 100)
  assert.match(await play.innerText(), /播放|继续/)
  await page.waitForTimeout(180)
  await checkMotionProgress(page, paused)

  await travel.press('Home')
  const track = await travel.boundingBox()
  const start = { x: track.x + 10, y: track.y + track.height / 2 }
  await drag(page, mobile, start, { ...start, x: track.x + track.width / 2 })
  const partial = await progress()
  assert.ok(partial > 40 && partial < 60)
  await checkMotionProgress(page, partial)
  const stage = await drawing.boundingBox()
  const origin = { x: stage.x + stage.width * 0.35, y: stage.y + stage.height / 2 }
  await drag(page, mobile, origin, { ...origin, x: origin.x + stage.width * 0.15 })
  assert.ok((await progress()) > partial)

  const stops = page.locator('#assembly-stops button[data-at]')
  assert.deepEqual(
    await stops.evaluateAll((items) => items.map((item) => Number(item.dataset.at))),
    [0, 20, 40, 58, 76, 88, 100],
  )
  for (const stop of await stops.all()) {
    await use(stop)
    await checkMotionProgress(page, Number(await stop.getAttribute('data-at')))
    assert.equal(await stop.getAttribute('aria-current'), 'step')
  }
  for (const at of [11, 20, 31, 40, 48, 58, 68, 73, 76, 88, 92, 100]) {
    await travel.fill(String(at))
    await checkMotionProgress(page, at)
    await checkSize()
    if ([68, 73, 76].includes(at)) await checkPotContact(page, at)
    await shot('assembly-' + at)
  }

  for (const view of ['front', 'top', 'section']) {
    const projection = drawing.locator('[data-projection="' + view + '"]')
    await projection.waitFor({ state: 'visible' })
    const figure = await projection.locator('.drawing').boundingBox()
    const caption = await projection.locator('.view-name').boundingBox()
    assert.ok(figure.y + figure.height <= caption.y, view + ' title overlaps the drawing')
    assert.equal(await projection.locator('.comparison[data-item="4"]').count(), 1)
    assert.ok(
      await projection.evaluate((g) =>
        g.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }),
      ),
      view,
    )
  }
  // A slow movement must not snap to the old 0.1 slider grid or reverse as
  // the camera recentres. Check drawing positions, independent of refresh rate.
  const pan = drawing.locator(':scope > [data-piece="3"]')
  let previousBottom = -Infinity
  for (const at of [63.6, 63.9, 64, 64.03, 64.06, 64.3, 64.6, 65]) {
    await travel.fill(String(at))
    await checkMotionProgress(page, at)
    const bottom = await pan.evaluate((node) => node.getBoundingClientRect().bottom)
    assert.ok(bottom > previousBottom, 'pot must descend continuously at ' + at)
    previousBottom = bottom
  }
  await travel.press('ArrowRight')
  await checkMotionProgress(page, 65.1)
  await travel.press('ArrowLeft')
  await checkMotionProgress(page, 65)
  await travel.fill('76')
  const contact = {
    x: stage.x + stage.width * (mobile ? 0.5 : 0.24),
    y: stage.y + stage.height * (mobile ? 0.3 : 0.45),
  }
  await drag(page, mobile, contact, { ...contact, y: contact.y - 80 })
  assert.ok((await progress()) < 68)
  assert.match(await page.locator('#motion-tip').innerText(), /离开/)
  await drag(page, mobile, contact, { ...contact, y: contact.y + 100 })
  await checkMotionProgress(page, 76)
  await checkPotContact(page, 76)
  await travel.fill('68')
  await drag(page, mobile, contact, { ...contact, y: contact.y + 11 })
  assert.ok((await progress()) > 70, 'dragging the pan should bypass the reading pause')
  await travel.fill('68')
  await startPlaying()
  await page.waitForTimeout(1100)
  await use(play)
  assert.ok(
    (await progress()) > 68 && (await progress()) < 70,
    'first contact should remain readable',
  )
  await page.waitForTimeout(160)
  await shot('pause')
  await travel.fill('100')
  // Let the player finish on its own before testing replay and switching views mid-play.
  await travel.press('PageDown')
  await use(play)
  await page.waitForFunction(
    () =>
      document.querySelector('#play-assembly').textContent.includes('重播') &&
      document.querySelector('#travel').value === '100',
    undefined,
    { timeout: 12000 },
  )
  await checkMotionProgress(page, 100)
  await startPlaying()
  assert.ok((await progress()) < 100)
  await use(page.locator('#to-sheet'))
  await sheet.waitFor()
  const saved = await progress()
  assert.ok(saved > 0 && saved < 100)
  assert.equal(await motion.isVisible(), false)
  assert.equal(await board.getAttribute('data-view'), 'all')
  assert.equal(await parts.locator('option').count(), 11)
  await checkSize()
  await shot('initial')
  await parts.selectOption('1')
  await pick('front')
  assert.match(await page.locator('#tip').innerText(), /小桥/)
  await pick('top')
  assert.match(await page.locator('#tip').innerText(), /横条/)
  await pick('all')
  for (const view of ['front', 'section', 'top'])
    assert.ok(await page.locator('#' + view + ' [data-item="1"].picked').count())
  await shot('grip')
  await parts.selectOption('')
  await use(page.locator('#section [data-item="7"] .call text'))
  assert.equal(await parts.inputValue(), '7')
  assert.ok(await page.locator('#detail .picked').first().isVisible())
  assert.match(await page.locator('#tip').innerText(), /感温头/)
  await shot('seven')
  await pick('detail')
  await use(page.locator('#detail [data-item="8"] text'))
  assert.equal(await parts.inputValue(), '8')
  await shot('spring')
  await pick('schedule')
  await use(page.locator('#schedule [data-item="3"] text').nth(1))
  assert.equal(await parts.inputValue(), '3')
  await pick('all')
  await shot('pan')
  for (const view of ['top', 'front', 'section', 'detail', 'schedule']) {
    await pick(view)
    assert.ok(
      await page
        .locator('#' + view + ' .picked')
        .first()
        .isVisible(),
    )
    await checkSize()
  }
  await parts.selectOption('10')
  assert.equal(await board.getAttribute('data-view'), 'front')
  await pick('all')
  for (let i = 1; i <= 10; i++) {
    const call = board.locator('[data-item="' + i + '"] .call text')
    if (mobile) await pick(i < 9 ? 'section' : 'front')
    await use(call)
    assert.equal(await parts.inputValue(), String(i))
    assert.equal(await page.locator('#schedule .picked').getAttribute('data-item'), String(i))
    await use(call)
    assert.equal(await parts.inputValue(), '')
  }
  await pick('section')
  const base = await box()
  await use(page.locator('#in'))
  assert.notEqual(await box(), base)
  await use(page.locator('#out'))
  assert.equal(await box(), base)
  if (mobile) {
    const session = await page.context().newCDPSession(page)
    const pinch = async (type, dx) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: dx
          ? [
              { x: 188 - dx, y: 300 },
              { x: 188 + dx, y: 300 },
            ]
          : [],
      })
    await pinch('touchStart', 30)
    await pinch('touchMove', 55)
    await pinch('touchMove', 80)
    await pinch('touchEnd')
    await page.waitForFunction(() => document.getElementById('board').classList.contains('can-pan'))
    await session.detach()
  } else {
    await sheet.hover()
    await page.mouse.wheel(0, -200)
    await page.waitForFunction(() => document.getElementById('board').classList.contains('can-pan'))
    const zoomed = await box()
    await page.mouse.move(420, 350)
    await page.mouse.down()
    await page.mouse.move(550, 380, { steps: 7 })
    await page.mouse.up()
    assert.notEqual(await box(), zoomed)
    assert.equal(await parts.inputValue(), '')
    await board.press('Home')
    assert.equal(await box(), base)
    await board.press('=')
    const previous = await box()
    await board.press('ArrowRight')
    assert.notEqual(await box(), previous)
  }
  await pick('section')
  assert.equal(await box(), base)
  await parts.selectOption('7')
  await use(page.locator('#to-motion'))
  await motion.waitFor()
  await page.waitForTimeout(180)
  await checkMotionProgress(page, saved)
  assert.match(await play.innerText(), /播放|继续/)
  if (mobile) {
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [412, 915],
      [568, 320],
      [844, 390],
      [768, 1024],
    ]) {
      await page.setViewportSize({ width, height })
      for (const at of [0, 68, 100]) {
        await travel.fill(String(at))
        await checkSize()
        await shot('assembly-' + width + '-' + at)
      }
      await use(page.locator('#to-sheet'))
      await pick('section')
      await checkSize()
      await use(page.locator('#to-motion'))
      await checkMotionProgress(page, 100)
    }
  }
  // Both animations use the same transport, but each must restore its own position.
  if (mobile) await page.setViewportSize({ width: 390, height: 844 })
  await travel.fill('48')
  const operation = page.locator('#working-drawing')
  const crossSection = operation.locator('g[data-role="cross-section"]')
  const thermostat = operation.locator('g[data-role="thermostat"]')
  const switchMode = async (mode) => {
    await use(page.locator('#to-' + mode))
    assert.equal(
      await page.locator('.modes [aria-pressed="true"]').getAttribute('id'),
      'to-' + mode,
    )
    assert.equal(await sheet.isVisible(), mode === 'sheet')
    assert.equal(await drawing.isVisible(), mode === 'motion')
    assert.equal(await operation.isVisible(), mode === 'operation')
  }
  await switchMode('operation')
  await checkMotionProgress(page, 0)
  assert.match(await play.innerText(), /播放/)
  await startPlaying()
  await use(play)
  const operationPause = await progress()
  assert.ok(operationPause > 0 && operationPause < 100)
  await page.waitForTimeout(180)
  await checkMotionProgress(page, operationPause)
  assert.match(await play.innerText(), /播放|继续/)

  await travel.press('Home')
  const rail = await travel.boundingBox()
  const railStart = { x: rail.x + 10, y: rail.y + rail.height / 2 }
  await drag(page, mobile, railStart, { ...railStart, x: rail.x + rail.width / 2 })
  const halfway = await progress()
  assert.ok(halfway > 40 && halfway < 60)
  await checkMotionProgress(page, halfway)
  const scene = await operation.boundingBox()
  const middle = { x: scene.x + scene.width / 2, y: scene.y + scene.height / 2 }
  await drag(page, mobile, middle, { ...middle, x: middle.x - scene.width * 0.18 })
  assert.ok((await progress()) < halfway)

  const stages = [
    [0, 'ready'],
    [17, 'cook'],
    [38, 'boil'],
    [58, 'absorb'],
    [80, 'release'],
    [100, 'warm'],
  ]
  assert.deepEqual(
    await stops.evaluateAll((items) => items.map((item) => Number(item.dataset.at))),
    stages.map(([at]) => at),
  )
  const readings = new Map()
  for (const [at, state] of stages) {
    const stop = page.locator('#assembly-stops button[data-at="' + at + '"]')
    await use(stop)
    await checkMotionProgress(page, at)
    assert.equal(await stop.getAttribute('aria-current'), 'step')
    assert.equal(await operation.getAttribute('data-state'), state)
    assert.match(await page.locator('#motion-part').innerText(), /\p{Script=Han}/u)
    assert.ok(await crossSection.isVisible())
    if (state === 'release') assert.ok(await thermostat.isVisible())
    await checkSize()
    // The physical relationships must match both the lights and the caption.
    const reading = await operation.evaluate((svg) => {
      const rect = (selector) => svg.querySelector(selector).getBoundingClientRect()
      return {
        lamp: svg.dataset.power,
        gap: rect('.magnet').top - rect('.sensitive').bottom,
        key: rect('.key').top,
        head: rect('.working-pot [data-piece="7"]').top,
        water: rect('.waterline').top,
        grain: rect('.transverse .rice use').width,
        steam: Number(svg.querySelector('.vapour').style.opacity),
      }
    })
    readings.set(at, reading)
    await shot('operation-' + at)
  }
  assert.equal(readings.get(0).lamp, 'off')
  for (const at of [17, 38, 58]) {
    const r = readings.get(at)
    assert.equal(r.lamp, 'cook')
    assert.ok(Math.abs(r.gap) < 0.1)
    assert.ok(r.key > readings.get(0).key)
  }
  assert.ok(readings.get(38).steam > 0.9)
  assert.ok(readings.get(58).water > readings.get(38).water)
  assert.ok(readings.get(58).grain > readings.get(17).grain)
  for (const at of [80, 100]) {
    const r = readings.get(at)
    assert.equal(r.lamp, 'warm')
    assert.ok(r.gap > 0)
    assert.ok(r.key < readings.get(38).key)
    assert.ok(Math.abs(r.head - readings.get(38).head) < 0.1)
  }
  assert.equal(readings.get(100).steam, 0)
  assert.match(await play.innerText(), /重播/)
  await startPlaying()
  await switchMode('sheet')
  const savedOperation = await progress()
  assert.ok(savedOperation > 0 && savedOperation < 100)
  assert.equal(await parts.inputValue(), '7')
  assert.equal(await board.getAttribute('data-view'), 'section')
  await switchMode('motion')
  await checkMotionProgress(page, 48)
  await switchMode('operation')
  await page.waitForTimeout(180)
  await checkMotionProgress(page, savedOperation)
  assert.match(await play.innerText(), /播放|继续/)
  if (mobile) {
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [768, 1024],
    ]) {
      await page.setViewportSize({ width, height })
      for (const at of [0, 38, 80, 100]) {
        await travel.fill(String(at))
        await checkSize()
        await shot('operation-' + width + '-' + at)
      }
    }
  }
  await use(page.locator('#home'))
  await page.locator('#objects').waitFor()
  await page.close()
  console.log('drawing', mobile ? 'touch' : 'desktop', 'OK')
}
try {
  if (folder) await mkdir(folder, { recursive: true })
  await checkDrawing(false)
  await checkDrawing(true)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
