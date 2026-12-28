# MedIntel — Test report

This report lists only tests that were actually executed. Every result below comes from the final code.

**Version:** login and signup have been removed. Predictions are stored in one shared history.

## Test environment

| Component | Version |
|---|---|
| OS | Linux (x86-64) |
| Node.js | 22.23 |
| Python | 3.13.18 (scikit-learn 1.9.1, Flask 3.1) |
| MongoDB | 8.3.7 (a real server, not a mock) |
| Browser | Google Chrome (headless), driven by Playwright 1.63 |
| Date | 18 November 2026 |

## Clean-install check

The project was zipped exactly as delivered: no `node_modules`, no virtual environment, no `.env` files. It was then unzipped into an empty folder, and the documented steps were followed:

```bash
npm install
npm run setup      # created .env files, installed dependencies, created .venv, trained both models
npm test           # Flask + Express suites
npm run dev        # all three services
python e2e/e2e_test.py
```

Setup finished without errors and retraining reproduced the same metrics: diabetes LR accuracy 0.7338, ROC-AUC 0.8126; cancer SVM accuracy 0.9737, ROC-AUC 0.9947. This confirms the training is reproducible. The results below come from that fresh copy.

## 1. Flask ML service (pytest): 23 passed

`cd ml-service && python -m pytest -v`

```
test_health_is_public_and_ok PASSED
test_model_info_lists_features_in_training_order PASSED
test_metrics_report_contains_real_test_metrics PASSED
test_metrics_unknown_disease PASSED
test_prediction_requires_internal_key PASSED
test_diabetes_prediction_valid PASSED
test_diabetes_optional_fields_can_be_omitted PASSED
test_diabetes_examples_match_real_model PASSED
test_diabetes_prediction_changes_with_input PASSED
test_diabetes_invalid_inputs[Glucose-None-required] PASSED
test_diabetes_invalid_inputs[Glucose-abc-must be a number] PASSED
test_diabetes_invalid_inputs[Glucose-0-at least] PASSED
test_diabetes_invalid_inputs[BMI-500-at most] PASSED
test_diabetes_invalid_inputs[Age-30.5-whole number] PASSED
test_diabetes_invalid_inputs[Pregnancies-True-must be a number] PASSED
test_diabetes_missing_field PASSED
test_unknown_field_rejected PASSED
test_non_json_and_bad_json PASSED
test_cancer_examples_classified PASSED
test_cancer_requires_all_30_features PASSED
test_cancer_negative_value_rejected PASSED
test_unknown_route_and_method PASSED
test_model_loading_failure_is_reported PASSED
============================== 23 passed in 1.44s ==============================
```

These tests cover:
- the public health check;
- the internal-key requirement;
- feature order;
- metrics read from the reports;
- valid diabetes and cancer predictions, including correct classification of the held-out samples;
- optional fields;
- monotonic behaviour (higher glucose, BMI and age give a higher positive probability);
- missing, non-numeric, boolean, out-of-range, non-integer and unknown fields;
- non-JSON and invalid JSON bodies;
- 404 and 405 responses with no traceback;
- missing and corrupted model files (degraded health, 503, no internal paths leaked).

## 2. Express API integration (Node test runner + Supertest): 21 passed

`cd server && npm test`. These tests use a real MongoDB database (`medintel_test`) and start the real Flask service as a child process.

```
✔ reports database and ML service status
  ✔ authentication routes no longer exist
✔ health
  ✔ diabetes prediction works without logging in and is saved
  ✔ cancer prediction with all 30 features (malignant test-set sample)
  ✔ cancer prediction (benign test-set sample)
  ✔ missing inputs are rejected before reaching the model
  ✔ wrong types and unknown fields are rejected
  ✔ out-of-range values are rejected by the ML service and nothing is saved
  ✔ malformed JSON body returns 400
✔ predictions (Express -> Flask -> model -> MongoDB)
  ✔ lists all saved predictions without exposing inputs
  ✔ filters, search and pagination
  ✔ a single prediction includes its inputs
  ✔ invalid and unknown ids return 404
  ✔ dashboard stats come from the stored records
  ✔ delete one prediction
✔ history
  ✔ metrics come from the saved evaluation reports
  ✔ model info exposes feature order and input ranges
✔ model information
  ✔ MongoDB unavailable -> 503 for database routes
  ✔ Flask unavailable -> 503 and nothing is saved
  ✔ unknown routes return JSON 404
  ✔ delete all predictions
✔ failure handling
ℹ tests 21
ℹ pass 21
ℹ fail 0
```

