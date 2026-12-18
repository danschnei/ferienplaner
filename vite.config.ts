import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative base './' works seamlessly on GitHub Pages (subpath) AND Cloudflare Pages (root)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            return 'vendor';
          }
          if (id.includes('/src/data/destinations') || id.includes('\\src\\data\\destinations') || id.includes('/src/data/activityCatalog') || id.includes('\\src\\data\\activityCatalog')) {
            return 'catalog-data';
          }
          return undefined;
        },
      },
    },
  },
});
