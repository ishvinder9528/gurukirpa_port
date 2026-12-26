import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // The security rules in netlify.toml allow fonts only as files, not inside the CSS.
  build: { assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined) },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
})
