// Eval clinic Worker entry point.

import { isAdmin, voterHash } from './auth.js';
import {
  createRequest,
  getPublicRequest,
  listAdminRequests,
  listPublicRequests,
  updateRequestStatus,
  voteForRequest
} from './db.js';
import { checkRateLimit } from './ratelimit.js';
import { renderPage } from './render.js';
import { Router } from './router.js';
import {
  parseId,
  validateStatusFilter,
  validateStatusUpdate,
  validateSubmission
} from './validate.js';

/**
 * @typedef {object} Env
 * @property {D1Database} DB
 * @property {string} [ADMIN_TOKEN]
 * @property {string} [VOTE_SALT]
 */

export const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer'
};

const MAX_BODY_BYTES = 32 * 1024;

/**
 * @param {unknown} data
 * @param {number} [status]
 * @param {Record<string,string>} [headers]
 */
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers }
  });
}

/**
 * @param {number} status
 * @param {string} field
 * @param {string} message
 * @param {Record<string,string>} [headers]
 */
function jsonError(status, field, message, headers) {
  return json({ errors: [{ field, message }] }, status, headers);
}

/**
 * @param {string} body
 * @param {number} [status]
 */
function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

/** @param {string} location */
function seeOther(location) {
  return new Response(null, { status: 303, headers: { Location: location } });
}

/** @param {Request} request */
function isFormRequest(request) {
  const type = (request.headers.get('Content-Type') || '').toLowerCase();
  return (
    type.startsWith('application/x-www-form-urlencoded') || type.startsWith('multipart/form-data')
  );
}

