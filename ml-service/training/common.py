from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import matplotlib

matplotlib.use("Agg")  # headless rendering
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
import sklearn
from sklearn.base import clone
from sklearn.metrics import (
    accuracy_score, confusion_matrix, f1_score, precision_score,
    recall_score, roc_auc_score, roc_curve,
)
from sklearn.model_selection import StratifiedKFold, cross_validate

RANDOM_STATE = 42
TEST_SIZE = 0.20
CV_FOLDS = 5
MODEL_VERSION = "1.0.0"

BASE = Path(__file__).resolve().parent.parent
DATA_DIR = BASE / "data"
MODELS_DIR = BASE / "models"
EVAL_DIR = BASE / "evaluation"
PLOTS_DIR = EVAL_DIR / "plots"
for d in (MODELS_DIR, EVAL_DIR, PLOTS_DIR):
    d.mkdir(parents=True, exist_ok=True)

BRAND = {"navy": "#0B1F3A", "blue": "#1E6FD9", "cyan": "#14B8C4", "grey": "#94A3B8", "red": "#E5484D"}
sns.set_theme(style="whitegrid", font_scale=0.95)

CV_SCORING = {
    "accuracy": "accuracy",
    "precision": "precision",
    "recall": "recall",
    "f1": "f1",
    "roc_auc": "roc_auc",
}


def r4(x: float) -> float:
    return float(round(float(x), 4))


def cross_validate_models(candidates: dict, X_train, y_train) -> dict:
    """5-fold stratified CV on the training set for every candidate pipeline."""
    cv = StratifiedKFold(n_splits=CV_FOLDS, shuffle=True, random_state=RANDOM_STATE)
    results = {}
    for name, pipe in candidates.items():
        scores = cross_validate(clone(pipe), X_train, y_train, cv=cv, scoring=CV_SCORING, n_jobs=None)
        results[name] = {
            metric: {"mean": r4(scores[f"test_{metric}"].mean()), "std": r4(scores[f"test_{metric}"].std())}
            for metric in CV_SCORING
        }
        print(f"  CV {name:<22} ROC-AUC {results[name]['roc_auc']['mean']:.4f} ± {results[name]['roc_auc']['std']:.4f}"
              f" | recall {results[name]['recall']['mean']:.4f}")
    return results


def select_model(cv_results: dict, tolerance: float = 0.005) -> tuple[str, str]:
    """
    Pick the model with the best mean CV ROC-AUC. If several are within `tolerance`
    of the best, prefer the one with the higher mean CV recall (missing a positive case
    is the more costly error in screening), then the simpler model (dict order).
    """
    best_auc = max(r["roc_auc"]["mean"] for r in cv_results.values())
    shortlist = [n for n, r in cv_results.items() if best_auc - r["roc_auc"]["mean"] <= tolerance]
    chosen = max(shortlist, key=lambda n: cv_results[n]["recall"]["mean"])
    r = cv_results[chosen]
    reason = (
        f"{chosen} was selected because it achieved the highest mean {CV_FOLDS}-fold stratified "
        f"cross-validated ROC-AUC on the training set ({r['roc_auc']['mean']:.3f} ± {r['roc_auc']['std']:.3f})"
    )
    if len(shortlist) > 1:
        others = [n for n in shortlist if n != chosen]
        reason = (
            f"{chosen} was selected. Its mean {CV_FOLDS}-fold cross-validated ROC-AUC on the training set "
            f"({r['roc_auc']['mean']:.3f} ± {r['roc_auc']['std']:.3f}) was within {tolerance} of the best, "
            f"and among those close candidates ({', '.join(shortlist)}) it had the highest mean recall "
            f"({r['recall']['mean']:.3f}), which matters most for a screening tool where missed positive cases "
            f"are costly"
        )
        if others:
            reason += f"; {', '.join(others)} performed comparably"
    reason += ". The held-out test set was not used for this choice; it is reported only as an unbiased final estimate."
    return chosen, reason


def evaluate_on_test(name: str, fitted, X_test, y_test, max_roc_points: int = 60) -> dict:
    y_pred = fitted.predict(X_test)
    y_prob = fitted.predict_proba(X_test)[:, 1]
    fpr, tpr, _ = roc_curve(y_test, y_prob)
    # down-sample ROC points for the web chart (always keep the endpoints)
    if len(fpr) > max_roc_points:
        idx = np.unique(np.linspace(0, len(fpr) - 1, max_roc_points).astype(int))
        fpr_s, tpr_s = fpr[idx], tpr[idx]
    else:
        fpr_s, tpr_s = fpr, tpr
    cm = confusion_matrix(y_test, y_pred, labels=[0, 1])
    return {
        "name": name,
        "test": {
            "accuracy": r4(accuracy_score(y_test, y_pred)),
            "precision": r4(precision_score(y_test, y_pred, zero_division=0)),
            "recall": r4(recall_score(y_test, y_pred, zero_division=0)),
            "f1": r4(f1_score(y_test, y_pred, zero_division=0)),
            "roc_auc": r4(roc_auc_score(y_test, y_prob)),
        },
        "confusion_matrix": cm.tolist(),  # [[TN, FP], [FN, TP]]
        "roc_curve": [{"fpr": r4(a), "tpr": r4(b)} for a, b in zip(fpr_s, tpr_s)],
        "_raw_roc": (fpr, tpr),
    }


