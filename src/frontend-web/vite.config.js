import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,   // ➝ omogućava da vidiš sa telefona preko LAN IP
    port: 5173,
    strictPort: true,
  },
})
