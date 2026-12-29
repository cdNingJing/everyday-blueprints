import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
export default defineConfig({
  appType: 'mpa',
  plugins: [
    {
      name: 'first-paint',
      transformIndexHtml: {
        order: 'pre',
        handler(html, ctx) {
          const slug = ctx.path.split('/').filter(Boolean)[0]
          if (!['cube', 'mouse', 'fan', 'rice-cooker'].includes(slug)) return html
          return html
            .replace(
              '</head>',
              `<style>
            html,body{background:#202731;color-scheme:dark;margin:0}
            #poster{position:fixed;inset:0;z-index:3;display:grid;place-items:center;pointer-events:none;background:radial-gradient(ellipse at 60% 40%, #475564 0%, #27303a 51%, #12171d 100%)}
            #poster img{width:min(100vw,118vh);height:72vh;object-fit:contain}
          </style>
          <link rel="preload" as="image" href="/objects/${slug}.webp">
          </head>`,
            )
            .replace(
              '<div id="app">',
              `<div id="poster" aria-hidden="true"><img alt="" fetchpriority="high" src="/objects/${slug}.webp"></div><div id="app">`,
            )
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
      input: ['.', 'cube', 'mouse', 'rice-cooker', 'fan'].map((folder) =>
        resolve(folder, 'index.html'),
      ),
    },
  },
})
