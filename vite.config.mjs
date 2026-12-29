import { resolve } from 'node:path'
import { defineConfig } from 'vite'
export default defineConfig({
 build:{rollupOptions:{input:['.','cube','mouse','rice-cooker','fan','derailleur','television'].map(folder=>resolve(folder,'index.html'))}},
})
