import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import request from 'supertest';
import { cancerInput, diabetesInput, loadApp, startFlask, stopFlask } from './helpers.js';

let app;
let db;
let mongoose;
let diabetesId;

const count = () => mongoose.connection.db.collection('predictions').countDocuments();

before(async () => {
  await startFlask();
  ({ app, db, mongoose } = await loadApp());
  await db.connectDb(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  await (await import('../models/Prediction.js')).Prediction.syncIndexes();
});

after(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await db.disconnectDb();
  await stopFlask();
});

describe('health', () => {
  test('reports database and ML service status', async () => {
    const r = await request(app).get('/api/health');
    assert.equal(r.status, 200);
    assert.equal(r.body.data.database, 'connected');
    assert.equal(r.body.data.mlService, 'ok');
  });

  test('authentication routes no longer exist', async () => {
    assert.equal((await request(app).post('/api/auth/login').send({})).status, 404);
    assert.equal((await request(app).post('/api/auth/register').send({})).status, 404);
  });
});

describe('predictions (Express -> Flask -> model -> MongoDB)', () => {
  test('diabetes prediction works without logging in and is saved', async () => {
    const r = await request(app).post('/api/predictions/diabetes').send(diabetesInput);
    assert.equal(r.status, 201, JSON.stringify(r.body));
    const p = r.body.data.prediction;
    assert.ok(['Positive', 'Negative'].includes(p.prediction));
    assert.ok(p.probability >= 0.5 && p.probability <= 1);
    assert.equal(p.model.algorithm, 'Logistic Regression');
    assert.equal(p.inputs.Glucose, 138);
    assert.equal(p.inputs.Insulin, null);
    diabetesId = p.id;
    const saved = await mongoose.connection.db.collection('predictions').findOne({ _id: new mongoose.Types.ObjectId(p.id) });
    assert.equal(saved.prediction, p.prediction);
    assert.equal(saved.user, undefined);
  });

  test('cancer prediction with all 30 features (malignant test-set sample)', async () => {
    const r = await request(app).post('/api/predictions/cancer').send({ features: await cancerInput(1) });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.equal(r.body.data.prediction.prediction, 'Malignant');
    assert.equal(Object.keys(r.body.data.prediction.inputs).length, 30);
  });

  test('cancer prediction (benign test-set sample)', async () => {
    const r = await request(app).post('/api/predictions/cancer').send(await cancerInput(0));
    assert.equal(r.status, 201);
    assert.equal(r.body.data.prediction.prediction, 'Benign');
  });

  test('missing inputs are rejected before reaching the model', async () => {
    const { Glucose, ...rest } = diabetesInput;
    const r = await request(app).post('/api/predictions/diabetes').send(rest);
    assert.equal(r.status, 422);
    assert.ok(r.body.error.details.Glucose);
  });

  test('wrong types and unknown fields are rejected', async () => {
    const r = await request(app).post('/api/predictions/diabetes').send({ ...diabetesInput, Glucose: 'high', Cholesterol: 5 });
    assert.equal(r.status, 422);
    assert.ok(r.body.error.details.Glucose && r.body.error.details.Cholesterol);
  });

  test('out-of-range values are rejected by the ML service and nothing is saved', async () => {
    const before = await count();
    const r = await request(app).post('/api/predictions/diabetes').send({ ...diabetesInput, BMI: 500, Glucose: 0 });
    assert.equal(r.status, 422);
    assert.match(r.body.error.details.BMI, /at most/);
    assert.match(r.body.error.details.Glucose, /at least/);
    assert.equal(await count(), before);
  });

  test('malformed JSON body returns 400', async () => {
    const r = await request(app).post('/api/predictions/diabetes').set('Content-Type', 'application/json').send('{"Glucose":');
    assert.equal(r.status, 400);
  });
});

