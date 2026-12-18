import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative base './' works seamlessly on GitHub Pages (subpath) AND Cloudflare Pages (root)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
