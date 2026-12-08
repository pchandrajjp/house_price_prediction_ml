import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { config } from "../config.js";

export interface TrainResult {
  mae: number;
  rows_used: number;
  feature_count: number;
  feature_names: string[];
}

function runPython(scriptName: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(config.mlServiceDir, scriptName);
    const child = spawn(config.pythonExecutable, [scriptPath, ...args], {
      cwd: config.mlServiceDir,
      shell: false
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on("close", (code: number | null) => {
      if (code === 0) {
        resolve(stdout.trim());
      } else {
        reject(new Error(stderr || `Python process exited with code ${code}`));
      }
    });
  });
}

export async function trainFromCsv(datasetPath: string): Promise<TrainResult> {
  const output = await runPython("train_model.py", [
    "--dataset",
    datasetPath,
    "--model-dir",
    config.modelDir
  ]);

  return JSON.parse(output) as TrainResult;
}

export async function predictFromRecords(records: Record<string, unknown>[]): Promise<number[]> {
  const requestPath = path.join(config.uploadsDir, `predict-${Date.now()}.json`);
  fs.writeFileSync(requestPath, JSON.stringify(records), "utf-8");

  try {
    const output = await runPython("predict_model.py", [
      "--model-dir",
      config.modelDir,
      "--input-json",
      requestPath
    ]);

    const parsed = JSON.parse(output) as { predictions: number[] };
    return parsed.predictions;
  } finally {
    fs.unlink(requestPath, () => undefined);
  }
}
