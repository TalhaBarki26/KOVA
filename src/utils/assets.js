/**
 * Resolves a local relative asset path against Vite's configured base URL
 * so assets work identically in dev, preview, and GitHub Pages subpaths.
 */
export function assetUrl(assetPath) {
  if (!assetPath) return '';
  if (/^https?:\/\//i.test(assetPath) || assetPath.startsWith('data:')) {
    return assetPath;
  }
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = String(assetPath).replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}
