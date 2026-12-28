# MedIntel — API reference

All example responses below were captured from the running application. Tokens and IDs are shortened.

- **Express API base URL:** `http://localhost:5050/api`. In development the React client calls `/api`, and Vite forwards it.
- **Flask ML service base URL:** `http://127.0.0.1:8000`. It is internal and requires the `X-Internal-Key` header on every route except `/health`.

## Conventions

**Success**

```json
{ "success": true, "message": "optional", "data": { } }
```

**Error**: the same shape everywhere, with no stack traces or file paths.

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some input values are missing or invalid.",
    "details": { "Glucose": "Glucose must be at least 40." }
  }
}
```

| Status | Code(s) | When |
|---|---|---|
| 400 | `BAD_REQUEST` | Malformed JSON or a non-object body |
| 404 | `NOT_FOUND` | Unknown route, or a prediction that does not exist |
| 422 | `VALIDATION_ERROR` | Field-level validation failed (`details` lists each field) |
| 429 | `RATE_LIMITED` | Too many requests |
| 502 | `ML_SERVICE_ERROR`, `ML_SERVICE_AUTH` | Flask answered unexpectedly or rejected the internal key |
| 503 | `DATABASE_UNAVAILABLE`, `ML_SERVICE_UNAVAILABLE`, `MODEL_UNAVAILABLE` | MongoDB or Flask is down, or a model failed to load |

**Authentication:** none. MedIntel has no user accounts, so every endpoint is open to the React client. The Flask service is still protected by the internal key.

**Rate limits** (configurable in `.env`):
- 300 requests per 15 minutes per IP on `/api`.
- 60 predictions per minute per IP.

---

## Predictions (no login required)

### POST `/predictions/diabetes`

Request: either `{ "features": { … } }` or a flat object with the eight fields.

| Field | Unit | Accepted range | Required |
|---|---|---|---|
| `Pregnancies` | count (integer) | 0 – 20 | yes |
| `Glucose` | mg/dL | 40 – 400 | yes |
| `BloodPressure` | mm Hg (diastolic) | 30 – 200 | yes |
| `SkinThickness` | mm | 5 – 100 | no (`null` → imputed with the training median) |
| `Insulin` | µU/mL | 10 – 900 | no (`null` → imputed) |
| `BMI` | kg/m² | 10 – 80 | yes |
| `DiabetesPedigreeFunction` | score | 0.05 – 3.0 | yes |
| `Age` | years (integer) | 18 – 120 | yes |

Validation happens in two places:
- **Express** checks that only known field names are sent, that required fields are present, and that every value is a number.
- **Flask** checks ranges and whole-number rules, using the model metadata as the single source of truth.

Response `201`:

```json
{
  "success": true,
  "data": {
    "prediction": {
      "id": "6afdbf3a5b813ea81f1f3363",
      "disease": "diabetes",
      "diseaseLabel": "Diabetes",
      "prediction": "Positive",
      "predictionCode": 1,
      "probability": 0.826,
      "positiveProbability": 0.826,
      "model": { "algorithm": "Logistic Regression", "version": "1.0.0" },
      "createdAt": "2026-11-18T15:03:22.410Z",
      "inputs": { "Pregnancies": 6, "Glucose": 148, "BloodPressure": 72, "SkinThickness": 35, "Insulin": null, "BMI": 33.6, "DiabetesPedigreeFunction": 0.627, "Age": 50 }
    },
    "probabilities": { "Negative": 0.174, "Positive": 0.826 },
    "message": "The model classified this input as positive."
  }
}
```

The probability fields mean:
- `probability`: the probability of the **predicted** class.
- `positiveProbability`: the probability of the positive class (Positive or Malignant).

### POST `/predictions/cancer`

Request: `{ "features": { … } }` with all 30 features. All are required and non-negative.

- `radius_mean`, `texture_mean`, `perimeter_mean`, `area_mean`, `smoothness_mean`, `compactness_mean`, `concavity_mean`, `concave points_mean`, `symmetry_mean`, `fractal_dimension_mean`
- the same ten with `_se`
- the same ten with `_worst`

Note the space in `concave points_*`. That is the standard dataset column name.

Response `201` (real example, malignant test-set sample; only 3 of the 30 inputs are shown):

```json
{
  "success": true,
  "data": {
    "prediction": {
      "id": "6afdbfd25b813ea81f1f3368",
      "disease": "cancer",
      "diseaseLabel": "Breast Cancer",
      "prediction": "Malignant",
      "predictionCode": 1,
      "probability": 0.9988,
      "positiveProbability": 0.9988,
      "model": { "algorithm": "Support Vector Machine", "version": "1.0.0" },
      "createdAt": "2026-11-18T15:10:10.858Z",
      "inputs": { "radius_mean": 20.94, "texture_mean": 23.56, "perimeter_mean": 138.9 }
    },
    "probabilities": { "Benign": 0.0012, "Malignant": 0.9988 },
    "message": "The model classified this input as malignant."
  }
}
```

### GET `/predictions/history`

Query parameters (all optional):

| Param | Values |
|---|---|
| `page` | integer ≥ 1 (default 1) |
| `limit` | 1–50 (default 10) |
| `disease` | `diabetes` or `cancer` |
| `result` | `Positive`, `Negative`, `Benign`, `Malignant` |
| `from`, `to` | `YYYY-MM-DD` (the `to` date is inclusive) |
| `search` | text matched against result, disease name, algorithm or record ID |

The list items deliberately **omit `inputs`**, so the list exposes as little medical data as possible.

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "6afdbfd25b813ea81f1f3368",
        "disease": "cancer",
        "diseaseLabel": "Breast Cancer",
        "prediction": "Malignant",
        "predictionCode": 1,
        "probability": 0.9988,
        "positiveProbability": 0.9988,
        "model": { "algorithm": "Support Vector Machine", "version": "1.0.0" },
        "createdAt": "2026-11-18T15:10:10.858Z"
      }
    ],
    "pagination": { "page": 1, "limit": 2, "total": 1, "totalPages": 1 }
  }
}
```

