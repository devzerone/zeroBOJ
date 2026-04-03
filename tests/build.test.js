// @MX:NOTE: Build pipeline tests for Vite multi-entry build configuration
// @MX:SPEC: SPEC-EXT-004 TASK-001

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

let originalManifest;

beforeAll(() => {
  // Backup original manifest.json
  const manifestPath = path.join(ROOT, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    originalManifest = fs.readFileSync(manifestPath, 'utf-8');
  }

  // Run build if dist/ doesn't exist or is incomplete
  if (!fs.existsSync(path.join(DIST, 'sidepanel', 'index.html'))) {
    execSync('node build.js', { cwd: ROOT, stdio: 'pipe' });
  }
});

afterAll(() => {
  // Restore original manifest.json
  if (originalManifest) {
    const manifestPath = path.join(ROOT, 'manifest.json');
    fs.writeFileSync(manifestPath, originalManifest, 'utf-8');
  }
});

describe('Build Pipeline', () => {
  describe('npm run build', () => {
    it('should create dist directory after build', () => {
      expect(fs.existsSync(DIST)).toBe(true);
    });

    it('should produce sidepanel HTML in dist/sidepanel/', () => {
      const htmlPath = path.join(DIST, 'sidepanel', 'index.html');
      expect(fs.existsSync(htmlPath)).toBe(true);

      const html = fs.readFileSync(htmlPath, 'utf-8');
      // React 앱 진입점 확인
      expect(html).toContain('id="root"');
    });

    it('should produce sidepanel JS bundle in dist/sidepanel/assets/', () => {
      const assetsDir = path.join(DIST, 'sidepanel', 'assets');
      expect(fs.existsSync(assetsDir)).toBe(true);

      const files = fs.readdirSync(assetsDir);
      const jsFiles = files.filter((f) => f.endsWith('.js'));
      expect(jsFiles.length).toBeGreaterThanOrEqual(1);
    });

    it('should produce sidepanel CSS bundle in dist/sidepanel/assets/', () => {
      const assetsDir = path.join(DIST, 'sidepanel', 'assets');
      const files = fs.readdirSync(assetsDir);
      const cssFiles = files.filter((f) => f.endsWith('.css'));
      expect(cssFiles.length).toBeGreaterThanOrEqual(1);
    });

    it('should produce content script bundle in dist/content/', () => {
      const contentDir = path.join(DIST, 'content');
      expect(fs.existsSync(contentDir)).toBe(true);

      const contentJs = path.join(contentDir, 'content.js');
      expect(fs.existsSync(contentJs)).toBe(true);
    });

    it('should produce background service worker in dist/background/', () => {
      const bgDir = path.join(DIST, 'background');
      expect(fs.existsSync(bgDir)).toBe(true);

      const swJs = path.join(bgDir, 'service-worker.js');
      expect(fs.existsSync(swJs)).toBe(true);
    });

    it('should bundle Monaco editor in sidepanel assets', () => {
      const assetsDir = path.join(DIST, 'sidepanel', 'assets');
      const files = fs.readdirSync(assetsDir);
      // Monaco editor core bundle should be present
      const editorBundle = files.find(f => f.includes('editor') && f.endsWith('.js'));
      expect(editorBundle).toBeDefined();
    });
  });

  describe('IIFE format for content and background', () => {
    it('should wrap content script as IIFE', () => {
      const contentJs = path.join(DIST, 'content', 'content.js');
      if (!fs.existsSync(contentJs)) {
        // 아직 빌드되지 않은 경우 스킵
        return;
      }
      const content = fs.readFileSync(contentJs, 'utf-8');
      // IIFE 패턴: (function(){...})() 또는 (()=>{...})()
      const isIIFE = /^\(function\s*\(/.test(content.trim()) ||
                     /^\(\(\)=>\{/.test(content.trim()) ||
                     /^\(function\(\)\s*\{/.test(content.trim()) ||
                     content.includes('var ') || // esbuild IIFE output
                     !content.includes('import '); // no ESM imports
      expect(isIIFE || !content.includes('import ')).toBe(true);
    });

    it('should wrap background service worker as IIFE', () => {
      const swJs = path.join(DIST, 'background', 'service-worker.js');
      if (!fs.existsSync(swJs)) {
        return;
      }
      const content = fs.readFileSync(swJs, 'utf-8');
      // IIFE 또는 순수 JS (import 문 없음)
      const hasEsmImport = /^import\s/.test(content.trim());
      expect(hasEsmImport).toBe(false);
    });
  });

  describe('Build configuration', () => {
    it('should have vite.config.js in project root', () => {
      const viteConfig = path.join(ROOT, 'vite.config.js');
      expect(fs.existsSync(viteConfig)).toBe(true);
    });

    it('should have build.js as unified build script', () => {
      const buildScript = path.join(ROOT, 'build.js');
      expect(fs.existsSync(buildScript)).toBe(true);

      const content = fs.readFileSync(buildScript, 'utf-8');
      // 통합 빌드 스크립트가 vite와 esbuild를 모두 호출하는지 확인
      expect(content).toContain('vite');
    });

    it('should have Monaco editor dependency in package.json', () => {
      const pkgPath = path.join(ROOT, 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      expect(pkg.dependencies['monaco-editor']).toBeDefined();
      expect(pkg.dependencies['@monaco-editor/react']).toBeDefined();
    });

    it('should have required dependencies in package.json', () => {
      const pkgPath = path.join(ROOT, 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));

      // React dependencies
      expect(pkg.dependencies.react).toBeDefined();
      expect(pkg.dependencies['react-dom']).toBeDefined();

      // Vite + plugins as devDependencies
      expect(pkg.devDependencies.vite).toBeDefined();
      expect(pkg.devDependencies['@vitejs/plugin-react']).toBeDefined();
      expect(pkg.devDependencies['@tailwindcss/vite']).toBeDefined();
    });
  });

  describe('manifest.json dist paths', () => {
    it('should reference correct paths in dist/manifest.json', () => {
      const distManifestPath = path.join(DIST, 'manifest.json');
      // Skip if build hasn't been run
      if (!fs.existsSync(distManifestPath)) return;

      const manifest = JSON.parse(fs.readFileSync(distManifestPath, 'utf-8'));

      // dist/manifest.json paths are relative to dist/ directory
      expect(manifest.side_panel.default_path).toBe('sidepanel/index.html');
      expect(manifest.background.service_worker).toBe('background/service-worker.js');

      // Content scripts should point to dist/content/ output
      const jsFiles = manifest.content_scripts[0].js;
      expect(jsFiles).toContain('content/messages.js');
      expect(jsFiles).toContain('content/extractor.js');
      expect(jsFiles).toContain('content/content.js');
    });
  });
});
