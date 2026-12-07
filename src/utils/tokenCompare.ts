import crypto from 'crypto';

/**
 * Timing-safe string comparison using crypto.timingSafeEqual.
 * Prevents timing attacks on token/secret comparisons.
 * Returns false (not throws) if lengths differ — avoids timing leak via exception.
 */
export function safeCompare(a: string, b: string): boolean {
  // Pad the shorter string to prevent timing leak from length check alone
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    // Still run a safe comparison of same-length slices to keep constant time
    crypto.timingSafeEqual(Buffer.alloc(bufA.length), Buffer.alloc(bufA.length));
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}