### GET `/predictions/stats?days=14`

Dashboard aggregates, computed with MongoDB aggregation over the stored predictions.

```json
{
  "success": true,
  "data": {
    "totals": { "total": 1, "diabetes": 0, "cancer": 1 },
    "outcomes": { "Malignant": 1 },
    "activity": [ { "date": "2026-11-12", "diabetes": 0, "cancer": 0 }, { "date": "2026-11-18", "diabetes": 0, "cancer": 1 } ],
    "recent": [ ]
  }
}
```

### GET `/predictions/:id`

Returns one record including `inputs`. Returns `404` if the record does not exist.

### DELETE `/predictions/:id`

Deletes one record.

### DELETE `/predictions`

Deletes **all** stored predictions. Returns `{ "deletedCount": n }`.

---

## System

### GET `/health`

Returns `200` when MongoDB and Flask are both healthy, otherwise `503`.

```json
{
  "success": true,
  "data": {
    "server": "ok",
    "database": "connected",
    "mlService": "ok",
    "models": {
      "diabetes": { "loaded": true, "algorithm": "Logistic Regression", "version": "1.0.0" },
      "cancer": { "loaded": true, "algorithm": "Support Vector Machine", "version": "1.0.0" }
    },
    "timestamp": "2026-11-18T15:00:10.983Z"
  }
}
```

### GET `/models/info`

Passes through Flask `/model-info`. For each model it returns:
- the feature order;
- labels, units, accepted ranges, the typical range in the dataset, and descriptions;
- two real held-out test-set samples, used by the forms' sample buttons.

### GET `/models/metrics/:disease`

Passes through Flask `/metrics/<disease>`. Returns the full evaluation report:
- dataset information and EDA summary;
- preprocessing steps;
- cross-validation and test metrics for every algorithm;
- confusion matrices and ROC curve points;
- the selected model and the reason it was selected;
- feature importance.

---

## Flask ML service (internal)

| Method | Route | Notes |
|---|---|---|
| GET | `/health` | Public. `503` with `"status": "degraded"` if any model failed to load |
| GET | `/model-info` | Requires the internal key |
| GET | `/metrics/<disease>` | Requires the internal key |
| POST | `/predict/diabetes` | Requires the internal key |
| POST | `/predict/cancer` | Requires the internal key |

**Real validation error:**

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some input values are missing or invalid.",
    "details": { "Glucose": "Glucose must be at least 40.", "BMI": "BMI must be at most 80.", "Age": "Age is required." }
  }
}
```

**Without a valid key:** `401`

```json
{ "success": false, "error": { "code": "UNAUTHORIZED", "message": "This service only accepts requests from the MedIntel backend." } }
```
