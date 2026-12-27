import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Las llamadas a /api se reenvían a la API PHP de XAMPP (http://localhost/barberia/api),
// así el navegador las ve como del mismo sitio. Sirve igual para `npm run dev` y `npm run preview`.
const proxy = {
  '/api': {
    target: 'http://localhost',
    rewrite: (ruta) => ruta.replace(/^\/api/, '/barberia/api'),
  },
}

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  build: {
    // La versión de producción queda en frontend/dist: ese contenido va a la raíz del hosting.
    outDir: 'dist',
    chunkSizeWarningLimit: 800,
  },
})
