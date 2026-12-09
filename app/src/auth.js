// Voter hashing and admin authentication.

const encoder = new TextEncoder();

/**
 * @param {string} text
 * @returns {Promise<Uint8Array>}
 */
async function sha256(text) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

/** @param {Uint8Array} bytes */
function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Anonymous voter id: hex SHA-256 of the client IP plus a secret salt. The raw IP is never stored.
 * @param {Request} request
 * @param {{ VOTE_SALT?: string }} env
 */
export async function voterHash(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  return toHex(await sha256(ip + (env.VOTE_SALT || '')));
}

/**
 * Constant-time string comparison (compares SHA-256 digests so lengths never leak).
 * @param {string} a
 * @param {string} b
 */
export async function timingSafeEqual(a, b) {
  const [ha, hb] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha[i] ^ hb[i];
  return diff === 0;
}

/**
 * True when the request carries `Authorization: Bearer <ADMIN_TOKEN>`.
 * A missing ADMIN_TOKEN secret denies all admin access.
 * @param {Request} request
 * @param {{ ADMIN_TOKEN?: string }} env
 */
export async function isAdmin(request, env) {
  const expected = env.ADMIN_TOKEN;
  const header = request.headers.get('Authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const given = match ? match[1].trim() : '';
  const equal = await timingSafeEqual(given, expected || '');
  return Boolean(expected) && Boolean(given) && equal;
}
