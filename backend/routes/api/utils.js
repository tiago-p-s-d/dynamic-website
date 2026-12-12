const createError = require('http-errors');

/** Wraps an async handler so rejected promises reach the Express error handler. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Normalizes a route: leading slash, no trailing slash, no query/hash. "" -> "/". */
function normalizeUrl(url) {
  if (typeof url !== 'string') return null;
  let clean = url.trim().split(/[?#]/)[0];
  if (!clean.startsWith('/')) clean = '/' + clean;
  clean = clean.replace(/\/{2,}/g, '/');
  if (clean.length > 1) clean = clean.replace(/\/+$/, '');
  return clean;
}

/** mysql2 usually returns JSON columns already parsed, but be defensive. */
function parseConfig(config) {
  if (config == null) return {};
  if (typeof config === 'string') {
    try {
      return JSON.parse(config);
    } catch {
      return {};
    }
  }
  return config;
}

function parseId(value, name = 'id') {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw createError(400, `Invalid ${name}`);
  return id;
}

module.exports = { asyncHandler, normalizeUrl, parseConfig, parseId };