def plot_confusion(cm, labels, title, path):
    fig, ax = plt.subplots(figsize=(4.6, 3.9))
    sns.heatmap(np.array(cm), annot=True, fmt="d", cmap="Blues", cbar=False,
                xticklabels=labels, yticklabels=labels, ax=ax, annot_kws={"size": 14})
    ax.set_xlabel("Predicted label")
    ax.set_ylabel("True label")
    ax.set_title(title, fontsize=11)
    fig.tight_layout()
    fig.savefig(path, dpi=140)
    plt.close(fig)


def plot_roc(evals: list[dict], title, path):
    colors = [BRAND["blue"], BRAND["cyan"], BRAND["navy"], BRAND["red"]]
    fig, ax = plt.subplots(figsize=(5.4, 4.6))
    for ev, c in zip(evals, colors):
        fpr, tpr = ev["_raw_roc"]
        ax.plot(fpr, tpr, color=c, lw=2, label=f"{ev['name']} (AUC = {ev['test']['roc_auc']:.3f})")
    ax.plot([0, 1], [0, 1], ls="--", color=BRAND["grey"], lw=1, label="Chance")
    ax.set_xlabel("False positive rate")
    ax.set_ylabel("True positive rate")
    ax.set_title(title, fontsize=11)
    ax.legend(loc="lower right", fontsize=8)
    fig.tight_layout()
    fig.savefig(path, dpi=140)
    plt.close(fig)


def plot_class_distribution(y_labels: pd.Series, title, path):
    fig, ax = plt.subplots(figsize=(4.6, 3.4))
    counts = y_labels.value_counts()
    sns.barplot(x=counts.index, y=counts.values, hue=counts.index, legend=False,
                palette=[BRAND["blue"], BRAND["cyan"]], ax=ax)
    for i, v in enumerate(counts.values):
        ax.text(i, v, str(v), ha="center", va="bottom", fontsize=10)
    ax.set_ylabel("Samples")
    ax.set_title(title, fontsize=11)
    fig.tight_layout()
    fig.savefig(path, dpi=140)
    plt.close(fig)


def plot_correlation(df: pd.DataFrame, title, path, figsize=(7, 6), annot=True):
    fig, ax = plt.subplots(figsize=figsize)
    sns.heatmap(df.corr(numeric_only=True), cmap="coolwarm", center=0, annot=annot, fmt=".2f",
                annot_kws={"size": 7}, ax=ax, square=False, cbar_kws={"shrink": 0.7})
    ax.set_title(title, fontsize=11)
    fig.tight_layout()
    fig.savefig(path, dpi=130)
    plt.close(fig)


def plot_metric_comparison(evals: list[dict], title, path):
    rows = []
    for ev in evals:
        for m, v in ev["test"].items():
            rows.append({"Model": ev["name"], "Metric": m.replace("_", "-").upper() if m == "roc_auc" else m.capitalize(), "Score": v})
    df = pd.DataFrame(rows)
    fig, ax = plt.subplots(figsize=(7.2, 3.8))
    sns.barplot(df, x="Metric", y="Score", hue="Model",
                palette=[BRAND["blue"], BRAND["cyan"], BRAND["navy"]][: len(evals)], ax=ax)
    ax.set_ylim(0, 1.05)
    ax.set_title(title, fontsize=11)
    ax.legend(fontsize=8, loc="lower right")
    fig.tight_layout()
    fig.savefig(path, dpi=140)
    plt.close(fig)


def plot_feature_importance(importances: list[dict], title, path, top=15):
    df = pd.DataFrame(importances).head(top)
    fig, ax = plt.subplots(figsize=(6.4, 0.32 * len(df) + 1.2))
    sns.barplot(df, y="feature", x="importance", color=BRAND["blue"], ax=ax)
    ax.set_xlabel("Importance")
    ax.set_ylabel("")
    ax.set_title(title, fontsize=11)
    fig.tight_layout()
    fig.savefig(path, dpi=140)
    plt.close(fig)


def save_bundle(disease_key: str, pipeline, features: list[str], labels: dict, model_name: str) -> Path:
    """Persist the fitted pipeline together with the metadata the API needs."""
    bundle = {
        "pipeline": pipeline,
        "features": list(features),       # exact training column order
        "labels": labels,                 # {0: "...", 1: "..."}
        "model_name": model_name,
        "model_version": MODEL_VERSION,
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "sklearn_version": sklearn.__version__,
    }
    path = MODELS_DIR / f"{disease_key}_model.joblib"
    joblib.dump(bundle, path)
    return path


def write_report(disease_key: str, report: dict) -> Path:
    for m in report.get("models", []):
        m.pop("_raw_roc", None)
    path = EVAL_DIR / f"{disease_key}_report.json"
    path.write_text(json.dumps(report, indent=2))
    return path


def write_metadata(disease_key: str, meta: dict) -> Path:
    path = MODELS_DIR / f"{disease_key}_metadata.json"
    path.write_text(json.dumps(meta, indent=2))
    return path


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")
