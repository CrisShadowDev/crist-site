import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        home: resolve(__dirname, 'index.html'),
        music: resolve(__dirname, 'music.html'),
        visuals: resolve(__dirname, 'visuals.html'),
        lore: resolve(__dirname, 'lore.html'),
        contact: resolve(__dirname, 'contact.html'),
      },
    },
  },
});
