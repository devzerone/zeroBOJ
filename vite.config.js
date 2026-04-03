// @MX:NOTE: Vite configuration for zeroBOJ Chrome Extension sidepanel
// @MX:SPEC: SPEC-EXT-004
// Side panel React app build with React plugin and Tailwind CSS v4.
// Monaco Editor workers를 로컬에서 로드하도록 CSP workaround

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: resolve(__dirname, 'dist/sidepanel'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'sidepanel/index.html'),
      },
      output: {
        entryFileNames: 'assets/sidepanel-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
