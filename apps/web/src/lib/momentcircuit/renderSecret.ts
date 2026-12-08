import crypto from 'node:crypto';

/**
 * The shared secret every internal MomentCircuit route requires in
 * `x-momentcircuit-render-secret`, compared in constant time.
 *
 * Fails closed: an unset secret, a missing header or a length mismatch all
 * refuse. Routes that write credentials or a bypass secret into the database
 * must call this BEFORE reading or writing anything.
 */
export function hasRenderSecret(headers: Headers): boolean {
  const expected = process.env.MOMENTCIRCUIT_RENDER_SECRET ?? '';
  const actual = headers.get('x-momentcircuit-render-secret') ?? '';
  if (!expected || !actual) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(actual);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
