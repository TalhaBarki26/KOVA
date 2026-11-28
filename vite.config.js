import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Default to '/' (Vercel / root hosting).
// Set VITE_BASE=/<repo-name>/ (e.g. via GitHub Actions) for GitHub Pages project sites.
function normalizeBase(rawBase) {
  if (!rawBase || rawBase.trim() === '' || rawBase.trim() === '/') {
    return '/';
  }
  const trimmed = rawBase.trim().replace(/^\/+|\/+$/g, '');
  return `/${trimmed}/`;
}

const base = normalizeBase(process.env.VITE_BASE);

// Inject resolved base path into dist/404.html so static fallback works under both '/' and '/<repo>/'
function injectBaseIntoFallback(resolvedBase) {
  return {
    name: 'inject-base-into-404',
    closeBundle() {
      const fallbackPath = path.resolve(process.cwd(), 'dist', '404.html');
      if (fs.existsSync(fallbackPath)) {
        const html = fs.readFileSync(fallbackPath, 'utf8');
        fs.writeFileSync(fallbackPath, html.replaceAll('__VITE_BASE__', resolvedBase), 'utf8');
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), injectBaseIntoFallback(base)],
  base,
});
