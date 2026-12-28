import { FEATURES, OPTIONAL_FEATURES } from '../config/features.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Structural validation of prediction inputs before they leave Express:
 *  - body must be an object (either flat or { features: {...} })
 *  - only known feature names, every required feature present
 *  - every value is a finite number (or null for optional fields)
 * Numeric strings such as "120" are converted to numbers.
 */
export function validatePredictionInput(disease) {
  const allowed = FEATURES[disease];
  const optional = new Set(OPTIONAL_FEATURES[disease]);

  return (req, _res, next) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return next(ApiError.badRequest('Request body must be a JSON object of input values.'));
    }
    const src = body.features && typeof body.features === 'object' ? body.features : body;
    const details = {};
    const clean = {};

    for (const key of Object.keys(src)) {
      if (!allowed.includes(key)) details[key] = 'Unknown field.';
    }
    for (const f of allowed) {
      let v = src[f];
      if (v === undefined || v === null || v === '') {
        if (optional.has(f)) clean[f] = null;
        else details[f] = `${f} is required.`;
        continue;
      }
      if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v))) v = Number(v);
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        details[f] = `${f} must be a number.`;
        continue;
      }
      clean[f] = v;
    }

    if (Object.keys(details).length) {
      return next(ApiError.validation('Some input values are missing or invalid.', details));
    }
    req.body = { features: clean };
    return next();
  };
}
