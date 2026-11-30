import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    build: { license: { fileName: 'LICENSE.renderer.md' } },
    plugins: [react()],
    server: { host: '127.0.0.1' },
  },
})
