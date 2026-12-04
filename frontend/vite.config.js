import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // react() transforma o JSX e liga o Fast Refresh; tailwindcss() gera só as classes que aparecem nos arquivos
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
})
