import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Replace `RJoshi141` and `portfolio-v2` with your actual GitHub username & repo name
export default defineConfig({
  plugins: [react()],
  base: '/', // 👈 base must match your repo name exactly
})
