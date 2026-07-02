import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Статическое SPA. base='./' — сборка работает и в корне, и в подпапке.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    target: 'es2020',
    cssMinify: true,
  },
})
