import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { validationResult } from 'express-validator';
import { isDbConnected } from '../config/db.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/** Collects express-validator errors into one 422 response: { field: message } */
export function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = {};
  for (const e of result.array()) {
    const field = e.path || e.param || 'request';
    if (!details[field]) details[field] = e.msg;
  }
  return next(ApiError.validation('Some fields are missing or invalid.', details));
}

/** Returns 503 straight away for database routes while MongoDB is unreachable. */
export function requireDb(_req, _res, next) {
  if (!isDbConnected()) {
    return next(ApiError.unavailable('DATABASE_UNAVAILABLE', 'The database is currently unavailable. Please try again shortly.'));
  }
  return next();
}

const limiterResponse = (_req, res) =>
  res.status(429).json({
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a few minutes and try again.' },
  });

export const apiLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  limit: env.rateLimit.max,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: limiterResponse,
});

export const predictLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.rateLimit.predictMax,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.ip),
  handler: limiterResponse,
});

export function notFound(req, _res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found.`));
}

/** Centralised error handler: consistent JSON, no stack traces or internal paths. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let error = err;

  if (!(error instanceof ApiError)) {
    if (err.type === 'entity.parse.failed') {
      error = ApiError.badRequest('Request body is not valid JSON.');
    } else if (err.type === 'entity.too.large') {
      error = new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.');
    } else if (err.name === 'ValidationError') {
      // Mongoose schema validation
      const details = Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v.message]));
      error = ApiError.validation('Invalid data.', details);
    } else if (err.name === 'CastError') {
      error = ApiError.notFound();
    } else if (err.code === 11000) {
      error = ApiError.conflict('A record with these details already exists.');
    } else if (/Mongo(Server|Network|NotConnected|ServerSelection)/.test(err.name || '') || err.name === 'MongooseServerSelectionError') {
      error = ApiError.unavailable('DATABASE_UNAVAILABLE', 'The database is currently unavailable. Please try again shortly.');
    } else {
      console.error('[error]', err);
      error = new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong on our side. Please try again.');
    }
  }

  const body = { success: false, error: { code: error.code, message: error.message } };
  if (error.details) body.error.details = error.details;
  res.status(error.status || 500).json(body);
}
