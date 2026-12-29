import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'

const server = await createServer({ server: { port: 5194, host: '127.0.0.1' } })
await server.listen()
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  page.on('pageerror', (err) => console.error(err))
  await page.goto(server.resolvedUrls.local[0] + 'tools/preview.html')
  await mkdir('public/objects', { recursive: true })
  for (const id of process.argv.length > 2
    ? process.argv.slice(2)
    : ['cube', 'mouse', 'rice-cooker', 'fan', 'derailleur', 'television']) {
    const frames = await page.evaluate(async (slug) => {
      const { renderObjectViews } = await import('/tools/render.ts')
      return renderObjectViews(slug)
    }, id)
    for (const [view, data] of Object.entries(frames)) {
      await writeFile(
        'public/objects/' + id + view + '.webp',
        Buffer.from(data.split(',')[1], 'base64'),
      )
    }
    console.log(id)
  }
} finally {
  await browser.close()
  await server.close()
}
