import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 5197 } })
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--disable-webgl'],
})
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 740 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  const cards = page.locator('.specimen')
  await cards.first().waitFor()
  for (let i = 0; i < 4; i++) {
    await cards.nth(i).click()
    await page.getByText('当前显示静态预览。', { exact: false }).waitFor()
    await page.locator('#levels [data-view=parts]').click()
    await page.waitForFunction(() =>
      [...document.images].some((im) => im.src.endsWith('-parts.webp') && im.naturalWidth > 0),
    )
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
      false,
    )
    await page.getByRole('link', { name: '返回首页' }).click()
    await cards.first().waitFor()
  }
  assert.deepEqual(errors, [])
  console.log('4 static previews OK')
} finally {
  await browser.close()
  await server.close()
}
