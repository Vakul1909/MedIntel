import math

import pandas as pd
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.calibration import CalibratedClassifierCV
from sklearn.svm import SVC

import common as C

KEY = "cancer"
BASES = ["radius", "texture", "perimeter", "area", "smoothness",
         "compactness", "concavity", "concave points", "symmetry", "fractal_dimension"]
FEATURES = [f"{b}_mean" for b in BASES] + [f"{b}_se" for b in BASES] + [f"{b}_worst" for b in BASES]
LABELS = {0: "Benign", 1: "Malignant"}

DESCRIPTIONS = {
    "radius": ("Radius", "µm*", "Mean distance from the centre to points on the cell-nucleus perimeter."),
    "texture": ("Texture", "grey-scale", "Standard deviation of grey-scale values in the image."),
    "perimeter": ("Perimeter", "µm*", "Perimeter of the cell nucleus."),
    "area": ("Area", "µm²*", "Area of the cell nucleus."),
    "smoothness": ("Smoothness", "ratio", "Local variation in radius lengths."),
    "compactness": ("Compactness", "ratio", "perimeter² / area − 1.0"),
    "concavity": ("Concavity", "ratio", "Severity of concave portions of the contour."),
    "concave points": ("Concave Points", "ratio", "Number of concave portions of the contour."),
    "symmetry": ("Symmetry", "ratio", "Symmetry of the cell nucleus."),
    "fractal_dimension": ("Fractal Dimension", "ratio", "'Coastline approximation' − 1."),
}
GROUP_TEXT = {"mean": "Mean", "se": "Standard Error", "worst": "Worst (mean of 3 largest)"}


def nice_ceil(x: float) -> float:
    """Round up to 2 significant figures (for readable max limits)."""
    if x <= 0:
        return 1.0
    mag = 10 ** (math.floor(math.log10(x)) - 1)
    return float(math.ceil(x / mag) * mag)


