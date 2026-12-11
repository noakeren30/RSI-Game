import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths, so the build works from any sub-path (e.g. GitHub Pages).
  base: './',
  // Wave 19: the card preview page is built alongside the game.
  build: {
    rollupOptions: { input: { main: 'index.html', preview: 'preview.html' } },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
