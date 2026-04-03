// @MX:NOTE: Vitest configuration for zeroBOJ Chrome Extension
// @MX:SPEC: SPEC-EXT-004

import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/**/*.test.{js,jsx}'],
    setupFiles: ['./tests/setup.js'],
    coverage: {
      exclude: [
        'build.js',
        'src/main.jsx',
        'vite.config.js',
        'tests/**',
        'dist/**',
      ],
    },
  },
});
