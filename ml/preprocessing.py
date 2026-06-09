"""
Preprocessing for the ER triage classifier.

Pipeline (per agreed recipe):
  - load base vitals/utilisation features + ALL cc_* chief-complaint columns
  - clean the ESI target (1..5 -> 0..4)
  - encode the handful of string categoricals
  - impute (vitals/labs -> median, cc_ -> 0) so SMOTE has no NaNs
  - select the top-50 cc_* columns most correlated with ESI
"""
import os
import pandas as pd
import numpy as np

# --- Base (triage-time) features ------------------------------------------------
BASE_FEATURES = [
    "age",
    "gender",
    "arrivalmode",
    "triage_vital_hr",
    "triage_vital_sbp",
    "triage_vital_dbp",
    "triage_vital_o2",
    "triage_vital_rr",
    "triage_vital_temp",
    "previousdispo",
    "insurance_status",
    "n_edvisits",
    "n_admissions",
    "n_surgeries",
]

VITAL_COLS = [
    "triage_vital_hr", "triage_vital_sbp", "triage_vital_dbp",
    "triage_vital_o2", "triage_vital_rr", "triage_vital_temp",
]

TARGET = "esi"  # Emergency Severity Index: 1=Critical ... 5=Routine

# Encoders for the string categoricals
_GENDER_MAP  = {"Male": 0, "M": 0, "male": 0, "Female": 1, "F": 1, "female": 1}
_ARRIVAL_MAP = {"Walk-In": 0, "Walk-in": 0, "WALK IN": 0, "walkin": 0,
                "Ambulance": 1, "AMBULANCE": 1, "Transfer": 2, "TRANSFER": 2}
_PREV_MAP    = {"No previous dispo": 0, "Discharge": 1, "Admit": 2,
                "Transfer to Another Facility": 3, "AMA": 4}
_INS_MAP     = {"Commercial": 0, "Medicare": 1, "Medicaid": 2, "Other": 3}


def _resolve(path):
    if os.path.exists(path):
        return path
    return os.path.join(os.path.dirname(__file__), path)


def get_all_cc_columns(path):
    """Read only the CSV header and return every cc_* column name."""
    header = pd.read_csv(_resolve(path), nrows=0)
    return [c for c in header.columns if c.startswith("cc_")]


def load_and_clean(path, nrows=200_000):
    """Load base + all cc_ + target, clean, encode, impute. Returns a DataFrame."""
    print(f"📦 Loading dataset (nrows={nrows or 'all'})...")
    cc_all = get_all_cc_columns(path)
    usecols = BASE_FEATURES + cc_all + [TARGET]

    df = pd.read_csv(_resolve(path), nrows=nrows, usecols=usecols)
    print(f"   Loaded shape: {df.shape}  ({len(cc_all)} cc_ columns)")

    # --- Target ---
    df = df.dropna(subset=[TARGET])
    df = df[df[TARGET].isin([1, 2, 3, 4, 5])]
    df[TARGET] = df[TARGET].astype(int) - 1

    # --- Encode string categoricals ---
    df["gender"]        = df["gender"].map(_GENDER_MAP).fillna(0)
    df["arrivalmode"]   = df["arrivalmode"].map(_ARRIVAL_MAP).fillna(0)
    df["previousdispo"] = df["previousdispo"].map(_PREV_MAP).fillna(0)
    df["insurance_status"] = df["insurance_status"].map(_INS_MAP).fillna(3)

    # --- Impute vitals + utilisation (median) ---
    for col in VITAL_COLS + ["n_edvisits", "n_admissions", "n_surgeries", "age"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")
        df[col] = df[col].fillna(df[col].median())

    # --- cc_ columns: binary, fill 0 ---
    for col in cc_all:
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0).astype("int8")

    print(f"   Clean shape: {df.shape}")
    print(f"   ESI distribution:\n{df[TARGET].value_counts().sort_index().to_string()}\n")
    return df


def select_top_cc(df, k=50):
    """Return the k cc_* columns with the highest |correlation| to the ESI target."""
    cc_cols = [c for c in df.columns if c.startswith("cc_")]
    corr = df[cc_cols].corrwith(df[TARGET]).abs().sort_values(ascending=False)
    top = corr.head(k).index.tolist()
    print(f"🔎 Selected top {k} cc_ columns by |corr| with ESI")
    print("   Strongest 10:", [f'{c}={corr[c]:.3f}' for c in top[:10]])
    return top


def add_engineered(X):
    """Vital-sign ratios / abnormality flags / symptom aggregates."""
    X = X.copy()
    X["hr_sbp_ratio"]      = X["triage_vital_hr"] / (X["triage_vital_sbp"] + 1)
    X["pulse_pressure"]    = X["triage_vital_sbp"] - X["triage_vital_dbp"]
    X["map"]               = (X["triage_vital_sbp"] + 2 * X["triage_vital_dbp"]) / 3
    X["hr_o2_interaction"] = X["triage_vital_hr"] * X["triage_vital_o2"]
    X["high_hr"]   = (X["triage_vital_hr"] > 100).astype(int)
    X["high_temp"] = (X["triage_vital_temp"] > 38).astype(int)
    X["low_o2"]    = (X["triage_vital_o2"] < 95).astype(int)
    X["high_rr"]   = (X["triage_vital_rr"] > 20).astype(int)

    cc_in = [c for c in X.columns if c.startswith("cc_")]
    X["symptom_count"] = X[cc_in].sum(axis=1)
    X["critical_symptoms"] = (
        X.get("cc_unresponsive", 0) + X.get("cc_chestpain", 0) +
        X.get("cc_shortnessofbreath", 0) + X.get("cc_trauma", 0)
    ).astype(int)
    return X


def build_feature_list(top_cc):
    """The exact ordered feature columns the model is trained on."""
    engineered = ["hr_sbp_ratio", "pulse_pressure", "map", "hr_o2_interaction",
                  "high_hr", "high_temp", "low_o2", "high_rr",
                  "symptom_count", "critical_symptoms"]
    return BASE_FEATURES + top_cc + engineered


def get_X_y(df, top_cc):
    """Return (X, y) using base + top_cc + engineered features."""
    X = add_engineered(df[BASE_FEATURES + top_cc].copy())
    feature_list = build_feature_list(top_cc)
    X = X[feature_list]
    y = df[TARGET].values
    return X, y
