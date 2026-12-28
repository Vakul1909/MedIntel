import mongoose from 'mongoose';
import { DISEASE_LABELS, Prediction } from '../models/Prediction.js';
import * as ml from '../services/mlService.js';
import { ApiError, ok } from '../utils/ApiError.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Shared flow: forward to Flask -> save successful prediction -> return saved record. */
function makePredictHandler(disease) {
  return async (req, res) => {
    const features = req.body.features ?? req.body;
    const result = await ml.predict(disease, features); // throws ApiError on any failure

    const doc = await Prediction.create({
      disease,
      inputs: result.inputs,
      prediction: result.prediction,
      predictionCode: result.prediction_code,
      probability: result.probability,
      positiveProbability: result.positive_probability,
      modelInfo: { algorithm: result.model?.algorithm, version: result.model?.version },
    });

    return ok(res, { prediction: doc.toPublic(), probabilities: result.probabilities ?? null, message: result.message }, 201);
  };
}

export const predictDiabetes = makePredictHandler('diabetes');
export const predictCancer = makePredictHandler('cancer');

export async function history(req, res) {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const filter = {};

  if (req.query.disease) filter.disease = req.query.disease;
  if (req.query.result) filter.prediction = req.query.result;
  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
    if (req.query.to) {
      const to = new Date(req.query.to);
      if (/^\d{4}-\d{2}-\d{2}$/.test(req.query.to)) to.setUTCHours(23, 59, 59, 999); // inclusive day
      filter.createdAt.$lte = to;
    }
  }
  if (req.query.search) {
    const q = req.query.search.trim();
    const rx = new RegExp(escapeRegex(q), 'i');
    const or = [{ prediction: rx }, { 'modelInfo.algorithm': rx }];
    const matchingDiseases = Object.entries(DISEASE_LABELS).filter(([, l]) => rx.test(l)).map(([k]) => k);
    if (matchingDiseases.length) or.push({ disease: { $in: matchingDiseases } });
    if (mongoose.isValidObjectId(q)) or.push({ _id: q });
    filter.$or = or;
  }

  const [items, total] = await Promise.all([
    Prediction.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Prediction.countDocuments(filter),
  ]);

  return ok(res, {
    items: items.map((p) => p.toPublic({ includeInputs: false })),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

async function findById(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.notFound('Prediction not found.');
  const doc = await Prediction.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Prediction not found.');
  return doc;
}

export async function getOne(req, res) {
  const doc = await findById(req);
  return ok(res, { prediction: doc.toPublic() });
}

export async function removeOne(req, res) {
  const doc = await findById(req);
  await doc.deleteOne();
  return ok(res, { id: doc._id.toString() }, 200, 'Prediction deleted.');
}

export async function removeAll(req, res) {
  const { deletedCount } = await Prediction.deleteMany({});
  return ok(res, { deletedCount }, 200, 'All predictions have been deleted.');
}

/** Dashboard statistics, computed from the real MongoDB records. */
export async function stats(req, res) {
  const days = Math.min(90, Math.max(7, Number.parseInt(req.query.days, 10) || 14));
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (days - 1));

  const [byDiseaseResult, activity, recent] = await Promise.all([
    Prediction.aggregate([
      { $match: {} },
      { $group: { _id: { disease: '$disease', prediction: '$prediction' }, count: { $sum: 1 } } },
    ]),
    Prediction.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, disease: '$disease' },
          count: { $sum: 1 },
        },
      },
    ]),
    Prediction.find().sort({ createdAt: -1 }).limit(5),
  ]);

  const totals = { total: 0, diabetes: 0, cancer: 0 };
  const outcomes = {};
  for (const row of byDiseaseResult) {
    totals.total += row.count;
    totals[row._id.disease] += row.count;
    outcomes[row._id.prediction] = (outcomes[row._id.prediction] || 0) + row.count;
  }

  const series = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    series.push({ date: d.toISOString().slice(0, 10), diabetes: 0, cancer: 0 });
  }
  const index = Object.fromEntries(series.map((s, i) => [s.date, i]));
  for (const row of activity) {
    const i = index[row._id.day];
    if (i !== undefined) series[i][row._id.disease] = row.count;
  }

  return ok(res, {
    totals,
    outcomes,
    activity: series,
    recent: recent.map((p) => p.toPublic({ includeInputs: false })),
  });
}
