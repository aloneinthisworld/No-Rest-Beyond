import { defineConfig } from 'vite';

// Relative paths let the same build run on a web link and inside the later apps.
export default defineConfig({
  base: './',
  // The second page shows the moves. It is only for testing: take it out before release.
  build: { rolldownOptions: { input: ['index.html', 'moves.html'] } },
});
