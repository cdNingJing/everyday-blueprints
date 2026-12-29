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
const paths = ['cube', 'mouse', 'rice-cooker', 'fan', 'derailleur', 'television']
async function checkLevels() {
  assert.deepEqual(await page.locator('#levels button:disabled').allTextContents(), [
    '运行',
    '推理',
    '创造',
  ])
  const before = page.url()
  await page.locator('#levels button:disabled').evaluateAll((buttons) =>
    buttons.forEach((button) => {
      button.focus()
      button.click()
      if (document.activeElement === button) throw Error('Disabled level focused')
    }),
  )
  assert.equal(page.url(), before)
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
  await checkLevels()
  assert.equal(await page.locator('.specimen').count(), 6)
  assert.ok(
    await page
      .locator('.specimen img')
      .evaluateAll((imgs) => imgs.length === 12 && imgs.every((img) => img.naturalWidth > 0)),
  )
  await capture('gallery')
  await page.getByText('图鉴说明', { exact: true }).click()
  await page.locator('.modal.show .btn-close').click()
  await page.locator('.modal').waitFor({ state: 'hidden' })
  for (const parts of [false, true]) {
    if (parts) {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.getByText('拆解', { exact: true }).click()
      await page.waitForTimeout(500)
      await capture('mobile')
    }
    for (const [i, id] of paths.entries()) {
      const suffix = parts ? '?view=parts' : ''
      const card = page.locator('[data-id="' + id + '"]')
      assert.equal(await card.getAttribute('href'), '/' + id + '/' + suffix)
      if (parts) await card.locator('.open-icon').click()
      else await card.click()
      await page.waitForURL('**/' + id + '/' + suffix)
      await page.locator('#progress').waitFor()
      await page.getByRole('link', { name: '返回首页' }).locator('.back-icon').waitFor()
      await page.getByRole('button', { name: '复位视角' }).locator('.reset-icon').waitFor()
      await page.waitForFunction(() =>
        document.querySelector('#progress')?.hasAttribute('aria-valuetext'),
      )
      await page.waitForTimeout(280)
      await checkOverflow()
      const range = page.locator('#progress')
      const value = Number(await range.inputValue())
      assert.equal(value, i === 0 ? (parts ? 28.6 : 0) : parts ? 0 : 100)
      await capture(id + (parts ? '-parts' : ''))
      await drag(range, 0.48)
      const mid = Number(await range.inputValue())
      assert.ok(mid > value * 0.3 && mid < Number(await range.getAttribute('max')) * 0.7)
      const player = page.locator('#play')
      await player.click()
      await page.waitForTimeout(450)
      await player.click()
      if (id !== 'cube') await page.locator('#part-callouts').waitFor()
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
      if (id === 'mouse') {
        const part = page.locator('button.part-callout').first()
        const code = await part.getAttribute('data-number')
        await part.click()
        assert.equal(await page.locator('#part').textContent(), '零件 #' + code)
        assert.equal(await page.locator('#mode').textContent(), '单件装配')
        await player.click()
      }
      if (i >= 2) {
        await steps.nth([3, 4, 4, 2][i - 2]).click()
        await page.getByRole('button', { name: '播放', exact: true }).waitFor()
        const tag = page.locator('button.part-callout').first()
        await tag.waitFor()
        const number = await tag.getAttribute('data-number')
        await tag.click()
        assert.equal(await page.locator('#part').textContent(), '零件 #' + number)
        await page.locator('#isolate').click()
        await page.waitForTimeout(200)
        await capture(id + '-detail' + (parts ? '-mobile' : ''))
        await drag(page.locator('canvas'), 0.64)
        await page.locator('#reset').click()
        await page.locator('#isolate').click()
        if (parts) {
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
      await page.getByRole('link', { name: '返回首页' }).click()
      await page.waitForURL(url + suffix)
      await checkOverflow()
      console.log(id, parts ? 'parts' : 'whole', 'OK')
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