class BodyError extends Error {
  /**
   * @param {number} status
   * @param {string} message
   */
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Parse a JSON or form body into a plain object. For repeated form keys the last value wins.
 * @param {Request} request
 * @returns {Promise<unknown>}
 */
async function readBody(request) {
  const declared = Number(request.headers.get('Content-Length') || '0');
  if (declared > MAX_BODY_BYTES) throw new BodyError(413, 'request body is too large');
  if (isFormRequest(request)) {
    const form = await request.formData();
    /** @type {Record<string, string>} */
    const out = {};
    for (const [key, value] of form.entries()) {
      if (typeof value === 'string') out[key] = value;
    }
    return out;
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new BodyError(413, 'request body is too large');
  try {
    return JSON.parse(text);
  } catch {
    throw new BodyError(400, 'must be valid JSON');
  }
}

/**
 * Apply the per-voter POST rate limit. Returns a 429 response when exceeded.
 * @param {Request} request
 * @param {Env} env
 */
async function rateLimited(request, env) {
  const key = await voterHash(request, env);
  const { allowed, retryAfter } = checkRateLimit(key);
  if (allowed) return { key, response: null };
  const headers = { 'Retry-After': String(retryAfter) };
  if (isFormRequest(request)) {
    const res = html(
      renderPage({
        requests: await listPublicRequests(env.DB, null),
        errors: [{ field: 'rate limit', message: 'Too many submissions. Please wait a minute.' }]
      }),
      429
    );
    res.headers.set('Retry-After', headers['Retry-After']);
    return { key, response: res };
  }
  return {
    key,
    response: jsonError(429, 'rate_limit', 'too many requests, try again later', headers)
  };
}

/** @type {Router} */
const router = new Router();

router.on('GET', '/healthz', () => new Response('ok', { headers: { 'Content-Type': 'text/plain' } }));

router.on('GET', '/', async (request, env, _params, url) => {
  const requests = await listPublicRequests(env.DB, null);
  return html(renderPage({ requests, submitted: url.searchParams.get('submitted') === '1' }));
});

router.on('GET', '/api/requests', async (_request, env, _params, url) => {
  const filter = validateStatusFilter(url.searchParams.get('status'));
  if (filter.errors.length) return json({ errors: filter.errors }, 400);
  return json({ requests: await listPublicRequests(env.DB, filter.status) });
});

router.on('GET', '/api/requests/:id', async (_request, env, params) => {
  const id = parseId(params.id);
  const row = id === null ? null : await getPublicRequest(env.DB, id);
  if (!row) return jsonError(404, 'id', 'request not found');
  return json(row);
});

router.on('POST', '/api/requests', async (request, env) => {
  const limit = await rateLimited(request, env);
  if (limit.response) return limit.response;
  const form = isFormRequest(request);
  let body;
  try {
    body = await readBody(request);
  } catch (err) {
    if (!(err instanceof BodyError)) throw err;
    return jsonError(err.status, 'body', err.message);
  }
  const result = validateSubmission(body);
  if (result.errors.length || !result.request) {
    if (form) {
      const requests = await listPublicRequests(env.DB, null);
      return html(
        renderPage({
          requests,
          errors: result.errors,
          values: /** @type {Record<string, unknown>} */ (body)
        }),
        400
      );
    }
    return json({ errors: result.errors }, 400);
  }
  const created = await createRequest(env.DB, result.request, result.lead || null);
  if (form) return seeOther('/?submitted=1');
  return json(created, 201, { Location: `/api/requests/${created.id}` });
});

router.on('POST', '/api/requests/:id/vote', async (request, env, params) => {
  const limit = await rateLimited(request, env);
  if (limit.response) return limit.response;
  const id = parseId(params.id);
  const result = id === null ? null : await voteForRequest(env.DB, id, limit.key);
  if (!result || id === null) {
    if (isFormRequest(request)) return seeOther('/#board');
    return jsonError(404, 'id', 'request not found');
  }
  if (isFormRequest(request)) return seeOther(`/#request-${id}`);
  return json({ id, votes: result.votes, counted: result.counted });
});

router.on('GET', '/api/admin/requests', async (request, env, _params, url) => {
  if (!(await isAdmin(request, env))) return unauthorized();
  const filter = validateStatusFilter(url.searchParams.get('status'));
  if (filter.errors.length) return json({ errors: filter.errors }, 400);
  return json(
    { requests: await listAdminRequests(env.DB, filter.status) },
    200,
    { 'Cache-Control': 'no-store' }
  );
});

router.on('PATCH', '/api/admin/requests/:id', async (request, env, params) => {
  if (!(await isAdmin(request, env))) return unauthorized();
  const id = parseId(params.id);
  if (id === null) return jsonError(404, 'id', 'request not found');
  let body;
  try {
    body = await readBody(request);
  } catch (err) {
    if (!(err instanceof BodyError)) throw err;
    return jsonError(err.status, 'body', err.message);
  }
  const update = validateStatusUpdate(body);
  if (update.errors.length || !update.status) return json({ errors: update.errors }, 400);
  const row = await updateRequestStatus(env.DB, id, update.status, update.status_note ?? null);
  if (!row) return jsonError(404, 'id', 'request not found');
  return json(row, 200, { 'Cache-Control': 'no-store' });
});

function unauthorized() {
  return jsonError(401, 'authorization', 'missing or invalid admin token', {
    'WWW-Authenticate': 'Bearer'
  });
}

/**
 * @param {Request} request
 * @param {Env} env
 * @returns {Promise<Response>}
 */
async function route(request, env) {
  const url = new URL(request.url);
  const found = router.match(request.method, url.pathname);
  if (!found) {
    if (url.pathname.startsWith('/api/')) return jsonError(404, 'path', 'not found');
    return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  }
  if ('allowed' in found) {
    return jsonError(405, 'method', 'method not allowed', { Allow: found.allowed.join(', ') });
  }
  try {
    return await found.handler(request, env, found.params, url);
  } catch (err) {
    console.error('unhandled error', err instanceof Error ? err.message : err);
    return jsonError(500, 'server', 'internal error');
  }
}

/**
 * Copy the response with security headers applied (works for immutable responses too).
 * @param {Response} response
 */
export function withSecurityHeaders(response) {
  const res = new Response(response.body, response);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v);
  return res;
}

export default {
  /**
   * @param {Request} request
   * @param {Env} env
   * @returns {Promise<Response>}
   */
  async fetch(request, env) {
    return withSecurityHeaders(await route(request, env));
  }
};
