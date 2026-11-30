import { defineConfig } from 'vite';

// `base: './'` makes every asset path relative, so the same build works on
// GitHub Pages (under /<repo-name>/) and when opened from a local server.
export default defineConfig({
  base: './',
});
