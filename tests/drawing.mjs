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

// Compare the SVG positions in drawing coordinates, independent of each view's scale.
async function checkMechanism(page, progress, panLift, headLift) {
  assert.equal(Number(await page.locator('#travel').inputValue()), progress)
  const tip = await page.locator('#motion-tip').innerText()
  assert.match(tip, /\p{Script=Han}/u)
  const views = await page.locator('#whole-pot, #pot-detail').evaluateAll((groups) =>
    groups.map((group) => {
      const lift = (part) => -group.querySelector(part).transform.baseVal.getItem(0).matrix.f
      const ends = group.querySelectorAll('[data-coil] circle')
      return {
        pan: lift('[data-pan]'),
        head: lift('[data-head]'),
        top: ends[0].cy.baseVal.value - ends[0].r.baseVal.value,
        bottom: ends[ends.length - 1].cy.baseVal.value + ends[ends.length - 1].r.baseVal.value,
      }
    }),
  )
  assert.equal(views.length, 2)
  for (const view of views) {
    assert.ok(Math.abs(view.pan - panLift) < 0.001)
    assert.ok(Math.abs(view.head - headLift) < 0.001)
    // The moving head carries the upper spring seat. The lower seat stays fixed.
    assert.ok(Math.abs(view.top - (82.5 - headLift)) < 0.001)
    assert.ok(Math.abs(view.bottom - 92) < 0.001)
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
  await motion.locator('[data-pan]').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('canvas, #print, [download], .modal').count(), 0)
  assert.equal(await board.isVisible(), false)
  assert.equal(await page.locator('#to-motion').getAttribute('aria-pressed'), 'true')
  await checkSize()
  await checkMechanism(page, 0, 12, 3)
  await shot('lifted')
  const pot = await page.locator('#whole-pot [data-pan]').boundingBox()
  const center = { x: pot.x + pot.width / 2, y: pot.y + pot.height / 2 }
  await drag(page, mobile, center, { ...center, y: center.y + pot.height / 4 })
  assert.ok(Number(await travel.inputValue()) > 0)
  await travel.press('Home')
  await checkMechanism(page, 0, 12, 3)
  const track = await travel.boundingBox()
  const start = { x: track.x + 10, y: track.y + track.height / 2 }
  await drag(page, mobile, start, { ...start, x: track.x + track.width / 2 })
  const partial = Number(await travel.inputValue())
  assert.ok(partial > 40 && partial < 60)
  await checkMechanism(page, partial, 12 - 0.15 * partial, 3)
  // A pointer near the contact mark should land on it. A keyboard step must still move off it.
  const nearContact = { x: 10 + (track.width - 20) * 0.585, y: track.height / 2 }
  if (mobile) await travel.tap({ position: nearContact })
  else await travel.click({ position: nearContact })
  await checkMechanism(page, 60, 3, 3)
  assert.match(await page.locator('#motion-tip').innerText(), /先碰到/)
  await shot('approach')
  await travel.press('ArrowRight')
  assert.equal(await travel.inputValue(), '60.1')
  await travel.press('End')
  await checkMechanism(page, 100, 0, 0)
  await shot('seated')
  for (let i = 0; i < 2; i++) await travel.press('PageDown')
  await checkMechanism(page, 80, 1.5, 1.5)
  assert.match(await page.locator('#motion-tip').innerText(), /伸长/)
  for (let i = 0; i < 2; i++) await travel.press('PageDown')
  await checkMechanism(page, 60, 3, 3)
  await shot('contact')

  await use(page.locator('#to-sheet'))
  await sheet.waitFor()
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
  await checkMechanism(page, 60, 3, 3)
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
      await checkSize()
      await use(page.locator('#to-sheet'))
      await pick('section')
      await checkSize()
      await use(page.locator('#to-motion'))
      await checkMechanism(page, 60, 3, 3)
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
