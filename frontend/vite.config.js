import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',  // patient-service directly
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')  // /api/patients -> /patients
      },
      '/auth': {
        target: 'http://localhost:4005',  // auth-service directly
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/auth/, '')  // /auth/login -> /login
      }
    }
  }
})
