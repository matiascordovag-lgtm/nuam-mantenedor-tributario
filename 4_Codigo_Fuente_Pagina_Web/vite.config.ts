import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Expone el servidor a la red local (WiFi) para acceder desde el celular
    port: 5173,
    open: true
  }
})
