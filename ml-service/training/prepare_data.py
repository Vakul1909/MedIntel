from pathlib import Path
import sys
import urllib.request

import pandas as pd
from sklearn.datasets import load_breast_cancer

BASE = Path(__file__).resolve().parent.parent
DATA = BASE / "data"
DATA.mkdir(exist_ok=True)

PIMA_URL = "https://raw.githubusercontent.com/jbrownlee/Datasets/master/pima-indians-diabetes.data.csv"
PIMA_COLUMNS = [
    "Pregnancies", "Glucose", "BloodPressure", "SkinThickness",
    "Insulin", "BMI", "DiabetesPedigreeFunction", "Age", "Outcome",
]

CANCER_BASE = [
    "radius", "texture", "perimeter", "area", "smoothness",
    "compactness", "concavity", "concave points", "symmetry", "fractal_dimension",
]
CANCER_FEATURES = (
    [f"{b}_mean" for b in CANCER_BASE]
    + [f"{b}_se" for b in CANCER_BASE]
    + [f"{b}_worst" for b in CANCER_BASE]
)


def prepare_pima() -> Path:
    raw = DATA / "raw_pima.csv"
    if not raw.exists():
        print(f"Downloading Pima dataset from {PIMA_URL} ...")
        urllib.request.urlretrieve(PIMA_URL, raw)
    df = pd.read_csv(raw, header=None, names=PIMA_COLUMNS)
    assert df.shape == (768, 9), f"Unexpected Pima shape {df.shape}"
    out = DATA / "diabetes.csv"
    df.to_csv(out, index=False)
    print(f"Saved {out.name}: {df.shape[0]} rows x {df.shape[1]} columns")
    return out


def prepare_wdbc() -> Path:
    bunch = load_breast_cancer(as_frame=True)
    X = bunch.data.copy()
    assert len(X.columns) == 30
    X.columns = CANCER_FEATURES
    diagnosis = bunch.target.map({0: "M", 1: "B"})
    df = pd.concat([diagnosis.rename("diagnosis"), X], axis=1)
    assert df.shape == (569, 31), f"Unexpected WDBC shape {df.shape}"
    out = DATA / "breast_cancer.csv"
    df.to_csv(out, index=False)
    print(f"Saved {out.name}: {df.shape[0]} rows x {df.shape[1]} columns "
          f"(M={int((diagnosis == 'M').sum())}, B={int((diagnosis == 'B').sum())})")
    return out


if __name__ == "__main__":
    try:
        prepare_pima()
        prepare_wdbc()
    except Exception as exc:  
        print(f"Data preparation failed: {exc}", file=sys.stderr)
        sys.exit(1)
