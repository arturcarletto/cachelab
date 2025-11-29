import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/cachelab': 'http://localhost:8080',
      '/products': 'http://localhost:8080',
      '/customers': 'http://localhost:8080',
      '/orders': 'http://localhost:8080'
    }
  }
})
