/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    setupFiles: ['./src/test-setup.ts'],
    testTimeout: 20000,
    hookTimeout: 20000,
    teardownTimeout: 20000,
  },
})
