// @MX:NOTE: Unified build script for zeroBOJ Chrome Extension
// @MX:SPEC: SPEC-EXT-004
// Orchestrates Vite (sidepanel React app with Monaco Editor), esbuild (content scripts, background worker).

import fs from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as viteBuild } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import esbuild from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const sidepanelDir = resolve(ROOT, 'sidepanel');
const isWatch = process.argv.includes('--watch');

// -------------------------------------------------------------------
// 1) Side panel React app (Vite + Monaco Editor)
// -------------------------------------------------------------------
async function buildSidepanel() {
  await viteBuild({
    root: sidepanelDir,
    base: './',
    plugins: [react(), tailwindcss()],
    build: {
      outDir: resolve(ROOT, 'dist/sidepanel'),
      emptyOutDir: true,
      rollupOptions: {
        input: {
          main: resolve(sidepanelDir, 'index.html'),
        },
        output: {
          entryFileNames: 'assets/sidepanel-[hash].js',
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash][extname]',
        },
      },
    },
    logLevel: isWatch ? 'warning' : 'info',
  });
  console.log('[sidepanel] Vite build complete.');
}

// -------------------------------------------------------------------
// 2) Content scripts (esbuild IIFE, no bundling)
// -------------------------------------------------------------------
async function buildContent() {
  const contentDir = resolve(ROOT, 'dist/content');
  fs.mkdirSync(contentDir, { recursive: true });

  const entries = [
    { src: 'shared/messages.js', out: 'messages.js' },
    { src: 'content/extractor.js', out: 'extractor.js' },
    { src: 'content/content.js', out: 'content.js' },
  ];

  for (const entry of entries) {
    const opts = {
      entryPoints: [resolve(ROOT, entry.src)],
      bundle: false,
      format: 'iife',
      outfile: resolve(ROOT, `dist/content/${entry.out}`),
      target: ['chrome114'],
      minify: !isWatch,
      logLevel: 'info',
    };
    await esbuild.build(opts);
  }
  console.log('[content] Build complete.');
}

// -------------------------------------------------------------------
// 3) Background service worker (esbuild IIFE)
// -------------------------------------------------------------------
async function buildBackground() {
  const bgDir = resolve(ROOT, 'dist/background');
  fs.mkdirSync(bgDir, { recursive: true });

  const opts = {
    entryPoints: [resolve(ROOT, 'background/service-worker.js')],
    bundle: true,
    format: 'iife',
    outfile: resolve(ROOT, 'dist/background/service-worker.js'),
    target: ['chrome114'],
    minify: !isWatch,
    logLevel: 'info',
  };
  await esbuild.build(opts);
  console.log('[background] Build complete.');
}

// -------------------------------------------------------------------
// 4) Copy static assets and generate manifest
// -------------------------------------------------------------------
function copyStaticAssets() {
  const distDir = resolve(ROOT, 'dist');

  // Copy icons/
  const iconsSrc = resolve(ROOT, 'icons');
  const iconsDest = resolve(distDir, 'icons');
  if (fs.existsSync(iconsSrc)) {
    fs.cpSync(iconsSrc, iconsDest, { recursive: true });
    console.log('[assets] Icons copied.');
  }

  // Read source manifest
  const manifestSrc = resolve(ROOT, 'manifest.json');
  const originalManifest = JSON.parse(fs.readFileSync(manifestSrc, 'utf-8'));

  // dist/manifest.json: paths relative to dist/ — strip dist/ prefix from all paths
  const stripDistPrefix = (p) => p.startsWith('dist/') ? p.slice(5) : p;

  const distOnlyManifest = JSON.parse(JSON.stringify(originalManifest));
  if (distOnlyManifest.background?.service_worker) {
    distOnlyManifest.background.service_worker = stripDistPrefix(distOnlyManifest.background.service_worker);
  }
  if (distOnlyManifest.content_scripts) {
    for (const cs of distOnlyManifest.content_scripts) {
      cs.js = cs.js.map(stripDistPrefix);
    }
  }
  if (distOnlyManifest.side_panel?.default_path) {
    distOnlyManifest.side_panel.default_path = stripDistPrefix(distOnlyManifest.side_panel.default_path);
  }
  // Write dist/manifest.json
  fs.writeFileSync(
    resolve(distDir, 'manifest.json'),
    JSON.stringify(distOnlyManifest, null, 2) + '\n',
    'utf-8',
  );
  console.log('[assets] dist/manifest.json generated.');
}

// -------------------------------------------------------------------
// Main
// -------------------------------------------------------------------
async function main() {
  console.log('[build] Starting zeroBOJ build...');
  console.time('[build] Total');

  const distDir = resolve(ROOT, 'dist');
  if (!isWatch && fs.existsSync(distDir)) {
    fs.rmSync(distDir, { recursive: true, force: true });
  }
  fs.mkdirSync(distDir, { recursive: true });

  if (isWatch) {
    await Promise.all([
      buildSidepanel(),
      buildContent(),
      buildBackground(),
    ]);
  } else {
    await Promise.all([
      buildSidepanel(),
      buildContent(),
      buildBackground(),
    ]);
  }

  // Copy static assets
  if (!isWatch) {
    copyStaticAssets();
  }

  console.timeEnd('[build] Total');
  console.log('[build] All builds completed successfully.');
}

main().catch((err) => {
  console.error('[build] Failed:', err);
  process.exit(1);
});
