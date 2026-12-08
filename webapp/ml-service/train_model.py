from __future__ import annotations

import argparse
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import MinMaxScaler, OneHotEncoder


def preprocess(df: pd.DataFrame) -> pd.DataFrame:
    frame = df.copy()
    frame.drop_duplicates(inplace=True)

    if "Id" in frame.columns:
        frame.drop(columns=["Id"], inplace=True)

    if "SalePrice" not in frame.columns:
        raise ValueError("Dataset must include SalePrice column")

    imputer = SimpleImputer(strategy="mean")
    frame["SalePrice"] = imputer.fit_transform(frame[["SalePrice"]]).ravel()

    frame = frame.fillna(0)

    if "LotArea" in frame.columns:
        q1 = np.percentile(frame["LotArea"], 25, method="midpoint")
        q3 = np.percentile(frame["LotArea"], 75, method="midpoint")
        iqr = q3 - q1
        lower = q1 - 1.5 * iqr
        upper = q1 + 1.5 * iqr
        frame = frame[(frame["LotArea"] < upper) & (frame["LotArea"] > lower)]

    return frame.reset_index(drop=True)


def train(dataset_path: Path, model_dir: Path) -> dict[str, object]:
    raw = pd.read_csv(dataset_path)
    df = preprocess(raw)

    x = df.drop(columns=["SalePrice"]).copy()
    y = df["SalePrice"].copy()

    numeric_columns = x.select_dtypes(include=["number"]).columns.tolist()
    categorical_columns = x.select_dtypes(include=["object", "category"]).columns.tolist()

    numeric_frame = x[numeric_columns].copy() if numeric_columns else pd.DataFrame(index=x.index)

    encoder = None
    categorical_levels: dict[str, list[str]] = {}

    if categorical_columns:
        encoder = OneHotEncoder(sparse_output=False, handle_unknown="ignore")
        encoder.fit(x[categorical_columns])
        encoded = encoder.transform(x[categorical_columns])
        encoded_columns = encoder.get_feature_names_out(categorical_columns)
        encoded_frame = pd.DataFrame(encoded, columns=encoded_columns, index=x.index)

        for col in categorical_columns:
            categorical_levels[col] = sorted(x[col].astype(str).unique().tolist())
    else:
        encoded_frame = pd.DataFrame(index=x.index)

    transformed = pd.concat([numeric_frame, encoded_frame], axis=1)

    scaler = MinMaxScaler()
    transformed[:] = scaler.fit_transform(transformed)

    x_train, x_test, y_train, y_test = train_test_split(
        transformed, y, test_size=0.2, random_state=42
    )

    model = LinearRegression()
    model.fit(x_train, y_train)
    predictions = model.predict(x_test)
    mae = float(mean_absolute_error(y_test, predictions))

    model_dir.mkdir(parents=True, exist_ok=True)

    artifacts = {
        "model": model,
        "scaler": scaler,
        "encoder": encoder,
        "input_columns": x.columns.tolist(),
        "numeric_columns": numeric_columns,
        "categorical_columns": categorical_columns,
        "categorical_levels": categorical_levels,
        "transformed_columns": transformed.columns.tolist(),
    }

    joblib.dump(artifacts, model_dir / "artifacts.joblib")

    metrics = {
        "mae": mae,
        "rows_used": int(len(df)),
        "feature_count": int(len(x.columns)),
        "feature_names": x.columns.tolist(),
    }

    with open(model_dir / "metrics.json", "w", encoding="utf-8") as metrics_file:
        json.dump(metrics, metrics_file, indent=2)

    return metrics


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", required=True)
    parser.add_argument("--model-dir", required=True)
    args = parser.parse_args()

    result = train(Path(args.dataset), Path(args.model_dir))
    print(json.dumps(result))


if __name__ == "__main__":
    main()
