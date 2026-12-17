import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// FinanceFlow AI runs on 5176 so it can sit next to the EstateSphere apps (5173 to 5175).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5176 },
})
