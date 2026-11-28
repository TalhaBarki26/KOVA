import { ApiError } from './errors';

// Fixed demo salt so seeded password hashes in seed.json match browser Web Crypto hashes.
// NOTE: Client-side SHA-256 hashing is demo-grade security only; never use this in production.
const DEMO_PASSWORD_SALT = 'kova-demo-salt-v1:';

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Hashes a plaintext password using the browser's Web Crypto SHA-256 subtle API.
 */
export async function hashPassword(password) {
  if (!globalThis.crypto?.subtle) {
    throw new ApiError(
      500,
      'Web Crypto API is unavailable in this browser context.',
      'CRYPTO_UNAVAILABLE'
    );
  }
  const encoded = new TextEncoder().encode(`${DEMO_PASSWORD_SALT}${password}`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return toHex(digest);
}

/**
 * Verifies a plaintext password against a stored SHA-256 hex digest.
 */
export async function verifyPassword(password, expectedHash) {
  const candidateHash = await hashPassword(password);
  return candidateHash === expectedHash;
}

/**
 * Generates an uppercase random hex token (used for order numbers and session IDs).
 */
export function generateRandomHex(byteLength = 3) {
  const bytes = new Uint8Array(byteLength);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}
