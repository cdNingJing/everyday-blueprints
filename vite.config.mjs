import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
const exhibits = ['cube', 'mouse', 'rice-cooker', 'fan', 'kettle', 'fridge']
export default defineConfig({
  appType: 'mpa',
  plugins: [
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
      input: ['.', ...exhibits, 'rice-cooker-drawing', 'logo'].map((folder) =>
        resolve(folder, 'index.html'),
      ),
    },
  },
})
