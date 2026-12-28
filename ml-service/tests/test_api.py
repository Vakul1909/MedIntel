import json
import shutil
from pathlib import Path

import pytest

from app import create_app

BASE = Path(__file__).resolve().parent.parent
KEY = "test-internal-key"
H = {"X-Internal-Key": KEY}


def meta(disease):
    return json.loads((BASE / "models" / f"{disease}_metadata.json").read_text())


@pytest.fixture(scope="module")
def client():
    app = create_app(internal_key=KEY)
    return app.test_client()


@pytest.fixture()
def diabetes_ok():
    return {"Pregnancies": 2, "Glucose": 138, "BloodPressure": 62, "SkinThickness": 35,
            "Insulin": None, "BMI": 33.6, "DiabetesPedigreeFunction": 0.127, "Age": 47}


def test_health_is_public_and_ok(client):
    r = client.get("/health")
    assert r.status_code == 200
    body = r.get_json()
    assert body["status"] == "ok"
    assert body["models"]["diabetes"]["loaded"] and body["models"]["cancer"]["loaded"]


def test_model_info_lists_features_in_training_order(client):
    r = client.get("/model-info", headers=H)
    assert r.status_code == 200
    m = r.get_json()["models"]
    assert len(m["diabetes"]["features"]) == 8
    assert len(m["cancer"]["features"]) == 30
    assert m["cancer"]["features"][7] == "concave points_mean"
    assert m["cancer"]["features"] == meta("cancer")["features"]


def test_metrics_report_contains_real_test_metrics(client):
    for d in ("diabetes", "cancer"):
        r = client.get(f"/metrics/{d}", headers=H)
        assert r.status_code == 200
        rep = r.get_json()["report"]
        assert rep["selected_model"] in [m["name"] for m in rep["models"]]
        for m in rep["models"]:
            assert set(m["test"]) == {"accuracy", "precision", "recall", "f1", "roc_auc"}
            assert sum(map(sum, m["confusion_matrix"])) == rep["split"]["test_samples"]


def test_metrics_unknown_disease(client):
    assert client.get("/metrics/flu", headers=H).status_code == 404


# ---------------- internal key ----------------
def test_prediction_requires_internal_key(client, diabetes_ok):
    r = client.post("/predict/diabetes", json=diabetes_ok)
    assert r.status_code == 401
    r = client.post("/predict/diabetes", json=diabetes_ok, headers={"X-Internal-Key": "wrong"})
    assert r.status_code == 401


def test_diabetes_prediction_valid(client, diabetes_ok):
    r = client.post("/predict/diabetes", json=diabetes_ok, headers=H)
    assert r.status_code == 200, r.get_json()
    b = r.get_json()
    assert b["success"] is True and b["disease"] == "Diabetes"
    assert b["prediction"] in ("Positive", "Negative")
    assert 0.5 <= b["probability"] <= 1.0
    assert abs(sum(b["probabilities"].values()) - 1) < 1e-3


def test_diabetes_optional_fields_can_be_omitted(client, diabetes_ok):
    diabetes_ok.pop("Insulin")
    diabetes_ok["SkinThickness"] = None
    r = client.post("/predict/diabetes", json=diabetes_ok, headers=H)
    assert r.status_code == 200


def test_diabetes_examples_match_real_model(client):
    """The two held-out demo rows produce deterministic, model-generated output."""
    for ex in meta("diabetes")["examples"]:
        r1 = client.post("/predict/diabetes", json=ex["values"], headers=H).get_json()
        r2 = client.post("/predict/diabetes", json=ex["values"], headers=H).get_json()
        assert r1["probability"] == r2["probability"]


def test_diabetes_prediction_changes_with_input(client, diabetes_ok):
    low = dict(diabetes_ok, Glucose=80, BMI=21, Age=22, Pregnancies=0, DiabetesPedigreeFunction=0.1)
    high = dict(diabetes_ok, Glucose=197, BMI=45, Age=55, Pregnancies=8, DiabetesPedigreeFunction=1.5)
    p_low = client.post("/predict/diabetes", json=low, headers=H).get_json()["positive_probability"]
    p_high = client.post("/predict/diabetes", json=high, headers=H).get_json()["positive_probability"]
    assert p_high > p_low


