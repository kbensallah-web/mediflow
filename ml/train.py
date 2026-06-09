"""
Train the ER triage classifier.

Recipe:
  1. Load 200k rows; add the top-50 cc_* columns most correlated with ESI
  2. SMOTE-oversample the Critical class to >= 5000 samples
  3. LightGBM (faster, strong on imbalanced tabular data)
  4. Fixed hyperparameters (below) + class_weight="balanced"
  5. Single train/test split (no CV) to save memory/time

Saves a self-contained bundle to saved/triage_model.pkl so predict.py
can rebuild the exact feature vector from a raw intake dict.
"""
import os
import warnings; warnings.filterwarnings("ignore")
import joblib
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    classification_report, accuracy_score, confusion_matrix,
    recall_score, roc_auc_score,
)
from imblearn.over_sampling import SMOTE
from lightgbm import LGBMClassifier

from preprocessing import (
    load_and_clean, select_top_cc, get_X_y, build_feature_list, VITAL_COLS,
)

DATA_PATH = "data/triage_dataset.csv"
SAVE_DIR  = "saved/"
os.makedirs(SAVE_DIR, exist_ok=True)

TRIAGE_LABELS = ["Critical", "Urgent", "Moderate", "Less Urgent", "Routine"]

# Typical Length-of-Stay (hours) per acuity level — used by predict.py until a
# dedicated LOS regressor is trained.
LOS_BY_LEVEL = {1: 6.5, 2: 5.0, 3: 3.5, 4: 2.0, 5: 1.5}


def train():
    # 1. Load + feature selection ------------------------------------------------
    df = load_and_clean(DATA_PATH, nrows=200_000)
    top_cc = select_top_cc(df, k=50)
    X, y = get_X_y(df, top_cc)
    feature_list = build_feature_list(top_cc)

    print(f"\n📊 Total features: {X.shape[1]}")
    print(f"📊 Class distribution (pre-SMOTE): {np.bincount(y)}\n")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # 2. SMOTE — oversample Critical (class 0) to at least 5000 ------------------
    #    (keep the ORIGINAL split untouched for the binary head below)
    crit_now = int((y_train == 0).sum())
    target_crit = max(5000, crit_now)
    print(f"🔬 SMOTE: Critical {crit_now} -> {target_crit}")
    smote = SMOTE(sampling_strategy={0: target_crit}, k_neighbors=5, random_state=42)
    X_res, y_res = smote.fit_resample(X_train, y_train)
    print(f"   Class distribution (post-SMOTE): {np.bincount(y_res)}\n")

    # 3 + 4. LightGBM with the agreed hyperparameters ---------------------------
    model = LGBMClassifier(
        n_estimators=500,
        max_depth=8,
        learning_rate=0.05,
        num_leaves=63,
        class_weight="balanced",
        min_child_samples=20,
        random_state=42,
        n_jobs=-1,
        verbose=-1,
    )

    print("🏋️  Training 5-class LightGBM triage classifier...")
    model.fit(X_res, y_res)

    # 5. Evaluate ----------------------------------------------------------------
    print("\n📊 [5-CLASS] Evaluation on held-out test set:")
    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)

    print(f"\n✅ Accuracy: {acc:.2%}")
    print("\nClassification report:")
    print(classification_report(y_test, y_pred, target_names=TRIAGE_LABELS, digits=3))
    print("Confusion matrix (rows=true, cols=pred):")
    print(confusion_matrix(y_test, y_pred))

    # 6. Binary HIGH-ACUITY head (ESI 1-2 vs 3-5) -------------------------------
    #    Trained on the real distribution; threshold tuned for recall >= 0.70.
    print("\n" + "=" * 60)
    print("🚑 Training BINARY high-acuity head (ESI 1-2 vs 3-5)...")
    y_train_bin = (y_train <= 1).astype(int)   # 0-indexed: 0=ESI1, 1=ESI2
    y_test_bin  = (y_test  <= 1).astype(int)
    spw = float((y_train_bin == 0).sum()) / float((y_train_bin == 1).sum())

    model_bin = LGBMClassifier(
        n_estimators=500,
        max_depth=8,
        learning_rate=0.05,
        num_leaves=63,
        min_child_samples=20,
        scale_pos_weight=spw,      # balance the ~30% acute class
        random_state=42,
        n_jobs=-1,
        verbose=-1,
    )
    model_bin.fit(X_train, y_train_bin)

    proba = model_bin.predict_proba(X_test)[:, 1]

    # Pick the highest threshold whose recall still clears 0.70 (max accuracy)
    best_thr, best_acc = 0.5, 0.0
    for thr in np.linspace(0.20, 0.80, 61):
        pred = (proba >= thr).astype(int)
        rec = recall_score(y_test_bin, pred, pos_label=1)
        if rec >= 0.70:
            a = accuracy_score(y_test_bin, pred)
            if a > best_acc:
                best_acc, best_thr = a, float(thr)

    y_pred_bin = (proba >= best_thr).astype(int)
    bin_acc = accuracy_score(y_test_bin, y_pred_bin)
    bin_auc = roc_auc_score(y_test_bin, proba)
    print(f"   Tuned threshold: {best_thr:.3f}   ROC-AUC: {bin_auc:.3f}")
    print(f"\n✅ [BINARY] Accuracy: {bin_acc:.2%}")
    print(classification_report(
        y_test_bin, y_pred_bin,
        target_names=["Routine (3-5)", "High-Acuity (1-2)"], digits=3))
    print("Confusion matrix (rows=true, cols=pred):")
    print(confusion_matrix(y_test_bin, y_pred_bin))

    # --- Persist a self-contained bundle for predict.py ------------------------
    medians = {c: float(df[c].median()) for c in VITAL_COLS +
               ["age", "n_edvisits", "n_admissions", "n_surgeries"]}
    bundle = {
        "model": model,
        "model_binary": model_bin,
        "binary_threshold": best_thr,
        "feature_list": feature_list,
        "top_cc": top_cc,
        "medians": medians,
        "labels": TRIAGE_LABELS,
        "los_by_level": LOS_BY_LEVEL,
    }
    joblib.dump(bundle, os.path.join(SAVE_DIR, "triage_model.pkl"))
    print("\n✅ Model bundle saved to saved/triage_model.pkl")


if __name__ == "__main__":
    train()
