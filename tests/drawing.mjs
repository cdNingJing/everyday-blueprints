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

async function checkAssemblyProgress(page, expected) {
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
        'a.btn,button,select,#board svg,#moving-drawing,#travel,#motion-tip',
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
      return problems
    })
    assert.deepEqual(failures, [], JSON.stringify(page.viewportSize()))
  }
  await page.goto(process.env.APP_URL || server.resolvedUrls.local[0])
  await use(page.locator('.drawing-link'))
  const travel = page.locator('#travel')
  const motion = page.locator('#motion')
  const play = page.locator('#play-assembly')
  const progress = async () => Number(await travel.inputValue())
  const drawing = page.locator('#moving-drawing')
  await page.locator('#motion[data-progress]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('canvas, #print, [download], .modal').count(), 0)
  assert.equal(await board.isVisible(), false)
  assert.equal(await page.locator('#to-motion').getAttribute('aria-pressed'), 'true')
  await checkSize()
  await checkAssemblyProgress(page, 0)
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
  await checkAssemblyProgress(page, paused)

  await travel.press('Home')
  const track = await travel.boundingBox()
  const start = { x: track.x + 10, y: track.y + track.height / 2 }
  await drag(page, mobile, start, { ...start, x: track.x + track.width / 2 })
  const partial = await progress()
  assert.ok(partial > 40 && partial < 60)
  await checkAssemblyProgress(page, partial)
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
    await checkAssemblyProgress(page, Number(await stop.getAttribute('data-at')))
    assert.equal(await stop.getAttribute('aria-current'), 'step')
  }
  for (const at of [11, 20, 31, 40, 48, 58, 68, 76, 88, 100]) {
    await travel.fill(String(at))
    await checkAssemblyProgress(page, at)
    await checkSize()
    await shot('assembly-' + at)
  }

  for (const view of ['front', 'top', 'section']) {
    const projection = drawing.locator('[data-projection="' + view + '"]')
    await projection.waitFor({ state: 'visible' })
    assert.ok(
      await projection.evaluate((g) =>
        g.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }),
      ),
      view,
    )
  }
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
  await checkAssemblyProgress(page, 100)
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
  await checkAssemblyProgress(page, saved)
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
      await checkAssemblyProgress(page, 100)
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