describe('history', () => {
  test('lists all saved predictions without exposing inputs', async () => {
    const r = await request(app).get('/api/predictions/history');
    assert.equal(r.status, 200);
    assert.equal(r.body.data.pagination.total, 3);
    assert.equal(r.body.data.items[0].inputs, undefined);
  });

  test('filters, search and pagination', async () => {
    const byDisease = await request(app).get('/api/predictions/history?disease=cancer');
    assert.equal(byDisease.body.data.pagination.total, 2);
    const byResult = await request(app).get('/api/predictions/history?result=Malignant');
    assert.equal(byResult.body.data.pagination.total, 1);
    const bySearch = await request(app).get('/api/predictions/history?search=breast');
    assert.equal(bySearch.body.data.pagination.total, 2);
    const page = await request(app).get('/api/predictions/history?limit=2&page=2');
    assert.equal(page.body.data.items.length, 1);
    assert.equal(page.body.data.pagination.totalPages, 2);
    const today = new Date().toISOString().slice(0, 10);
    const byDate = await request(app).get(`/api/predictions/history?from=${today}&to=${today}`);
    assert.equal(byDate.body.data.pagination.total, 3);
    const future = await request(app).get('/api/predictions/history?from=2099-01-01');
    assert.equal(future.body.data.pagination.total, 0);
    const bad = await request(app).get('/api/predictions/history?disease=flu');
    assert.equal(bad.status, 422);
  });

  test('a single prediction includes its inputs', async () => {
    const r = await request(app).get(`/api/predictions/${diabetesId}`);
    assert.equal(r.status, 200);
    assert.equal(r.body.data.prediction.inputs.Glucose, 138);
  });

  test('invalid and unknown ids return 404', async () => {
    assert.equal((await request(app).get('/api/predictions/not-an-id')).status, 404);
    assert.equal((await request(app).get('/api/predictions/000000000000000000000000')).status, 404);
  });

  test('dashboard stats come from the stored records', async () => {
    const r = await request(app).get('/api/predictions/stats');
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.data.totals, { total: 3, diabetes: 1, cancer: 2 });
    const today = r.body.data.activity.at(-1);
    assert.equal(today.diabetes + today.cancer, 3);
    assert.equal(r.body.data.recent.length, 3);
  });

  test('delete one prediction', async () => {
    const r = await request(app).delete(`/api/predictions/${diabetesId}`);
    assert.equal(r.status, 200);
    assert.equal((await request(app).get(`/api/predictions/${diabetesId}`)).status, 404);
    assert.equal(await count(), 2);
  });
});

describe('model information', () => {
  test('metrics come from the saved evaluation reports', async () => {
    const r = await request(app).get('/api/models/metrics/cancer');
    assert.equal(r.status, 200);
    assert.equal(r.body.data.report.models.length, 3);
    assert.equal((await request(app).get('/api/models/metrics/flu')).status, 404);
  });

  test('model info exposes feature order and input ranges', async () => {
    const r = await request(app).get('/api/models/info');
    assert.equal(r.body.data.models.cancer.features.length, 30);
    assert.equal(r.body.data.models.diabetes.input_spec.Glucose.unit, 'mg/dL');
  });
});

describe('failure handling', () => {
  test('MongoDB unavailable -> 503 for database routes', async () => {
    await db.disconnectDb();
    const pred = await request(app).post('/api/predictions/diabetes').send(diabetesInput);
    assert.equal(pred.status, 503);
    assert.equal(pred.body.error.code, 'DATABASE_UNAVAILABLE');
    assert.equal((await request(app).get('/api/predictions/history')).status, 503);
    const health = await request(app).get('/api/health');
    assert.equal(health.status, 503);
    assert.equal(health.body.data.database, 'disconnected');
    await db.connectDb(process.env.MONGO_URI);
  });

  test('Flask unavailable -> 503 and nothing is saved', async () => {
    await stopFlask();
    const before = await count();
    const r = await request(app).post('/api/predictions/diabetes').send(diabetesInput);
    assert.equal(r.status, 503);
    assert.equal(r.body.error.code, 'ML_SERVICE_UNAVAILABLE');
    assert.equal(JSON.stringify(r.body).includes('ECONNREFUSED'), false);
    assert.equal(await count(), before);
    assert.equal((await request(app).get('/api/health')).body.data.mlService, 'unreachable');
    await startFlask();
    assert.equal((await request(app).post('/api/predictions/diabetes').send(diabetesInput)).status, 201);
  });

  test('unknown routes return JSON 404', async () => {
    const r = await request(app).get('/api/nothing-here');
    assert.equal(r.status, 404);
    assert.equal(r.body.success, false);
  });

  test('delete all predictions', async () => {
    const r = await request(app).delete('/api/predictions');
    assert.equal(r.status, 200);
    assert.ok(r.body.data.deletedCount >= 1);
    assert.equal(await count(), 0);
  });
});
