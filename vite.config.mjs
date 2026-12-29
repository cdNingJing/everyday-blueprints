import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
const exhibits = ['cube', 'mouse', 'rice-cooker', 'fan']
export default defineConfig({
  appType: 'mpa',
  plugins: [
    {
      name: 'first-paint',
      transformIndexHtml: {
        order: 'pre',
        handler(html, ctx) {
          const slug = ctx.path.split('/').filter(Boolean)[0]
          if (!exhibits.includes(slug)) return html
          // Keep the poster independent of CSS, JS and image request timing.
          const source = readFileSync(resolve('public/objects', slug + '.webp')).toString('base64')
          const css = readFileSync(resolve('src/poster.css'), 'utf8')
          const poster = `<div id="poster" data-id="${slug}" aria-hidden="true"><div>
             <img decoding="sync" alt="" src="data:image/webp;base64,${source}">
          </div></div>`
          return html
            .replace('</head>', `<style>${css}</style></head>`)
            .replace('<div id="app">', poster + '<div id="app">')
        },
      },
    },
    {
      name: 'include-licenses',
      generateBundle() {
        for (const fileName of ['LICENSE', 'THIRD-PARTY-NOTICES.txt']) {
          this.emitFile({
            type: 'asset',
            fileName: fileName === 'LICENSE' ? 'LICENSE.txt' : fileName,
            source: readFileSync(resolve(fileName)),
          })
        }
      },
    },
  ],
  build: {
    rollupOptions: {
      input: ['.', ...exhibits, 'rice-cooker-drawing'].map((folder) => resolve(folder, 'index.html')),
    },
  },
})
