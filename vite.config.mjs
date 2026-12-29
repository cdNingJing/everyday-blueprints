import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
export default defineConfig({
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
      input: ['.', 'cube', 'mouse', 'rice-cooker', 'fan', 'derailleur', 'television'].map(
        (folder) => resolve(folder, 'index.html'),
      ),
    },
  },
})
