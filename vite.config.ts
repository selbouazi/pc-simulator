import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // three.js va en su propio fragmento, que se carga después de la interfaz.
    chunkSizeWarningLimit: 1400,
  },
})
