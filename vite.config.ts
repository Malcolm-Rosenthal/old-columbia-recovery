import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// `base: './'` makes every asset path relative, so the same build works on
// GitHub Pages (under /<repo-name>/) and when opened from a local server.
// Two pages: the activity (index.html) and the finale demo (demo.html).
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        demo: resolve(__dirname, 'demo.html'),
      },
    },
  },
});
