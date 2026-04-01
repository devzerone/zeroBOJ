// @MX:NOTE: Build script for CodeMirror 6 editor bundle
// @MX:SPEC: SPEC-EXT-003
// Uses esbuild to bundle CM6 dependencies into a single IIFE for Chrome extension injection.

import * as esbuild from 'esbuild';

// 기본적으로 minify 활성화, 개발 시 NODE_ENV=development로 해제 가능
const isProduction = process.env.NODE_ENV !== 'development';
const isWatch = process.argv.includes('--watch');

const buildOptions = {
  entryPoints: ['editor/editor-cm6-entry.js'],
  bundle: true,
  format: 'iife',
  globalName: 'ZeroBOJEditor',
  outfile: 'dist/editor-bundle.js',
  treeShaking: true,
  target: ['chrome114'],
  minify: isProduction,
  logLevel: 'info',
};

async function build() {
  try {
    if (isWatch) {
      const ctx = await esbuild.context(buildOptions);
      await ctx.watch();
      console.log('[watch] Watching for changes...');
    } else {
      const result = await esbuild.build(buildOptions);
      console.log('[build] Build complete.');
      if (result.errors.length > 0) {
        console.error('[build] Errors:', result.errors);
        process.exit(1);
      }
    }
  } catch (error) {
    console.error('[build] Failed:', error);
    process.exit(1);
  }
}

build();
