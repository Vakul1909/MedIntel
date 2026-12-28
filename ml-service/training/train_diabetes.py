import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

import common as C

KEY = "diabetes"
FEATURES = [
    "Pregnancies", "Glucose", "BloodPressure", "SkinThickness",
    "Insulin", "BMI", "DiabetesPedigreeFunction", "Age",
]
TARGET = "Outcome"
# A value of 0 is physiologically impossible for these measurements -> it encodes "not recorded".
ZERO_AS_MISSING = ["Glucose", "BloodPressure", "SkinThickness", "Insulin", "BMI"]
LABELS = {0: "Negative", 1: "Positive"}
INPUT_SPEC = {
    "Pregnancies": {"placeholder": "e.g. 2", "label": "Pregnancies", "unit": "count", "min": 0, "max": 20, "step": 1, "integer": True, "required": True,
                    "description": "Number of times pregnant (enter 0 if not applicable)."},
    "Glucose": {"placeholder": "e.g. 120", "label": "Glucose", "unit": "mg/dL", "min": 40, "max": 400, "step": 1, "required": True,
                "description": "Plasma glucose concentration 2 hours into an oral glucose tolerance test."},
    "BloodPressure": {"placeholder": "e.g. 72", "label": "Blood Pressure", "unit": "mm Hg", "min": 30, "max": 200, "step": 1, "required": True,
                      "description": "Diastolic blood pressure."},
    "SkinThickness": {"placeholder": "e.g. 29", "label": "Skin Thickness", "unit": "mm", "min": 5, "max": 100, "step": 1, "required": False,
                      "description": "Triceps skin-fold thickness. Optional - leave blank if not measured (it will be imputed)."},
    "Insulin": {"placeholder": "e.g. 125", "label": "Insulin", "unit": "µU/mL", "min": 10, "max": 900, "step": 1, "required": False,
                "description": "2-hour serum insulin. Optional - leave blank if not measured (it will be imputed)."},
    "BMI": {"placeholder": "e.g. 32.0", "label": "BMI", "unit": "kg/m²", "min": 10, "max": 80, "step": 0.1, "required": True,
            "description": "Body mass index: weight in kg / (height in m)²."},
    "DiabetesPedigreeFunction": {"placeholder": "e.g. 0.47", "label": "Diabetes Pedigree Function", "unit": "score", "min": 0.05, "max": 3.0, "step": 0.001, "required": True,
                                 "description": "A score summarising diabetes history in relatives (typical range 0.08 - 2.4)."},
    "Age": {"placeholder": "e.g. 33", "label": "Age", "unit": "years", "min": 18, "max": 120, "step": 1, "integer": True, "required": True,
            "description": "Age in years."},
}


