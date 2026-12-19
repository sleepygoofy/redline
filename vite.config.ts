import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // proxy/ is a separate Node server with its own pages; keep Vite out of it.
  optimizeDeps: { entries: ['index.html'] },
  // Self-hosted games run in sandboxed frames (origin "null"), so their fonts, JSON and modules need CORS.
  server: { watch: { ignored: ['**/proxy/**'] }, cors: { origin: '*' } },
  preview: { cors: { origin: '*' } },
  build: {
    chunkSizeWarningLimit: 900,
  },
})