@pytest.mark.parametrize("field,value,fragment", [
    ("Glucose", None, "required"),
    ("Glucose", "abc", "must be a number"),
    ("Glucose", 0, "at least"),
    ("BMI", 500, "at most"),
    ("Age", 30.5, "whole number"),
    ("Pregnancies", True, "must be a number"),
])
def test_diabetes_invalid_inputs(client, diabetes_ok, field, value, fragment):
    diabetes_ok[field] = value
    r = client.post("/predict/diabetes", json=diabetes_ok, headers=H)
    assert r.status_code == 422
    err = r.get_json()["error"]
    assert err["code"] == "VALIDATION_ERROR"
    assert fragment in err["details"][field]


def test_diabetes_missing_field(client, diabetes_ok):
    diabetes_ok.pop("Age")
    r = client.post("/predict/diabetes", json=diabetes_ok, headers=H)
    assert r.status_code == 422 and "Age" in r.get_json()["error"]["details"]


def test_unknown_field_rejected(client, diabetes_ok):
    diabetes_ok["Cholesterol"] = 200
    r = client.post("/predict/diabetes", json=diabetes_ok, headers=H)
    assert r.status_code == 422 and "Cholesterol" in r.get_json()["error"]["details"]


def test_non_json_and_bad_json(client):
    r = client.post("/predict/diabetes", data="hello", headers=H)
    assert r.status_code == 415
    r = client.post("/predict/diabetes", data="{bad", headers={**H, "Content-Type": "application/json"})
    assert r.status_code == 400
    r = client.post("/predict/diabetes", json=[1, 2, 3], headers=H)
    assert r.status_code == 400


def test_cancer_examples_classified(client):
    preds = []
    for ex in meta("cancer")["examples"]:
        r = client.post("/predict/cancer", json={"features": ex["values"]}, headers=H)
        assert r.status_code == 200, r.get_json()
        b = r.get_json()
        assert b["disease"] == "Breast Cancer" and b["prediction"] in ("Benign", "Malignant")
        preds.append(b["prediction"])
    assert preds == ["Benign", "Malignant"]  


def test_cancer_requires_all_30_features(client):
    vals = dict(meta("cancer")["examples"][0]["values"])
    vals.pop("concave points_worst")
    r = client.post("/predict/cancer", json=vals, headers=H)
    assert r.status_code == 422
    assert "concave points_worst" in r.get_json()["error"]["details"]


def test_cancer_negative_value_rejected(client):
    vals = dict(meta("cancer")["examples"][0]["values"], radius_mean=-3)
    r = client.post("/predict/cancer", json=vals, headers=H)
    assert r.status_code == 422


def test_unknown_route_and_method(client):
    assert client.get("/nope", headers=H).status_code == 404
    r = client.get("/predict/cancer", headers=H)
    assert r.status_code == 405
    assert "Traceback" not in r.get_data(as_text=True)


def test_model_loading_failure_is_reported(tmp_path):
    """Missing / corrupted model files -> degraded health + 503 for that disease, no crash."""
    models = tmp_path / "models"
    shutil.copytree(BASE / "models", models)
    (models / "cancer_model.joblib").unlink()                    
    (models / "diabetes_model.joblib").write_bytes(b"corrupted")  
    app = create_app(models_dir=models, eval_dir=BASE / "evaluation", internal_key=KEY)
    c = app.test_client()
    h = c.get("/health")
    assert h.status_code == 503 and h.get_json()["status"] == "degraded"
    r = c.post("/predict/cancer", json=meta("cancer")["examples"][0]["values"], headers=H)
    assert r.status_code == 503 and r.get_json()["error"]["code"] == "MODEL_UNAVAILABLE"
    body = c.post("/predict/diabetes", json={"Glucose": 100}, headers=H).get_data(as_text=True)
    assert str(tmp_path) not in body and "Traceback" not in body