## 3. End-to-end browser test (Playwright + Chrome): 12 / 12 steps passed

`python e2e/e2e_test.py` (with `npm run dev` running). **The test deletes all stored predictions first** so its counts are predictable.

```
PASS  Landing page renders with live metrics and all four team members
  PASS  Dashboard opens directly, with no login, and starts empty
  PASS  Old login and register URLs no longer exist (404 page)
  PASS  Diabetes form rejects missing and out-of-range values client-side
  PASS  Diabetes prediction: React -> Express -> Flask -> model -> MongoDB -> result page
  PASS  Breast cancer prediction with all 30 features in accordions
  PASS  Cancer form: a missing field opens its section and blocks submit
  PASS  Dashboard statistics reflect the saved predictions
  PASS  History: search, filter, view details, delete one, delete all
  PASS  Model performance page shows metrics from the evaluation reports
  PASS  About page and 404 page
  PASS  Responsive layout on a phone viewport
12/12 end-to-end steps passed
```

The browser console showed no errors during the run. The screenshots in `docs/screenshots/` were captured by this test.

## 4. Manual failure tests on the running system

These were run against the live stack (`npm run dev`) with `curl` and a browser, on the version that still had login. Removing login did not change the code that handles these failures (`requireDb`, `mlService.js`, the Flask `ModelRegistry`), and the integration tests above re-check MongoDB-down and Flask-down on the current version.

| Scenario | How it was produced | Observed result |
|---|---|---|
| MongoDB stopped | Killed the `mongod` process | Prediction, login and history returned `503 DATABASE_UNAVAILABLE`; `/api/health` returned 503 |
| MongoDB restarted | Started `mongod` again | The API reconnected automatically within about 10 s (`[db] MongoDB reconnected`), and requests worked again with no restart |
| Flask stopped | Killed the Flask process | Prediction returned `503 ML_SERVICE_UNAVAILABLE`; **0 records saved**; the browser form showed "The prediction service is currently unavailable." |
| Corrupted model | Overwrote `cancer_model.joblib` with garbage and restarted Flask | `/health` showed `degraded` (`cancer.loaded: false`); cancer predictions returned `503 MODEL_UNAVAILABLE`; **diabetes predictions kept working (201)** |
| Direct browser access to Flask | `POST :8000/predict/diabetes` without the key | `401 UNAUTHORIZED` |

## Requirement coverage

| Requirement | Verified by |
|---|---|
| Login removed | Express test (auth routes return 404); E2E steps 2 and 3 (dashboard opens directly; `/login`, `/register`, `/profile` show the 404 page) |
| Diabetes module | pytest; Express test; E2E step 5 |
| Breast cancer module | pytest; Express tests (benign and malignant); E2E step 6 |
| Invalid inputs | pytest (6 parameterised cases + unknown field); Express tests; E2E steps 4 and 7 |
| Missing inputs | pytest; Express test; E2E step 7 |
| Flask unavailable | Express test; manual test (API + UI) |
| MongoDB unavailable | Express test (disconnect); manual test (process killed and restarted) |
| Direct access to the ML service | pytest (no internal key returns 401) |
| History (search, filters, pagination, delete) | Express tests; E2E step 9 |
| Dashboard from real records | Express test (stats); E2E step 8 |
| Model loading failures | pytest (missing + corrupted); manual test |
| Responsive frontend | E2E step 12 (390 × 844 phone viewport, drawer navigation, no horizontal overflow) |

## Not tested

- Real Windows and macOS machines. The setup script handles both (`python`/`py` detection, `.venv\Scripts\python.exe`, `npm.cmd`), but it was only run on Linux.
- MongoDB Atlas. Only a local MongoDB server was used; Atlas only requires a different `MONGO_URI`.
- Browsers other than Chrome (Firefox, Safari).
- Load or performance testing.
