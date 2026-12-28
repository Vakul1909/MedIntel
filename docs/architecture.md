# MedIntel — System architecture

## Overview

MedIntel is made of three independently running services and one database:

| Service | Technology | Port | Responsibility |
|---|---|---|---|
| Client | React 19 + Vite | 5173 | User interface, client-side validation, charts, animations |
| API | Node.js + Express 5 | 5050 | Validation, rate limiting, persistence, aggregation |
| ML service | Python + Flask | 8000 | Loading trained pipelines, range validation, inference, serving evaluation reports |
| Database | MongoDB | 27017 | `predictions` collection |

```mermaid
flowchart LR
  R[React client] -- "REST (JSON)" --> E[Express API]
  E -- "Mongoose" --> D[(MongoDB)]
  E -- "Axios + X-Internal-Key" --> F[Flask ML service]
  F --> J[(joblib pipelines)]
  F --> V[(evaluation reports)]
```

**Key rule: React never calls Flask.** The Vite dev server only forwards `/api` to Express. Flask rejects any request without the shared `X-Internal-Key`, and only Express holds that key.

## Prediction sequence

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant R as React
  participant E as Express
  participant F as Flask
  participant M as scikit-learn pipeline
  participant D as MongoDB

  U->>R: Fill form, click "Run prediction"
  R->>R: React Hook Form validation (required, numeric, range)
  R->>E: POST /api/predictions/diabetes
  E->>E: requireDb → rate limit
  E->>E: validatePredictionInput (whitelist names, numeric types)
  E->>F: POST /predict/diabetes + X-Internal-Key
  F->>F: validate_payload (required, integer, min/max from metadata)
  F->>M: DataFrame in training feature order → predict / predict_proba
  M-->>F: class + probabilities
  F-->>E: { prediction, probability, probabilities, model, inputs }
  E->>D: Prediction.create({ disease, inputs, result, probability, modelInfo })
  D-->>E: saved document
  E-->>R: 201 { prediction }
  R->>U: Navigate to /results/:id (gauge, inputs, disclaimer)
```

If any step fails, nothing is saved:

| Failure | Detected by | Response to the user |
|---|---|---|
| Invalid input | React, then Express, then Flask | Field-level messages (`422`) |
| Flask down or timed out | Axios in `mlService.js` | `503 ML_SERVICE_UNAVAILABLE` |
| Model failed to load | `ModelRegistry` in Flask | `503 MODEL_UNAVAILABLE` |
| MongoDB down | `requireDb` middleware | `503 DATABASE_UNAVAILABLE` (Mongoose reconnects automatically) |

## Design decisions

1. **The whole pipeline is persisted, not just the model.** The imputer, scaler and classifier are saved as one sklearn `Pipeline` inside the joblib bundle. Preprocessing at prediction time is therefore identical to training, and it was fitted on training data only.
2. **The feature order travels with the model.** The bundle stores `features`. Flask builds a DataFrame with exactly those columns, so the order the client sends the keys in never matters.
3. **Metadata is the single source of truth for validation.** The training scripts write `*_metadata.json`, which holds the input ranges, units, labels and demo samples. Flask enforces them, and React renders its forms from them through `/api/models/info`.
4. **Express does structural validation and Flask does medical validation.** Each layer validates what it owns. Express never forwards unknown fields or wrong types.
5. **No accounts, one shared history.** Login was removed on purpose to keep the demo simple. History lists never include the medical inputs; only the detail view does.
6. **Fail fast on a database outage.** Mongoose command buffering is disabled, so requests return 503 straight away instead of hanging. The server keeps retrying the initial connection in the background.
7. **Models are loaded once.** The Flask `ModelRegistry` loads both models at start-up and records any failure. A broken cancer model does not stop diabetes predictions.
8. **Secrets come from the environment.** The server refuses to start without the internal key shared with Flask.

## Frontend structure

- **Layouts**
  - `PublicLayout`: sticky navbar and footer (landing, about, privacy).
  - `AppLayout`: navy sidebar on desktop, drawer on mobile (dashboard, predictions, history, model performance).
  - Both use `AnimatePresence` for route transitions.
- **State**
  - `ToastContext` shows animated notifications. There is no login state.
- **Data**
  - `services/api.js` holds the Axios instance and the endpoint helpers.
  - `hooks/useApi.js` provides a generic `useAsync`, plus cached `useReports` and `useModelInfo`.
- **Prediction UI**
  - `PredictionForm` is generic: it renders the diabetes grid or the three cancer accordions from the model metadata.
  - Collapsed accordion sections stay mounted, so all 30 values are always validated and sent.
- **Accessibility**
  - Visible focus rings, labelled inputs with `aria-invalid` and error descriptions, dialog roles, keyboard-closable modals.
  - `MotionConfig reducedMotion="user"` plus CSS fallbacks for `prefers-reduced-motion`.
  - Outcome colours are always paired with an icon and text.
  - Chart colours were checked for colour-vision deficiency, and every chart has a legend and a table or labels.

## Database

See the field table in the README (section 14).

| Collection | Indexes |
|---|---|
| `predictions` | `{createdAt}`, `{disease, createdAt}` |

These indexes support the history page (newest first, optionally filtered by disease) and the dashboard aggregations.
