from __future__ import annotations

import hmac
import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from services.registry import DISEASES, ModelNotAvailable, ModelRegistry
from services.validation import ValidationError, validate_payload

BASE = Path(__file__).resolve().parent
load_dotenv(BASE / ".env")

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"),
                    format="%(asctime)s %(levelname)s [%(name)s] %(message)s")
log = logging.getLogger("medintel.ml")


def error(status: int, code: str, message: str, details: dict | None = None):
    body = {"success": False, "error": {"code": code, "message": message}}
    if details:
        body["error"]["details"] = details
    return jsonify(body), status


def create_app(models_dir: Path | None = None, eval_dir: Path | None = None, internal_key: str | None = None) -> Flask:
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = 32 * 1024  # 32 KB is plenty for 30 numbers
    app.json.sort_keys = False

    origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5050").split(",") if o.strip()]
    CORS(app, origins=origins)

    key = internal_key if internal_key is not None else os.getenv("ML_INTERNAL_API_KEY", "")
    if not key:
        log.warning("ML_INTERNAL_API_KEY is not set - the ML API accepts requests from anyone. Set it in .env.")

    registry = ModelRegistry(models_dir or BASE / "models", eval_dir or BASE / "evaluation").load_all()
    app.extensions["registry"] = registry

    # ---------------- internal authentication ----------------
    @app.before_request
    def require_internal_key():
        if request.endpoint in (None, "health") or request.method == "OPTIONS":
            return None
        if key and not hmac.compare_digest(request.headers.get("X-Internal-Key", ""), key):
            return error(401, "UNAUTHORIZED", "This service only accepts requests from the MedIntel backend.")
        return None

    # ---------------- routes ----------------
    @app.get("/health")
    def health():
        status = registry.status()
        all_ok = all(s["loaded"] for s in status.values())
        body = {"success": True, "service": "medintel-ml", "status": "ok" if all_ok else "degraded", "models": status}
        if registry.warnings:
            body["warnings"] = registry.warnings
        return jsonify(body), 200 if all_ok else 503

    @app.get("/model-info")
    def model_info():
        return jsonify({
            "success": True,
            "models": {k: registry.models[k].info() for k in DISEASES if k in registry.models},
            "unavailable": {k: v for k, v in registry.errors.items()},
        })

    @app.get("/metrics/<disease>")
    def metrics(disease: str):
        if disease not in DISEASES:
            return error(404, "NOT_FOUND", "Unknown disease. Use 'diabetes' or 'cancer'.")
        report = registry.report(disease)
        if report is None:
            return error(404, "REPORT_NOT_FOUND", "Evaluation report not found. Run the training scripts.")
        return jsonify({"success": True, "report": report})

    def run_prediction(disease: str):
        try:
            model = registry.get(disease)
        except ModelNotAvailable as exc:
            return error(503, "MODEL_UNAVAILABLE", str(exc))
        if not request.is_json:
            return error(415, "UNSUPPORTED_MEDIA_TYPE", "Send the inputs as JSON (Content-Type: application/json).")
        payload = request.get_json(silent=True)
        if payload is None:
            return error(400, "INVALID_JSON", "Request body is not valid JSON.")
        try:
            values = validate_payload(payload, model.features, model.metadata.get("input_spec", {}))
        except ValidationError as exc:
            return error(exc.status, "VALIDATION_ERROR", exc.message, exc.details)

        result = model.predict(values)
        display = DISEASES[disease]["display"]
        body = {
            "success": True,
            "disease": display,
            "prediction": result["label"],
            "prediction_code": result["code"],
        }
        if "probability" in result:
            body["probability"] = result["probability"]               # probability of the predicted class
            body["positive_probability"] = result["positive_probability"]
            body["probabilities"] = result["probabilities"]
        body["model"] = {"algorithm": model.model_name, "version": model.model_version}
        body["inputs"] = values
        body["message"] = f"The model classified this input as {result['label'].lower()}."
        return jsonify(body), 200

    @app.post("/predict/diabetes")
    def predict_diabetes():
        return run_prediction("diabetes")

    @app.post("/predict/cancer")
    def predict_cancer():
        return run_prediction("cancer")

    # ---------------- error handlers (never leak stack traces or paths) ----------------
    @app.errorhandler(HTTPException)
    def http_error(exc: HTTPException):
        codes = {404: "NOT_FOUND", 405: "METHOD_NOT_ALLOWED", 413: "PAYLOAD_TOO_LARGE", 400: "BAD_REQUEST"}
        return error(exc.code or 500, codes.get(exc.code, "HTTP_ERROR"), exc.description or exc.name)

    @app.errorhandler(Exception)
    def unhandled(exc: Exception):
        log.exception("Unhandled error: %s", exc)
        return error(500, "INTERNAL_ERROR", "An unexpected error occurred in the prediction service.")

    return app


app = create_app()

if __name__ == "__main__":
    host = os.getenv("ML_HOST", "127.0.0.1")
    port = int(os.getenv("ML_PORT", "8000"))
    log.info("MedIntel ML service listening on http://%s:%s", host, port)
    app.run(host=host, port=port, debug=False)
