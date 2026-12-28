from __future__ import annotations

from .registry import is_finite_number


class ValidationError(Exception):
    def __init__(self, message: str, details: dict | None = None, status: int = 422):
        super().__init__(message)
        self.message = message
        self.details = details or {}
        self.status = status


def validate_payload(payload, features: list[str], spec: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.", status=400)

    data = payload.get("features", payload) if "features" in payload else payload
    if not isinstance(data, dict):
        raise ValidationError("'features' must be a JSON object.", status=400)

    errors: dict[str, str] = {}
    unknown = sorted(set(data) - set(features))
    for f in unknown:
        errors[f] = "Unknown field."

    clean: dict[str, float | None] = {}
    for f in features:
        rule = spec.get(f, {})
        label = rule.get("label", f)
        required = rule.get("required", True)
        value = data.get(f)

        if value is None or (isinstance(value, str) and value.strip() == ""):
            if required:
                errors[f] = f"{label} is required."
            else:
                clean[f] = None
            continue

        if not is_finite_number(value):
            errors[f] = f"{label} must be a number."
            continue

        value = float(value)
        if rule.get("integer") and not value.is_integer():
            errors[f] = f"{label} must be a whole number."
            continue
        lo, hi = rule.get("min"), rule.get("max")
        if lo is not None and value < lo:
            errors[f] = f"{label} must be at least {lo}."
            continue
        if hi is not None and value > hi:
            errors[f] = f"{label} must be at most {hi}."
            continue
        clean[f] = value

    if errors:
        raise ValidationError("Some input values are missing or invalid.", errors)
    return clean
