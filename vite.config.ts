import { defineConfig } from 'vite';

// Relative paths let the same build run on a web link and inside the later apps.
export default defineConfig({
  base: './',
  // The other pages show the moves and the depth tricks. They are only for testing: take them out before release.
  build: { rolldownOptions: { input: ['index.html', 'moves.html', 'depth.html'] } },
});
