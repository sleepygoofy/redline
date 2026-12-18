import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // proxy/ is a separate Node server with its own pages; keep Vite out of it.
  optimizeDeps: { entries: ['index.html'] },
  server: { watch: { ignored: ['**/proxy/**'] } },
  build: {
    chunkSizeWarningLimit: 900,
  },
})
