import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = process.env.APP_URL
  ? null
  : await preview({ preview: { port: 5189, host: '127.0.0.1' } })
const url = process.env.APP_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
const folder = process.env.CAPTURE_DIR
if (folder) await mkdir(folder, { recursive: true })
const page = await browser.newPage({ viewport: { width: 1320, height: 860 } })
page.setDefaultTimeout(15000)
page.on('pageerror', (error) => errors.push(error.message))
page.on('response', (res) => {
  if (res.status() >= 400) errors.push(res.url() + ' ' + res.status())
})
const capture = async (name) => {
  if (folder) await page.screenshot({ path: folder + '/' + name + '.png', fullPage: true })
}
const paths = ['cube', 'mouse', 'rice-cooker', 'fan']
async function checkDirectory() {
  assert.equal(await page.locator('#levels').count(), 0)
  assert.equal(
    await page.getByRole('link', { name: '电饭煲二维工程图' }).getAttribute('href'),
    '/rice-cooker-drawing/',
  )
  for (const button of await page.locator('.actions .btn, .drawing-link').all()) {
    assert.match(await button.innerText(), /\p{Script=Han}/u)
  }
  assert.deepEqual(
    await page.locator('.specimen').evaluateAll((items) => items.map((el) => el.dataset.id)),
    paths,
  )
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.specimen img')].every((img) => img.naturalWidth > 0),
  )
}
async function checkVisibleButtonLabels() {
  const missing = await page
    .locator('button:visible, a.btn:visible')
    .evaluateAll((items) =>
      items.filter((item) => !/\p{Script=Han}/u.test(item.innerText)).map((item) => item.outerHTML),
    )
  assert.deepEqual(missing, [])
}
async function checkOverflow() {
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
    false,
    page.url(),
  )
}
async function drag(target, fraction) {
  const rect = await target.boundingBox()
  await page.mouse.move(rect.x + rect.width * 0.46, rect.y + rect.height * 0.5)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * fraction, rect.y + rect.height * 0.5, { steps: 6 })
  await page.mouse.up()
}
try {
  await page.goto(url, { waitUntil: 'networkidle' })
  await checkDirectory()
  await capture('gallery')
  await page.getByText('图鉴说明', { exact: true }).click()
  await page.locator('.modal.show').getByRole('button', { name: '关闭' }).click()
  await page.locator('.modal').waitFor({ state: 'hidden' })
  for (const mobile of [false, true]) {
    if (mobile) {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.waitForTimeout(500)
      await capture('mobile')
    }
    for (const [i, id] of paths.entries()) {
      const card = page.locator('[data-id="' + id + '"]')
      assert.equal(await card.getAttribute('href'), '/' + id + '/')
      if (mobile) await card.locator('.open-icon').click()
      else await card.click()
      await page.waitForURL('**/' + id + '/')
      await page.locator('#progress[aria-valuetext]').waitFor({ state: 'attached' })
      await page.locator('#poster').waitFor({ state: 'detached' })
      const views = page.locator('#levels button')
      assert.deepEqual(await views.allTextContents(), ['观察', '拆解'])
      assert.equal(await views.first().getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('#progress').isVisible(), false)
      await page.locator('button.part-callout').first().waitFor()
      assert.equal(Number(await page.locator('#progress').inputValue()), i === 0 ? 0 : 100)
      await checkVisibleButtonLabels()
      await capture(id + (mobile ? '-mobile' : ''))
      const canvas = await page.locator('canvas').elementHandle()
      await views.last().click()
      await page.locator('#progress').waitFor()
      assert.equal(await views.last().getAttribute('aria-pressed'), 'true')
      assert.equal(new URL(page.url()).searchParams.get('view'), 'parts')
      assert.ok(await canvas.evaluate((node) => node === document.querySelector('canvas')))
      await page.getByRole('link', { name: '返回首页' }).locator('.back-icon').waitFor()
      await page.getByRole('button', { name: '复位视角' }).locator('.reset-icon').waitFor()
      await page.waitForTimeout(280)
      await checkOverflow()
      const range = page.locator('#progress')
      const value = Number(await range.inputValue())
      assert.equal(value, i === 0 ? 28.6 : 0)
      await checkVisibleButtonLabels()
      await capture(id + (mobile ? '-parts-mobile' : '-parts'))
      await drag(range, 0.48)
      const mid = Number(await range.inputValue())
      assert.ok(mid > value * 0.3 && mid < Number(await range.getAttribute('max')) * 0.7)
      const player = page.locator('#play')
      await player.click()
      await checkVisibleButtonLabels()
      await page.waitForTimeout(450)
      await player.click()
      await page.locator('#part-callouts').waitFor()
      const paused = await range.inputValue()
      await page.waitForTimeout(150)
      assert.equal(await range.inputValue(), paused)
      await page.locator('#reset').click()
      const steps = page.locator('footer nav button')
      assert.equal(await steps.count(), id === 'rice-cooker' ? 7 : 8)
      if (await page.locator('#nl-badge-frame').count()) {
        const area = await page.locator('#nl-badge-frame').boundingBox()
        const last = await steps.last().boundingBox()
        if (area) assert.ok(last.y + last.height <= area.y, 'Stage overlaps host badge')
      }
      if (id === 'mouse' || id === 'cube') {
        const part = page.locator('button.part-callout').first()
        const code = await part.getAttribute('data-number')
        await part.click()
        assert.equal(await page.locator('#part').textContent(), '零件 #' + code)
        assert.equal(
          await page.locator('#mode').textContent(),
          id === 'mouse' ? '单件装配' : '单件观察',
        )
        await player.click()
      }
      if (i >= 2) {
        await steps.nth([3, 4][i - 2]).click()
        await page.getByRole('button', { name: '播放', exact: true }).waitFor()
        const tag = page.locator('button.part-callout').first()
        await tag.waitFor()
        const number = await tag.getAttribute('data-number')
        await tag.click()
        assert.equal(await page.locator('#part').textContent(), '零件 #' + number)
        await page.locator('#isolate').click()
        await page.waitForTimeout(200)
        await checkVisibleButtonLabels()
        await capture(id + '-detail' + (mobile ? '-mobile' : ''))
        await drag(page.locator('canvas'), 0.64)
        await page.locator('#reset').click()
        await page.locator('#isolate').click()
        if (mobile) {
          await page.locator('#replay').click()
          assert.equal(await page.locator('#part').textContent(), '零件 #' + number)
          assert.equal(await page.locator('#mode').textContent(), '单件装配')
          const start = Number(await range.inputValue())
          await page.waitForFunction(
            () => document.querySelector('#play').getAttribute('aria-label') !== '暂停',
          )
          assert.ok(Number(await range.inputValue()) > start)
          await capture(id + '-clip')
        } else {
          await page.keyboard.press('Escape')
          assert.equal(await page.locator('#inspection').isVisible(), false)
        }
        await page.locator('#inside').click()
        assert.equal(await page.locator('#inside').getAttribute('aria-pressed'), 'true')
        await page.locator('#inside').click()
      }
      for (const step of await steps.all()) {
        await step.click()
        await page.waitForTimeout(100)
      }
      await page.waitForFunction(() => document.querySelector('#progress').value === '100')
      await views.first().click()
      await page.locator('#levels [data-view=whole][aria-pressed=true]').waitFor()
      assert.equal(await views.first().getAttribute('aria-pressed'), 'true')
      assert.equal(new URL(page.url()).search, '')
      assert.ok(await canvas.evaluate((node) => node === document.querySelector('canvas')))
      await page.getByRole('link', { name: '返回首页' }).click()
      await page.waitForURL(url)
      await checkDirectory()
      await checkOverflow()
      console.log(id, mobile ? 'mobile' : 'desktop', 'OK')
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
