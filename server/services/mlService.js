import axios from 'axios';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Thin client for the Flask ML microservice. All model inference goes through here;
 * the React app never talks to Flask directly.
 */
const client = axios.create({
  baseURL: env.mlServiceUrl,
  timeout: env.mlTimeoutMs,
  headers: { 'Content-Type': 'application/json', 'X-Internal-Key': env.mlInternalKey },
});

function translateError(err) {
  if (err.response) {
    const { status, data } = err.response;
    const e = data?.error || {};
    if (status === 422 || status === 400) {
      return ApiError.validation(e.message || 'Invalid input values.', e.details);
    }
    if (status === 503) {
      return ApiError.unavailable('MODEL_UNAVAILABLE', e.message || 'The prediction model is currently unavailable.');
    }
    if (status === 401) {
      console.error('[ml] Flask rejected the internal API key - check ML_INTERNAL_API_KEY in both .env files.');
      return new ApiError(502, 'ML_SERVICE_AUTH', 'The prediction service is misconfigured. Please contact the administrator.');
    }
    console.error(`[ml] Unexpected ${status} from ML service:`, e.code || '');
    return new ApiError(502, 'ML_SERVICE_ERROR', 'The prediction service returned an unexpected error.');
  }
  // No response: refused connection, DNS failure or timeout
  console.error(`[ml] ML service unreachable: ${err.code || err.message}`);
  return ApiError.unavailable(
    'ML_SERVICE_UNAVAILABLE',
    'The prediction service is currently unavailable. Please try again in a moment.',
  );
}

export async function predict(disease, features) {
  try {
    const { data } = await client.post(`/predict/${disease}`, features);
    return data;
  } catch (err) {
    throw translateError(err);
  }
}

export async function getModelInfo() {
  try {
    const { data } = await client.get('/model-info');
    return data;
  } catch (err) {
    throw translateError(err);
  }
}

export async function getMetrics(disease) {
  try {
    const { data } = await client.get(`/metrics/${disease}`);
    return data.report;
  } catch (err) {
    if (err.response?.status === 404) throw ApiError.notFound('Evaluation report not found.');
    throw translateError(err);
  }
}

export async function getHealth() {
  try {
    const { data } = await client.get('/health', { timeout: 2500 });
    return data;
  } catch (err) {
    if (err.response?.data) return err.response.data; // degraded, still informative
    return { status: 'unreachable' };
  }
}
