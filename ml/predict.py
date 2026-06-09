"""
Inference for the ER triage classifier — FastAPI-facing.

predict_triage(payload: dict) -> {
    "triage_level":  int,    # 1=Critical ... 5=Routine
    "triage_label":  str,    # "Critical" ...
    "confidence":    float,  # 0..1 probability of the predicted class
    "los_hours":     float,  # estimated length of stay
}

The intake form supplies a small dict (vitals + a few chief complaints);
everything the model expects but the form omits is filled from training
medians (numeric) or 0 (cc_ flags), so this never raises on missing keys.
"""
import os
import joblib
import numpy as np
import pandas as pd
from preprocessing import _GENDER_MAP, _ARRIVAL_MAP, _PREV_MAP, _INS_MAP

_BUNDLE = None
_BUNDLE_PATH = os.path.join(os.path.dirname(__file__), "saved", "triage_model.pkl")

# Encode string categoricals exactly as training did (no-op if already numeric)
_CAT_ENCODERS = {
    "gender": (_GENDER_MAP, 0),
    "arrivalmode": (_ARRIVAL_MAP, 0),
    "previousdispo": (_PREV_MAP, 0),
    "insurance_status": (_INS_MAP, 3),
}

# Map common intake-form keys -> dataset feature names
_KEY_ALIASES = {
    "heart_rate": "triage_vital_hr",   "hr": "triage_vital_hr",
    "systolic": "triage_vital_sbp",    "sbp": "triage_vital_sbp",
    "diastolic": "triage_vital_dbp",   "dbp": "triage_vital_dbp",
    "spo2": "triage_vital_o2",         "o2": "triage_vital_o2",
    "resp_rate": "triage_vital_rr",    "rr": "triage_vital_rr",
    "temperature": "triage_vital_temp","temp": "triage_vital_temp",
    "arrival_mode": "arrivalmode",
}


def _load():
    global _BUNDLE
    if _BUNDLE is None:
        _BUNDLE = joblib.load(_BUNDLE_PATH)
    return _BUNDLE


def _build_row(payload, bundle):
    """Construct a single-row DataFrame matching the trained feature order."""
    feature_list = bundle["feature_list"]
    medians      = bundle["medians"]

    # Normalise incoming keys via aliases
    data = {}
    for k, v in payload.items():
        data[_KEY_ALIASES.get(k, k)] = v

    row = {}
    for feat in feature_list:
        if feat in data and data[feat] is not None:
            row[feat] = data[feat]
        elif feat in medians:
            row[feat] = medians[feat]
        else:
            row[feat] = 0

    # Encode any string categoricals to their numeric codes
    for col, (mapping, default) in _CAT_ENCODERS.items():
        if col in row and isinstance(row[col], str):
            row[col] = mapping.get(row[col], default)

    X = pd.DataFrame([row], columns=feature_list)
    X = X.apply(pd.to_numeric, errors="coerce").fillna(0).astype("float64")

    # Recompute engineered features from whatever vitals we have
    hr, sbp, dbp = X["triage_vital_hr"], X["triage_vital_sbp"], X["triage_vital_dbp"]
    o2, rr, temp = X["triage_vital_o2"], X["triage_vital_rr"], X["triage_vital_temp"]
    X["hr_sbp_ratio"]      = hr / (sbp + 1)
    X["pulse_pressure"]    = sbp - dbp
    X["map"]               = (sbp + 2 * dbp) / 3
    X["hr_o2_interaction"] = hr * o2
    X["high_hr"]   = (hr > 100).astype(int)
    X["high_temp"] = (temp > 38).astype(int)
    X["low_o2"]    = (o2 < 95).astype(int)
    X["high_rr"]   = (rr > 20).astype(int)
    cc_cols = [c for c in feature_list if c.startswith("cc_")]
    X["symptom_count"] = X[cc_cols].sum(axis=1)
    X["critical_symptoms"] = (
        X.get("cc_unresponsive", 0) + X.get("cc_chestpain", 0) +
        X.get("cc_shortnessofbreath", 0) + X.get("cc_trauma", 0)
    ).astype(int)

    return X[feature_list]


def predict_triage(payload: dict) -> dict:
    """Classify one patient. `payload` is a dict of intake values."""
    bundle = _load()
    model  = bundle["model"]

    X = _build_row(payload, bundle)
    proba = model.predict_proba(X)[0]
    cls   = int(np.argmax(proba))           # 0..4
    level = cls + 1                         # 1..5

    result = {
        "triage_level": level,
        "triage_label": bundle["labels"][cls],
        "confidence":   round(float(proba[cls]), 4),
        "los_hours":    float(bundle["los_by_level"].get(level, 3.0)),
    }

    # Binary high-acuity head (ESI 1-2 vs 3-5), if present in the bundle
    model_bin = bundle.get("model_binary")
    if model_bin is not None:
        thr = bundle.get("binary_threshold", 0.5)
        p_acute = float(model_bin.predict_proba(X)[0, 1])
        result["high_acuity"] = bool(p_acute >= thr)
        result["high_acuity_confidence"] = round(p_acute, 4)

    return result


if __name__ == "__main__":
    # Smoke test with a sick-looking patient
    demo = {
        "age": 67, "gender": 1, "arrival_mode": "Ambulance",
        "hr": 124, "sbp": 88, "dbp": 55, "spo2": 89, "rr": 26, "temp": 38.4,
        "cc_chestpain": 1, "cc_shortnessofbreath": 1,
    }
    print(predict_triage(demo))
