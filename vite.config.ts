import { defineConfig } from 'vitest/config';
import pkg from './package.json';

export default defineConfig({
  // Relative asset paths, so the build works from any sub-path (e.g. GitHub Pages).
  base: './',
  // Wave 20: the version shown in the footer.
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // Wave 19-20: the card preview and safety pages are built alongside the game.
  build: {
    rollupOptions: {
      input: { main: 'index.html', preview: 'preview.html', safety: 'safety.html' },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
