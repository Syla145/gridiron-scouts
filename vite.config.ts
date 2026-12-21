import { defineConfig } from 'vite';

// Relative Pfade, damit der Build auch in Unterordnern (z. B. GitHub Pages) läuft.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
});