def main():
    print("== Breast cancer model training ==")
    df = pd.read_csv(C.DATA_DIR / "breast_cancer.csv")
    X = df[FEATURES].astype(float)
    y = df["diagnosis"].map({"B": 0, "M": 1}).astype(int)

    eda = {
        "rows": int(len(df)),
        "duplicates": int(df.duplicated().sum()),
        "explicit_missing_values": int(df.isna().sum().sum()),
        "class_distribution": {"Benign": int((y == 0).sum()), "Malignant": int((y == 1).sum())},
        "feature_summary": {
            c: {"mean": C.r4(X[c].mean()), "std": C.r4(X[c].std()), "min": C.r4(X[c].min()), "max": C.r4(X[c].max())}
            for c in FEATURES
        },
        "top_correlations_with_malignancy": sorted(
            ({"feature": c, "correlation": C.r4(X[c].corr(y))} for c in FEATURES),
            key=lambda d: abs(d["correlation"]), reverse=True,
        )[:10],
    }
    print("  Class distribution:", eda["class_distribution"], "| missing:", eda["explicit_missing_values"])

    C.plot_class_distribution(y.map(LABELS), "WDBC dataset - class distribution",
                              C.PLOTS_DIR / "cancer_class_distribution.png")
    C.plot_correlation(X[[f"{b}_mean" for b in BASES]].assign(malignant=y),
                       "WDBC - correlation of mean features", C.PLOTS_DIR / "cancer_correlation.png")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=C.TEST_SIZE, stratify=y, random_state=C.RANDOM_STATE
    )
    print(f"  Train {len(X_train)} / Test {len(X_test)}")

    candidates = {
        "Logistic Regression": Pipeline([
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(max_iter=5000, random_state=C.RANDOM_STATE)),
        ]),
        "Random Forest": Pipeline([
            ("clf", RandomForestClassifier(n_estimators=300, random_state=C.RANDOM_STATE, n_jobs=-1)),
        ]),
        "Support Vector Machine": Pipeline([
            ("scaler", StandardScaler()),
            ("clf", CalibratedClassifierCV(SVC(kernel="rbf", C=1.0, gamma="scale"), method="sigmoid", cv=5, ensemble=False)),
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
        C.plot_confusion(ev["confusion_matrix"], list(LABELS.values()), f"Breast cancer - {name}",
                         C.PLOTS_DIR / f"cancer_confusion_{slug}.png")

    C.plot_roc(evals, "Breast cancer - ROC curves (test set)", C.PLOTS_DIR / "cancer_roc.png")
    C.plot_metric_comparison(evals, "Breast cancer - test-set metrics", C.PLOTS_DIR / "cancer_metrics.png")

    rf = fitted_models["Random Forest"].named_steps["clf"]
    importance = sorted(
        ({"feature": f, "importance": C.r4(v)} for f, v in zip(FEATURES, rf.feature_importances_)),
        key=lambda d: d["importance"], reverse=True,
    )
    C.plot_feature_importance(importance, "Breast cancer - Random Forest feature importance (top 15)",
                              C.PLOTS_DIR / "cancer_feature_importance.png")

    final = fitted_models[selected]
    path = C.save_bundle(KEY, final, FEATURES, LABELS, selected)
    print("  Saved", path.relative_to(C.BASE))

    input_spec = {}
    for f in FEATURES:
        base, group = f.rsplit("_", 1)
        label, unit, desc = DESCRIPTIONS[base]
        input_spec[f] = {
            "label": f"{label} ({GROUP_TEXT[group].split(' (')[0]})",
            "group": group,
            "unit": unit,
            "min": 0,
            "max": nice_ceil(X[f].max() * 1.5),
            "step": "any",
            "required": True,
            "typical": [C.r4(X[f].quantile(0.05)), C.r4(X[f].quantile(0.95))],
            "description": f"{GROUP_TEXT[group]} value. {desc}",
        }

    raw_test = df.loc[X_test.index]
    examples = []
    for diag, label in (("B", "Benign"), ("M", "Malignant")):
        row = raw_test[raw_test["diagnosis"] == diag].iloc[0]
        examples.append({"label": f"Test-set sample (recorded diagnosis: {label})",
                         "values": {f: float(row[f]) for f in FEATURES}})

    C.write_metadata(KEY, {
        "disease": "Breast Cancer",
        "key": KEY,
        "features": FEATURES,
        "groups": {"mean": "Mean Features", "se": "Standard Error Features", "worst": "Worst Features"},
        "input_spec": input_spec,
        "labels": {str(k): v for k, v in LABELS.items()},
        "positive_label": LABELS[1],
        "selected_model": selected,
        "model_version": C.MODEL_VERSION,
        "unit_note": "* Measurements are computed from a digitized image of a fine-needle aspirate (FNA); "
                     "size units follow the original dataset's image-based scale.",
        "examples": examples,
    })

    C.write_report(KEY, {
        "disease": "Breast Cancer",
        "key": KEY,
        "generated_at": C.now_iso(),
        "sklearn_version": sklearn.__version__,
        "dataset": {
            "name": "Wisconsin Diagnostic Breast Cancer (WDBC)",
            "source": "UCI Machine Learning Repository (Wolberg, Street & Mangasarian, 1995); loaded from the copy bundled with scikit-learn",
            "samples": int(len(df)),
            "features": len(FEATURES),
            "target": "diagnosis (B = Benign -> 0, M = Malignant -> 1)",
        },
        "eda": eda,
        "preprocessing": [
            "The dataset has no missing values; all 30 features are continuous.",
            "Diagnosis encoded as Benign = 0, Malignant = 1 (malignant is the positive class).",
            "StandardScaler is fitted inside the pipeline for Logistic Regression and SVM (scale-sensitive models).",
            "Random Forest is scale-invariant and uses raw features.",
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
        "plots": sorted(p.name for p in C.PLOTS_DIR.glob("cancer_*.png")),
    })
    print("  Report written.")


if __name__ == "__main__":
    main()
