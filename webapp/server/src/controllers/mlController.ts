import type { Request, Response } from "express";
import fs from "node:fs";
import path from "node:path";

import { config } from "../config.js";
import { PredictionModel } from "../models/Prediction.js";
import { TrainingRunModel } from "../models/TrainingRun.js";
import { predictFromRecords, trainFromCsv } from "../services/mlRunner.js";

export async function trainModelHandler(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ message: "Please upload a training CSV file." });
    return;
  }

  try {
    const result = await trainFromCsv(req.file.path);

    await TrainingRunModel.create({
      rowsUsed: result.rows_used,
      featureCount: result.feature_count,
      mae: result.mae
    });

    res.json({
      message: "Model trained successfully",
      metrics: {
        mae: result.mae,
        rowsUsed: result.rows_used,
        featureCount: result.feature_count
      },
      featureNames: result.feature_names
    });
  } catch (error) {
    res.status(500).json({ message: "Training failed", error: String(error) });
  } finally {
    fs.unlink(req.file.path, () => undefined);
  }
}

export async function singlePredictionHandler(req: Request, res: Response): Promise<void> {
  const input = req.body?.input;

  if (!input || typeof input !== "object") {
    res.status(400).json({ message: "Body must include an 'input' object." });
    return;
  }

  const artifactsPath = path.join(config.modelDir, "artifacts.joblib");
  if (!fs.existsSync(artifactsPath)) {
    const defaultDatasetPath = path.join(config.mlServiceDir, "default_training_data.csv");

    if (!fs.existsSync(defaultDatasetPath)) {
      res.status(400).json({
        message: "Model is not ready for prediction.",
        error: "Default training dataset is missing. Please contact support."
      });
      return;
    }

    try {
      await trainFromCsv(defaultDatasetPath);
    } catch (error) {
      res.status(500).json({
        message: "Auto-training failed.",
        error: String(error)
      });
      return;
    }
  }

  try {
    const predictions = await predictFromRecords([input as Record<string, unknown>]);
    const predictedPrice = predictions[0];

    await PredictionModel.create({ input, predictedPrice });

    res.json({ predictedPrice });
  } catch (error) {
    res.status(500).json({ message: "Prediction failed", error: String(error) });
  }
}

export async function batchPredictionHandler(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ message: "Please upload a CSV file." });
    return;
  }

  try {
    const csvRaw = fs.readFileSync(req.file.path, "utf-8");
    const lines = csvRaw.split(/\r?\n/).filter((line: string) => line.trim().length > 0);

    if (lines.length < 2) {
      res.status(400).json({ message: "CSV must include header and at least one data row." });
      return;
    }

    const headers = lines[0].split(",").map((value: string) => value.trim());

    const records = lines.slice(1).map((line: string) => {
      const values = line.split(",");
      const row: Record<string, unknown> = {};

      headers.forEach((header: string, index: number) => {
        row[header] = values[index] ?? "";
      });

      return row;
    });

    const predictions = await predictFromRecords(records);

    const responseRows = records.map((record: Record<string, unknown>, index: number) => ({
      ...record,
      PredictedSalePrice: predictions[index]
    }));

    res.json({ total: responseRows.length, rows: responseRows });
  } catch (error) {
    res.status(500).json({ message: "Batch prediction failed", error: String(error) });
  } finally {
    fs.unlink(req.file.path, () => undefined);
  }
}

export async function historyHandler(_req: Request, res: Response): Promise<void> {
  const [predictions, trainings] = await Promise.all([
    PredictionModel.find().sort({ createdAt: -1 }).limit(20).lean(),
    TrainingRunModel.find().sort({ createdAt: -1 }).limit(10).lean()
  ]);

  res.json({ predictions, trainings });
}
