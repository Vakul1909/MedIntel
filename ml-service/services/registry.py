from __future__ import annotations

import json
import logging
import math
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn

log = logging.getLogger("medintel.ml")

DISEASES = {
    "diabetes": {"display": "Diabetes"},
    "cancer": {"display": "Breast Cancer"},
}


class ModelNotAvailable(Exception):
    """Raised when a prediction is requested for a model that failed to load."""


class LoadedModel:
    def __init__(self, key: str, bundle: dict, metadata: dict):
        self.key = key
        self.pipeline = bundle["pipeline"]
        self.features: list[str] = bundle["features"]
        self.labels: dict = {int(k): v for k, v in bundle["labels"].items()}
        self.model_name: str = bundle["model_name"]
        self.model_version: str = bundle["model_version"]
        self.trained_at: str = bundle["trained_at"]
        self.trained_sklearn: str = bundle.get("sklearn_version", "unknown")
        self.metadata = metadata
        if metadata.get("features") != self.features:
            raise ValueError(f"Feature order in {key}_metadata.json does not match the trained model")
        self.supports_proba = hasattr(self.pipeline, "predict_proba")

    def predict(self, values: dict) -> dict:
        row = {f: (np.nan if values.get(f) is None else float(values[f])) for f in self.features}
        X = pd.DataFrame([row], columns=self.features)
        code = int(self.pipeline.predict(X)[0])
        result = {"code": code, "label": self.labels[code]}
        if self.supports_proba:
            proba = self.pipeline.predict_proba(X)[0]
            classes = [int(c) for c in self.pipeline.classes_]
            probs = {self.labels[c]: float(p) for c, p in zip(classes, proba)}
            result["probabilities"] = {k: round(v, 4) for k, v in probs.items()}
            result["probability"] = round(probs[self.labels[code]], 4)
            result["positive_probability"] = round(probs[self.labels[1]], 4)
        return result

    def info(self) -> dict:
        return {
            "key": self.key,
            "disease": DISEASES[self.key]["display"],
            "algorithm": self.model_name,
            "model_version": self.model_version,
            "trained_at": self.trained_at,
            "sklearn_version_trained": self.trained_sklearn,
            "supports_probability": self.supports_proba,
            "features": self.features,
            "input_spec": self.metadata.get("input_spec", {}),
            "groups": self.metadata.get("groups"),
            "labels": {str(k): v for k, v in self.labels.items()},
            "positive_label": self.labels[1],
            "unit_note": self.metadata.get("unit_note"),
            "examples": self.metadata.get("examples", []),
        }


class ModelRegistry:
    def __init__(self, models_dir: Path, eval_dir: Path):
        self.models_dir = Path(models_dir)
        self.eval_dir = Path(eval_dir)
        self.models: dict[str, LoadedModel] = {}
        self.errors: dict[str, str] = {}
        self.warnings: list[str] = []

    def load_all(self) -> "ModelRegistry":
        for key in DISEASES:
            try:
                bundle = joblib.load(self.models_dir / f"{key}_model.joblib")
                metadata = json.loads((self.models_dir / f"{key}_metadata.json").read_text())
                model = LoadedModel(key, bundle, metadata)
                self.models[key] = model
                if model.trained_sklearn != sklearn.__version__:
                    msg = (f"{key} model was trained with scikit-learn {model.trained_sklearn} but "
                           f"{sklearn.__version__} is installed. Re-run training to avoid inconsistencies.")
                    self.warnings.append(msg)
                    log.warning(msg)
                log.info("Loaded %s model (%s v%s)", key, model.model_name, model.model_version)
            except FileNotFoundError:
                self.errors[key] = "Model files not found. Run the training scripts first."
                log.error("Model files for %s not found", key)
            except Exception as exc:  
                self.errors[key] = "Model could not be loaded. Re-run the training scripts."
                log.exception("Failed to load %s model: %s", key, exc)
        return self

    def get(self, key: str) -> LoadedModel:
        if key not in self.models:
            raise ModelNotAvailable(self.errors.get(key, "Model is not available."))
        return self.models[key]

    def report(self, key: str) -> dict | None:
        path = self.eval_dir / f"{key}_report.json"
        if not path.exists():
            return None
        return json.loads(path.read_text())

    def status(self) -> dict:
        return {
            key: {"loaded": key in self.models,
                  **({"algorithm": self.models[key].model_name, "version": self.models[key].model_version}
                     if key in self.models else {"error": self.errors.get(key)})}
            for key in DISEASES
        }
def is_finite_number(v) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)
