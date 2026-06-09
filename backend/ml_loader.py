"""
Bridge to the ML module at ../ml WITHOUT modifying anything inside ml/.

ml/predict.py uses bare imports (`from preprocessing import ...`), so it must be
imported with the ml/ directory on sys.path. We insert it here, import the
module by its top-level name, optionally redirect the model path from
ML_MODEL_PATH, and expose a clean `predict_triage` + `warmup`.
"""
import os
import sys

from .config import settings

_ML_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "ml"))
if _ML_DIR not in sys.path:
    sys.path.insert(0, _ML_DIR)

import predict as _ml_predict  # noqa: E402  (resolved via _ML_DIR on sys.path)

# Redirect the bundle path if ML_MODEL_PATH is configured (no edit to ml/)
if settings.ML_MODEL_PATH:
    _ml_predict._BUNDLE_PATH = settings.ml_model_path

predict_triage = _ml_predict.predict_triage


def warmup() -> None:
    """Force the joblib bundle to load once (called from FastAPI lifespan)."""
    _ml_predict._load()


def model_path() -> str:
    return getattr(_ml_predict, "_BUNDLE_PATH", settings.ml_model_path)
