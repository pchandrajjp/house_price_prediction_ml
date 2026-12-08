from __future__ import annotations

import argparse
import json
from pathlib import Path

import joblib
import pandas as pd


def prepare_input(records: list[dict[str, object]], artifacts: dict[str, object]) -> pd.DataFrame:
    frame = pd.DataFrame(records).copy()

    input_columns = artifacts["input_columns"]
    numeric_columns = artifacts["numeric_columns"]
    categorical_columns = artifacts["categorical_columns"]
    transformed_columns = artifacts["transformed_columns"]

    for col in input_columns:
        if col not in frame.columns:
            frame[col] = 0

    frame = frame[input_columns]

    numeric_frame = pd.DataFrame(index=frame.index)
    for col in numeric_columns:
        numeric_frame[col] = pd.to_numeric(frame[col], errors="coerce").fillna(0)

    encoder = artifacts["encoder"]
    if categorical_columns:
        for col in categorical_columns:
            frame[col] = frame[col].astype(str)

        encoded = encoder.transform(frame[categorical_columns])
        encoded_columns = encoder.get_feature_names_out(categorical_columns)
        encoded_frame = pd.DataFrame(encoded, columns=encoded_columns, index=frame.index)
    else:
        encoded_frame = pd.DataFrame(index=frame.index)

    transformed = pd.concat([numeric_frame, encoded_frame], axis=1)

    for col in transformed_columns:
        if col not in transformed.columns:
            transformed[col] = 0

    transformed = transformed[transformed_columns]

    scaler = artifacts["scaler"]
    transformed[:] = scaler.transform(transformed)
    return transformed


def predict(model_dir: Path, input_json: Path) -> list[float]:
    artifacts = joblib.load(model_dir / "artifacts.joblib")

    with open(input_json, "r", encoding="utf-8") as input_file:
        records = json.load(input_file)

    transformed = prepare_input(records, artifacts)
    model = artifacts["model"]
    predictions = model.predict(transformed)
    return [float(value) for value in predictions.tolist()]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--model-dir", required=True)
    parser.add_argument("--input-json", required=True)
    args = parser.parse_args()

    preds = predict(Path(args.model_dir), Path(args.input_json))
    print(json.dumps({"predictions": preds}))


if __name__ == "__main__":
    main()