def main():
    print("== Diabetes model training ==")
    df = pd.read_csv(C.DATA_DIR / "diabetes.csv")

    eda = {
        "rows": int(len(df)),
        "duplicates": int(df.duplicated().sum()),
        "explicit_missing_values": {c: int(v) for c, v in df.isna().sum().items()},
        "zero_values_treated_as_missing": {c: int((df[c] == 0).sum()) for c in ZERO_AS_MISSING},
        "class_distribution": {LABELS[int(k)]: int(v) for k, v in df[TARGET].value_counts().sort_index().items()},
        "feature_summary": {
            c: {"mean": C.r4(df[c].mean()), "std": C.r4(df[c].std()), "min": C.r4(df[c].min()), "max": C.r4(df[c].max())}
            for c in FEATURES
        },
    }
    print("  Zero values (treated as missing):", eda["zero_values_treated_as_missing"])
    print("  Class distribution:", eda["class_distribution"])

    C.plot_class_distribution(df[TARGET].map(LABELS), "Pima dataset - class distribution",
                              C.PLOTS_DIR / "diabetes_class_distribution.png")
    C.plot_correlation(df, "Pima dataset - feature correlation", C.PLOTS_DIR / "diabetes_correlation.png")

    X = df[FEATURES].copy().astype(float)
    X[ZERO_AS_MISSING] = X[ZERO_AS_MISSING].replace(0, np.nan)
    y = df[TARGET].astype(int)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=C.TEST_SIZE, stratify=y, random_state=C.RANDOM_STATE
    )
    print(f"  Train {len(X_train)} / Test {len(X_test)}")

    candidates = {
        "Logistic Regression": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(max_iter=2000, class_weight="balanced", random_state=C.RANDOM_STATE)),
        ]),
        "Random Forest": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", RandomForestClassifier(n_estimators=300, max_depth=8, min_samples_leaf=3,
                                           class_weight="balanced", random_state=C.RANDOM_STATE, n_jobs=-1)),
        ]),
    }
    cv_results = C.cross_validate_models(candidates, X_train, y_train)
    selected, reason = C.select_model(cv_results)
    print("  Selected:", selected)
    evals, fitted_models = [], {}
    for name, pipe in candidates.items():
        fitted = pipe.fit(X_train, y_train)
        fitted_models[name] = fitted
        ev = C.evaluate_on_test(name, fitted, X_test, y_test)
        ev["cv"] = cv_results[name]
        evals.append(ev)
        print(f"  TEST {name:<22} acc {ev['test']['accuracy']:.4f} | f1 {ev['test']['f1']:.4f} | auc {ev['test']['roc_auc']:.4f}")
        slug = name.lower().replace(" ", "_")
        C.plot_confusion(ev["confusion_matrix"], list(LABELS.values()), f"Diabetes - {name}",
                         C.PLOTS_DIR / f"diabetes_confusion_{slug}.png")

    C.plot_roc(evals, "Diabetes - ROC curves (test set)", C.PLOTS_DIR / "diabetes_roc.png")
    C.plot_metric_comparison(evals, "Diabetes - test-set metrics", C.PLOTS_DIR / "diabetes_metrics.png")

    rf = fitted_models["Random Forest"].named_steps["clf"]
    importance = sorted(
        ({"feature": f, "importance": C.r4(v)} for f, v in zip(FEATURES, rf.feature_importances_)),
        key=lambda d: d["importance"], reverse=True,
    )
    C.plot_feature_importance(importance, "Diabetes - Random Forest feature importance",
                              C.PLOTS_DIR / "diabetes_feature_importance.png")

    final = fitted_models[selected]
    path = C.save_bundle(KEY, final, FEATURES, LABELS, selected)
    print("  Saved", path.relative_to(C.BASE))

    raw_test = df.loc[X_test.index]
    examples = []
    for outcome in (0, 1):
        row = raw_test[raw_test[TARGET] == outcome].iloc[0]
        vals = {f: (None if (f in ("SkinThickness", "Insulin") and row[f] == 0) else float(row[f])) for f in FEATURES}
        examples.append({"label": f"Test-set sample (recorded outcome: {LABELS[outcome]})", "values": vals})

    C.write_metadata(KEY, {
        "disease": "Diabetes",
        "key": KEY,
        "features": FEATURES,
        "input_spec": INPUT_SPEC,
        "labels": {str(k): v for k, v in LABELS.items()},
        "positive_label": LABELS[1],
        "selected_model": selected,
        "model_version": C.MODEL_VERSION,
        "examples": examples,
    })

    C.write_report(KEY, {
        "disease": "Diabetes",
        "key": KEY,
        "generated_at": C.now_iso(),
        "sklearn_version": sklearn.__version__,
        "dataset": {
            "name": "Pima Indians Diabetes Dataset",
            "source": "National Institute of Diabetes and Digestive and Kidney Diseases (public mirror: github.com/jbrownlee/Datasets)",
            "samples": int(len(df)),
            "features": len(FEATURES),
            "target": "Outcome (0 = Negative, 1 = Positive)",
        },
        "eda": eda,
        "preprocessing": [
            "Zero values in Glucose, BloodPressure, SkinThickness, Insulin and BMI are physiologically impossible and were converted to missing values.",
            "Missing values are filled with the training-set median (SimpleImputer inside the pipeline, so test data never influences it).",
            "Logistic Regression uses StandardScaler feature scaling; Random Forest does not require scaling.",
            "class_weight='balanced' is used to compensate for the class imbalance.",
            f"Stratified {int((1 - C.TEST_SIZE) * 100)}/{int(C.TEST_SIZE * 100)} train/test split with random_state={C.RANDOM_STATE}.",
        ],
        "split": {"test_size": C.TEST_SIZE, "random_state": C.RANDOM_STATE,
                  "train_samples": int(len(X_train)), "test_samples": int(len(X_test))},
        "cv": {"folds": C.CV_FOLDS, "strategy": "StratifiedKFold (shuffle, random_state=42) on training set"},
        "labels": {"0": LABELS[0], "1": LABELS[1]},
        "models": evals,
        "selected_model": selected,
        "selection_reason": reason,
        "feature_importance": {"model": "Random Forest", "values": importance},
        "plots": sorted(p.name for p in C.PLOTS_DIR.glob("diabetes_*.png")),
    })
    print("  Report written.")


if __name__ == "__main__":
    main()
