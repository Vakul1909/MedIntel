import { isDbConnected } from '../config/db.js';
import * as ml from '../services/mlService.js';
import { ApiError, ok } from '../utils/ApiError.js';

export async function health(_req, res) {
  const mlHealth = await ml.getHealth();
  const database = isDbConnected() ? 'connected' : 'disconnected';
  const healthy = database === 'connected' && mlHealth.status === 'ok';
  res.status(healthy ? 200 : 503).json({
    success: healthy,
    data: {
      server: 'ok',
      database,
      mlService: mlHealth.status ?? 'unreachable',
      models: mlHealth.models ?? null,
      timestamp: new Date().toISOString(),
    },
  });
}

export async function modelInfo(_req, res) {
  const info = await ml.getModelInfo();
  return ok(res, { models: info.models, unavailable: info.unavailable });
}

export async function metrics(req, res) {
  const { disease } = req.params;
  if (!['diabetes', 'cancer'].includes(disease)) throw ApiError.notFound('Unknown disease.');
  const report = await ml.getMetrics(disease);
  return ok(res, { report });
}
