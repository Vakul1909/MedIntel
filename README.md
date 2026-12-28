# MedIntel — AI-Powered Disease Prediction System

> **Intelligence for a Healthier Tomorrow.**
> *Smarter Health Insights, Powered by AI.*

**Project category:** College Minor Project
**Developed by Team MedIntel:**

| # | Team member |
|---|---|
| 1 | Vakul Mittal |
| 2 | KartiK Garg  |
| 3 | Vaibhav Ahluwalia |
| 4 | Amay Kumar Tiwary |

![MedIntel landing page](docs/screenshots/01-landing.png)

> **Medical disclaimer.** MedIntel is an educational machine-learning project and is not a medical diagnostic tool. Its predictions are not a substitute for professional medical evaluation. Please consult a qualified healthcare professional for medical advice.

---

## Contents

1. [Introduction](#1-introduction)
2. [Abstract](#2-abstract)
3. [Problem statement](#3-problem-statement)
4. [Objectives](#4-objectives)
5. [Scope](#5-scope)
6. [Existing system](#6-existing-system)
7. [Proposed system](#7-proposed-system)
8. [System architecture](#8-system-architecture)
9. [Technology stack](#9-technology-stack)
10. [Dataset sources](#10-dataset-sources)
11. [Algorithms used](#11-algorithms-used)
12. [Data preprocessing](#12-data-preprocessing)
13. [Model evaluation](#13-model-evaluation)
14. [Database design](#14-database-design)
15. [API documentation](#15-api-documentation)
16. [Installation](#16-installation)
17. [Environment configuration](#17-environment-configuration)
18. [Running the project](#18-running-the-project)
19. [Testing](#19-testing)
20. [Screenshots](#20-screenshots)
21. [Project structure](#21-project-structure)
22. [Limitations](#22-limitations)
23. [Future scope](#23-future-scope)
24. [Conclusion](#24-conclusion)
25. [Medical disclaimer](#25-medical-disclaimer)

---

## 1. Introduction

MedIntel is a full-stack web application that uses trained machine-learning models to give **preliminary, educational** predictions for two conditions:

1. **Diabetes prediction**: Positive / Negative classification from 8 clinical measurements.
2. **Breast cancer prediction**: Benign / Malignant classification from 30 cell-nucleus features.

Users open the dashboard (no login is needed), run predictions through validated forms, and see the model's classification and probability. Every result is saved to a searchable prediction history. A Model Performance page shows the real evaluation metrics produced during training.

## 2. Abstract

We trained and compared classical machine-learning classifiers on two public medical datasets: the Pima Indians Diabetes Dataset (768 samples) and the Wisconsin Diagnostic Breast Cancer dataset (569 samples). Physiologically impossible zero readings in the diabetes data were treated as missing and imputed with the training-set median. All preprocessing was placed inside scikit-learn pipelines to prevent data leakage. Models were chosen by stratified 5-fold cross-validation on the training data, and each was then evaluated once on a held-out 20% test set.

The deployed diabetes model (Logistic Regression) reaches **73.4% accuracy and 0.813 ROC-AUC** on the test set. The deployed breast cancer model (SVM) reaches **97.4% accuracy and 0.995 ROC-AUC**. The models are served by a Flask microservice and consumed through an Express.js API, which validates requests and stores results in MongoDB. A React interface presents everything with clear medical disclaimers.

## 3. Problem statement

Early screening for diabetes and breast cancer relies on numeric measurements that are well suited to statistical learning. However, most academic ML projects end at a notebook:

- the model is evaluated on its training data;
- preprocessing leaks information from the test set;
- the model is never served through a secure API or used through a real interface.

The problem MedIntel addresses is how to turn trained models into a dependable, secure and understandable prediction service, while being honest about what the models can and cannot say.

## 4. Objectives

- Obtain legitimate public datasets and perform exploratory data analysis.
- Clean and preprocess the data correctly (missing values, scaling) without data leakage.
- Train and compare Logistic Regression and Random Forest (diabetes), plus SVM (cancer).
- Select the final models with a justified, reproducible procedure and report honest test metrics.
- Serve the models through an independent Flask REST API.
- Build a MERN application that stores every prediction in MongoDB, with a searchable history and a live dashboard.
- Visualise real dashboard statistics and model metrics.
- Document the system for evaluation and viva.

## 5. Scope

**In scope:**
- Two binary classifiers.
- Local deployment of three services (React, Express, Flask) plus MongoDB.
- Prediction history with search, filters and pagination; dashboard statistics.

**Removed by design:** user accounts and login. MedIntel runs as a single shared workspace, so everyone using an installation sees the same history.
- Model analytics.

**Out of scope:**
- Clinical diagnosis.
- Integration with hospital systems.
- Image-based analysis (the cancer model takes numeric features that have already been extracted from images).
- Production cloud hosting.

## 6. Existing system

The three reference projects we studied, and typical student projects in general, show common weaknesses:

| Observation in existing projects | How MedIntel addresses it |
|---|---|
| A Python script is spawned for every request (`child_process`), reloading the model each time | A persistent Flask service loads each model once at start-up |
| The scaler and model are saved as separate pickles, and inputs are passed as positional `p1…p13` arguments | One joblib bundle holds the whole pipeline plus the exact feature order; inputs are named JSON fields |
| The best model is picked by test-set accuracy (biased selection), with an unstratified split | Selection by stratified 5-fold CV on training data only; the test set is used once |
| CORS is open to `*` and the ML API is publicly reachable | The ML API requires a shared internal key; only Express can call it |
| Little input validation, and secrets committed to the repository | Validation in three layers; secrets live only in `.env` files that are git-ignored |

## 7. Proposed system

1. The user fills a form in React. Units, ranges and required fields are validated client-side.
2. React sends `POST /api/predictions/:disease` to Express.
3. Express applies rate limiting and checks the field names and types. It then forwards the values to Flask with an internal API key.
4. Flask validates the medical ranges, builds a one-row DataFrame in the exact training feature order, and runs the saved pipeline (impute → scale → classify). It returns the class and probability.
5. Express saves the prediction to MongoDB and returns it.
6. React shows the result page with a probability gauge, the submitted inputs and the disclaimer.

## 8. System architecture

```mermaid
flowchart LR
  subgraph Browser
    R["React + Vite client<br/>:5173"]
  end
  subgraph Node["Express API :5050"]
    V["Validation + rate limiting"]
    P["Prediction controller"]
  end
  subgraph Python["Flask ML service :8000"]
    F["/predict/diabetes<br/>/predict/cancer"]
    M[("diabetes_model.joblib<br/>cancer_model.joblib")]
    E[("evaluation/*.json")]
  end
  DB[("MongoDB<br/>predictions")]

  R -- "JSON over HTTP" --> V
  V --> P
  P -- "Axios + X-Internal-Key" --> F
  F --> M
  F -. "metrics" .-> E
  P -- "Mongoose" --> DB
  F -- "class + probability" --> P
  P -- "saved prediction" --> R
```

A step-by-step sequence diagram and the design decisions are in [`docs/architecture.md`](docs/architecture.md).

## 9. Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, Framer Motion, React Router DOM, Axios, Lucide React, Recharts, React Hook Form, Plus Jakarta Sans |
| Main backend | Node.js (20+), Express 5, MongoDB, Mongoose, Axios, express-validator, express-rate-limit, Helmet, CORS, Morgan |
| ML backend | Python (3.10+), Flask, Flask-CORS, scikit-learn, NumPy, pandas, Joblib, Matplotlib, Seaborn, python-dotenv |
| Testing | pytest (Flask), Node test runner + Supertest (Express), Playwright (end-to-end browser tests) |

## 10. Dataset sources

| Dataset | Samples | Features | Target | Source |
|---|---|---|---|---|
| Pima Indians Diabetes | 768 | 8 | Outcome: 0 = Negative (500), 1 = Positive (268) | National Institute of Diabetes and Digestive and Kidney Diseases. Downloaded from the public mirror `github.com/jbrownlee/Datasets` |
| Wisconsin Diagnostic Breast Cancer (WDBC) | 569 | 30 | diagnosis: B = Benign (357), M = Malignant (212) | UCI Machine Learning Repository (Wolberg, Street & Mangasarian, 1995). Loaded from the identical copy bundled with scikit-learn |

`ml-service/training/prepare_data.py` creates headed CSV copies in `ml-service/data/`. The WDBC columns are renamed to the standard names (`radius_mean` … `concave points_worst`), and the diagnosis is converted back to `M`/`B`.

## 11. Algorithms used

| Module | Candidates | Deployed |
|---|---|---|
| Diabetes | Logistic Regression (balanced class weights), Random Forest (300 trees, depth 8, balanced) | **Logistic Regression** |
| Breast cancer | Logistic Regression, Random Forest (300 trees), Support Vector Machine (RBF kernel, Platt-calibrated probabilities) | **Support Vector Machine** |

**Selection rule** (implemented in `training/common.py`):
1. Pick the highest mean 5-fold stratified cross-validated ROC-AUC on the training set.
2. If several models are within 0.005 of the best, prefer the one with the higher CV recall, because missing a positive case is the costlier error in screening.

The test set is never used for selection. The reason for each choice is written automatically into the evaluation report and shown in the app.

## 12. Data preprocessing

**Diabetes**
- EDA found zero values that are physiologically impossible:
  - Glucose: 5
  - Blood pressure: 35
  - Skin thickness: 227
  - Insulin: 374
  - BMI: 11
- These zeros are converted to missing values. `Pregnancies = 0` is a valid value and is kept.
- Missing values are filled with the **training-set median** (`SimpleImputer` inside the pipeline).
- `StandardScaler` is applied for Logistic Regression.
- `class_weight="balanced"` compensates for the 65/35 class imbalance.
- In the app, Skin Thickness and Insulin are optional. If left blank, they are imputed exactly as during training.

**Breast cancer**
- There are no missing values.
- `StandardScaler` sits inside the Logistic Regression and SVM pipelines. Random Forest uses raw features.

**Both datasets**
- Stratified 80/20 split with `random_state=42`. All randomness is seeded, so retraining reproduces the same numbers.
- The full exploratory analysis, with tables and plots, is in `ml-service/notebooks/eda.ipynb`. Open it in Jupyter or VS Code; the outputs are already saved in the notebook.
- The complete fitted pipeline, feature order, labels, version and training date are saved in one `joblib` bundle per model.

## 13. Model evaluation

Every number below is copied from `ml-service/evaluation/*_report.json`, which the training scripts generate. Test metrics come from the held-out 20% split.

**Diabetes** (154 test samples):

| Algorithm | Accuracy | Precision | Recall | F1 | ROC-AUC | CV ROC-AUC (train) | Confusion matrix [[TN, FP], [FN, TP]] |
|---|---|---|---|---|---|---|---|
| **Logistic Regression (deployed)** | 73.4% | 60.3% | 70.4% | 0.650 | 0.813 | 0.844 ± 0.016 | [[75, 25], [16, 38]] |
| Random Forest | 72.1% | 58.0% | 74.1% | 0.650 | 0.826 | 0.834 ± 0.022 | [[71, 29], [14, 40]] |

**Breast cancer** (114 test samples, malignant = positive):

| Algorithm | Accuracy | Precision | Recall | F1 | ROC-AUC | CV ROC-AUC (train) | Confusion matrix [[TN, FP], [FN, TP]] |
|---|---|---|---|---|---|---|---|
| Logistic Regression | 96.5% | 97.5% | 92.9% | 0.951 | 0.996 | 0.996 ± 0.005 | [[71, 1], [3, 39]] |
| Random Forest | 97.4% | 100.0% | 92.9% | 0.963 | 0.994 | 0.988 ± 0.007 | [[72, 0], [3, 39]] |
| **Support Vector Machine (deployed)** | 97.4% | 97.6% | 95.2% | 0.964 | 0.995 | 0.995 ± 0.005 | [[71, 1], [2, 40]] |

**Note on the diabetes result.** Random Forest scored a slightly higher ROC-AUC on the test set (0.826 vs 0.813), but Logistic Regression was better in cross-validation (0.844 vs 0.834). We deliberately did **not** switch models after looking at the test set. Doing so would turn the test set into a validation set and make the reported numbers optimistic.

**Plots** (in `ml-service/evaluation/plots/`):
- class distributions
- correlation heatmaps
- confusion matrices for every algorithm
- ROC curves
- metric comparison charts
- Random Forest feature importance

| Diabetes ROC curves | Breast cancer ROC curves |
|---|---|
| ![](ml-service/evaluation/plots/diabetes_roc.png) | ![](ml-service/evaluation/plots/cancer_roc.png) |
| ![](ml-service/evaluation/plots/diabetes_confusion_logistic_regression.png) | ![](ml-service/evaluation/plots/cancer_confusion_support_vector_machine.png) |

## 14. Database design

One collection, `predictions`. There are no user accounts, so no `users` collection.

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `disease` | string | `diabetes` or `cancer` |
| `inputs` | object | exact feature values sent to the model (`null` = left blank, imputed) |
| `prediction` | string | `Positive`, `Negative`, `Benign` or `Malignant` |
| `predictionCode` | number | 1 = positive class |
| `probability` | number | probability of the predicted class |
| `positiveProbability` | number | probability of the positive class |
| `modelInfo` | object | algorithm and version |
| `createdAt`, `updatedAt` | date | added automatically (Mongoose timestamps) |

**Indexes**
- `{ createdAt: -1 }` for the history, newest first.
- `{ disease: 1, createdAt: -1 }` for the disease filter.

**Data rules**
- No personal details (names, emails, passwords) are collected.
- History lists do not include medical inputs; only the single-record view does.
- Any single prediction, or all of them, can be deleted from the history page.

## 15. API documentation

Full request and response examples are in [`docs/api.md`](docs/api.md).

**Express API** (base `http://localhost:5050/api`):

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/predictions/diabetes` | Run and save a diabetes prediction |
| POST | `/predictions/cancer` | Run and save a breast cancer prediction |
| GET | `/predictions/history` | `?page&limit&disease&result&from&to&search` |
| GET | `/predictions/stats` | Dashboard aggregates |
| GET | `/predictions/:id` | One prediction, including its inputs |
| DELETE | `/predictions/:id` | Delete one prediction |
| DELETE | `/predictions` | Delete all predictions |
| GET | `/health` | Server, database and ML-service status |
| GET | `/models/info` | Feature order, units, ranges, demo samples |
| GET | `/models/metrics/:disease` | Saved evaluation report |

No endpoint needs a login.

**Flask ML service** (base `http://127.0.0.1:8000`; every route except `/health` requires the `X-Internal-Key` header):

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Service and model status (503 if a model failed to load) |
| GET | `/model-info` | Algorithms, features, input specification |
| GET | `/metrics/<disease>` | Evaluation report JSON |
| POST | `/predict/diabetes` | 8 features → Positive / Negative + probability |
| POST | `/predict/cancer` | 30 features → Benign / Malignant + probability |

**Example Flask response** (a real response for the input Pregnancies 6, Glucose 148, BP 72, Skin 35, Insulin blank, BMI 33.6, DPF 0.627, Age 50):

```json
{
  "success": true,
  "disease": "Diabetes",
  "prediction": "Positive",
  "prediction_code": 1,
  "probability": 0.826,
  "positive_probability": 0.826,
  "probabilities": { "Negative": 0.174, "Positive": 0.826 },
  "model": { "algorithm": "Logistic Regression", "version": "1.0.0" },
  "inputs": { "Pregnancies": 6.0, "Glucose": 148.0, "BloodPressure": 72.0, "SkinThickness": 35.0,
              "Insulin": null, "BMI": 33.6, "DiabetesPedigreeFunction": 0.627, "Age": 50.0 },
  "message": "The model classified this input as positive."
}
```

**Error format** (all services):

```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": { "BMI": "BMI must be at most 80." } } }
```

**Status codes:**
- 400: malformed JSON
- 404: not found
- 422: validation
- 429: rate limited
- 502 / 503: ML service or database unavailable

## 16. Installation

**Prerequisites**

| Software | Version | Notes |
|---|---|---|
| Node.js | 20 or newer (tested on 22) | includes npm |
| Python | 3.10 or newer (tested on 3.13) | tick "Add Python to PATH" on Windows |
| MongoDB | Community Server 6+ (tested on 8.3), or a free MongoDB Atlas cluster | |

**One-command setup** (Windows, macOS and Linux). From the project folder:

```bash
npm install        # installs the root helper (concurrently)
npm run setup      # .env files, server + client deps, Python venv, dataset prep, model training
```

`npm run setup` does the following:
1. Creates `server/.env`, `ml-service/.env` and `client/.env` with freshly generated secrets. Existing files are never overwritten.
2. Runs `npm install` in `server/` and `client/`.
3. Creates `ml-service/.venv` and installs `requirements.txt`.
4. Runs `training/train_all.py`, which retrains both models (about 20 seconds). The `.joblib` files therefore always match your installed scikit-learn version.

<details>
<summary>Manual setup (if you prefer to run each step yourself)</summary>

```bash
# 1. ML service
cd ml-service
python -m venv .venv
# Windows: .venv\Scripts\activate     macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python training/train_all.py
cp .env.example .env            # then set ML_INTERNAL_API_KEY

# 2. Express API
cd ../server
npm install
cp .env.example .env            # set the SAME ML_INTERNAL_API_KEY as in ml-service/.env

# 3. React client
cd ../client
npm install
cp .env.example .env
```
</details>

## 17. Environment configuration

| File | Key | Meaning |
|---|---|---|
| `server/.env` | `PORT` | Express port (default **5050**; 5000 is avoided because macOS uses it for AirPlay) |
| | `MONGO_URI` | `mongodb://127.0.0.1:27017/medintel`, or your Atlas connection string |
| | `CLIENT_ORIGIN` | allowed CORS origin(s), default `http://localhost:5173` |
| | `ML_SERVICE_URL` | Flask URL, default `http://127.0.0.1:8000` |
| | `ML_INTERNAL_API_KEY` | shared secret; **must equal** the value in `ml-service/.env` |
| | `RATE_LIMIT_MAX`, `PREDICT_RATE_LIMIT_MAX` | request limits per IP |
| `ml-service/.env` | `ML_HOST`, `ML_PORT` | default `127.0.0.1:8000` |
| | `ML_INTERNAL_API_KEY` | shared secret (see above) |
| | `CORS_ORIGINS` | default `http://localhost:5050` |
| `client/.env` | `VITE_API_PROXY` | where Vite forwards `/api` in development, default `http://localhost:5050` |

`.env` files are git-ignored. Only the `.env.example` templates are committed.

## 18. Running the project

1. Start MongoDB.
   - **Windows:** the MongoDB service usually starts automatically.
   - **macOS:** `brew services start mongodb-community`.
   - **Linux:** `sudo systemctl start mongod`.
   - **Atlas:** put the connection string in `server/.env` instead.
2. Start all three services with one command:

   ```bash
   npm run dev
   ```

   | Service | URL |
   |---|---|
   | React client | http://localhost:5173 |
   | Express API | http://localhost:5050/api/health |
   | Flask ML service | http://127.0.0.1:8000/health |

3. Open **http://localhost:5173** and click **Get started**. The dashboard opens directly; no login is needed.

To start the services separately: `npm run ml`, `npm run server`, `npm run client`.

**Live demonstration tips:**
- Both prediction forms have sample buttons that load a real held-out test-set record (one per class).
- `npm run train` retrains both models and regenerates every report and plot.
- Production build of the client: `npm run build`, which writes to `client/dist`.

## 19. Testing

All of the following were run, and passed, on the final code. The full log is in [`docs/testing.md`](docs/testing.md).

| Suite | Command | What it covers | Result |
|---|---|---|---|
| Flask API (pytest) | `npm run test:ml` | predictions, validation (missing, type, range, unknown fields), internal-key auth, metrics, missing/corrupted model files | **23 passed** |
| Express API integration (Node test runner + Supertest, real MongoDB + real Flask) | `npm run test:server` | both prediction flows end-to-end, invalid inputs, history filters and pagination, stats, deletion, auth routes removed, MongoDB down, Flask down | **21 passed** |
| End-to-end browser (Playwright + Chrome) | `pip install playwright && python -m playwright install chromium`, then `python e2e/e2e_test.py` while `npm run dev` is running. **It deletes all stored predictions first.** | full UI flows React → Express → Flask → model → MongoDB → result page, history, model page, mobile layout | **12 / 12 steps passed** |

## 20. Screenshots

All screenshots were captured automatically by the end-to-end test from the running application.

| | |
|---|---|
| Dashboard ![](docs/screenshots/09-dashboard.png) | Diabetes form ![](docs/screenshots/05-diabetes-form.png) |
| Diabetes result ![](docs/screenshots/06-diabetes-result.png) | Breast cancer form (accordions) ![](docs/screenshots/07-cancer-form.png) |
| Breast cancer result ![](docs/screenshots/08-cancer-result.png) | Prediction history ![](docs/screenshots/10-history.png) |
| Model performance ![](docs/screenshots/12-model-performance-diabetes.png) | Model performance, breast cancer ![](docs/screenshots/13-model-performance-cancer.png) |
| Form validation ![](docs/screenshots/04-diabetes-validation.png) | About and team ![](docs/screenshots/14-about.png) |
| Mobile landing ![](docs/screenshots/15-mobile-landing.png) | Mobile navigation ![](docs/screenshots/17-mobile-nav.png) |

## 21. Project structure

```
MedIntel/
├── client/                    React + Vite frontend
│   └── src/
│       ├── components/        ui/, brand/ (logo), layout/, landing/, charts/, prediction/
│       ├── context/           ToastContext (notifications)
│       ├── hooks/             useAsync, useReports, useModelInfo
│       ├── layouts/           PublicLayout (website), AppLayout (sidebar)
│       ├── pages/             Landing, Dashboard, PredictDiabetes, PredictCancer, Result,
│       │                      History, ModelPerformance, About, Privacy, NotFound
│       ├── services/api.js    Axios instance + endpoint helpers
│       └── utils/             project.js (team, disclaimer), format.js
├── server/                    Express API
│   ├── config/                env.js, db.js, features.js
│   ├── controllers/           prediction, system
│   ├── middleware/            common (validation, rate limits, errors), predictionInput
│   ├── models/                Prediction.js
│   ├── routes/                prediction, system
│   ├── services/mlService.js  Axios client for Flask
│   ├── tests/                 integration tests
│   ├── app.js                 app factory
│   └── server.js              entry point
├── ml-service/                Flask + scikit-learn
│   ├── data/                  diabetes.csv, breast_cancer.csv
│   ├── training/              prepare_data.py, common.py, train_diabetes.py, train_cancer.py, train_all.py
│   ├── notebooks/eda.ipynb    exploratory data analysis (executed, with outputs)
│   ├── models/                *_model.joblib, *_metadata.json
│   ├── evaluation/            *_report.json, plots/*.png
│   ├── services/              registry.py (model loading), validation.py
│   ├── tests/                 pytest suite
│   └── app.py                 Flask app
├── e2e/e2e_test.py            Playwright browser test
├── scripts/                   setup.js, run-ml.js, python.js
├── docs/                      architecture.md, api.md, viva-preparation.md, testing.md, screenshots/
├── .env.example               reference of all environment variables
├── package.json               root scripts (setup, dev, test)
└── README.md
```

## 22. Limitations

- **Small, narrow datasets.** Pima has 768 records from one population (adult women of Pima Indian heritage) with many unrecorded values. WDBC has 569 samples from one institution. Results may not generalise.
- **Not clinically validated.** The probabilities are model estimates, not calibrated clinical risk.
- **Expert measurements required.** The cancer model needs 30 features extracted from a fine-needle-aspirate image. A normal user would not have these.
- **Moderate diabetes performance.** About 73% test accuracy; it misses roughly 30% of positive cases at the 0.5 threshold.
- **No user accounts.** Everyone using an installation shares one prediction history, which suits a single-machine demonstration. A multi-user deployment would need authentication, HTTPS and audit logging.

## 23. Future scope

- Per-prediction explanations with SHAP values.
- Probability calibration analysis and adjustable decision thresholds.
- More disease modules (heart disease, chronic kidney disease) using the same pipeline structure.
- Docker Compose deployment and CI that runs all three test suites.
- User accounts with private histories, PDF reports and multilingual support.

## 24. Conclusion

MedIntel shows the full path from raw public data to a usable AI application:
- leakage-free preprocessing;
- honest model selection and evaluation;
- a dedicated inference microservice;
- a validated, rate-limited MERN backend that stores every result;
- a polished, accessible interface.

Every number the application shows comes from real trained models and real stored records. The system is clear throughout that it is an educational tool, not a diagnostic one.

## 25. Medical disclaimer

MedIntel is an educational machine-learning project and is not a medical diagnostic tool. Its predictions are not a substitute for professional medical evaluation. Please consult a qualified healthcare professional for medical advice.

---

**Team MedIntel:** Vakul Mittal, Kartik Garg, Vaibhav Ahluwalia, Amay Kumar Tiwary.
