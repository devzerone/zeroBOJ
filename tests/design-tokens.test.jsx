// @MX:NOTE: Design token verification tests for Tailwind CSS v4 @theme
// @MX:SPEC: SPEC-EXT-004 TASK-003

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

describe('Design Tokens', () => {
  it('should have @theme directive in index.css', () => {
    const cssPath = path.join(ROOT, 'src', 'index.css');
    const css = fs.readFileSync(cssPath, 'utf-8');
    expect(css).toContain('@theme');
  });

  it('should define color tokens matching sidepanel.css variables', () => {
    const cssPath = path.join(ROOT, 'src', 'index.css');
    const css = fs.readFileSync(cssPath, 'utf-8');

    const colorTokens = [
      '--color-bg',
      '--color-surface',
      '--color-border',
      '--color-text',
      '--color-text-secondary',
      '--color-primary',
      '--color-primary-hover',
      '--color-pass',
      '--color-pass-bg',
      '--color-fail',
      '--color-fail-bg',
      '--color-waiting',
      '--color-waiting-bg',
    ];

    for (const token of colorTokens) {
      expect(css).toContain(token);
    }
  });

  it('should define font tokens', () => {
    const cssPath = path.join(ROOT, 'src', 'index.css');
    const css = fs.readFileSync(cssPath, 'utf-8');

    expect(css).toContain('--font-mono');
    expect(css).toContain('--font-sans');
  });

  it('should define spacing tokens', () => {
    const cssPath = path.join(ROOT, 'src', 'index.css');
    const css = fs.readFileSync(cssPath, 'utf-8');

    const spacingTokens = [
      '--spacing-xs',
      '--spacing-sm',
      '--spacing-md',
      '--spacing-lg',
    ];

    for (const token of spacingTokens) {
      expect(css).toContain(token);
    }
  });

  it('should import tailwindcss theme', () => {
    const cssPath = path.join(ROOT, 'src', 'index.css');
    const css = fs.readFileSync(cssPath, 'utf-8');
    expect(css).toContain('@import "tailwindcss/theme"');
  });
});
