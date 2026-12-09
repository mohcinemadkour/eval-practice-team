// Minimal method + path router. Patterns use `:name` segments.

/**
 * @typedef {(request: Request, env: any, params: Record<string, string>, url: URL) => Promise<Response> | Response} Handler
 * @typedef {{ method: string, parts: string[], handler: Handler }} Route
 */

export class Router {
  constructor() {
    /** @type {Route[]} */
    this.routes = [];
  }

  /**
   * @param {string} method
   * @param {string} pattern
   * @param {Handler} handler
   */
  on(method, pattern, handler) {
    this.routes.push({ method, parts: split(pattern), handler });
    return this;
  }

  /**
   * Find a handler. Returns {handler, params}, {allowed} when only the method differs, or null.
   * @param {string} method
   * @param {string} pathname
   * @returns {{ handler: Handler, params: Record<string,string> } | { allowed: string[] } | null}
   */
  match(method, pathname) {
    const parts = split(pathname);
    /** @type {string[]} */
    const allowed = [];
    for (const route of this.routes) {
      const params = matchParts(route.parts, parts);
      if (!params) continue;
      if (route.method === method) return { handler: route.handler, params };
      allowed.push(route.method);
    }
    return allowed.length ? { allowed } : null;
  }
}

/** @param {string} path */
function split(path) {
  return path.split('/').filter(Boolean);
}

/**
 * @param {string[]} pattern
 * @param {string[]} parts
 * @returns {Record<string,string> | null}
 */
function matchParts(pattern, parts) {
  if (pattern.length !== parts.length) return null;
  /** @type {Record<string,string>} */
  const params = {};
  for (let i = 0; i < pattern.length; i++) {
    const p = pattern[i];
    if (p.startsWith(':')) {
      let value;
      try {
        value = decodeURIComponent(parts[i]);
      } catch {
        return null;
      }
      params[p.slice(1)] = value;
    } else if (p !== parts[i]) {
      return null;
    }
  }
  return params;
}
