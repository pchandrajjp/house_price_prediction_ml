import { Router } from "express";
import multer from "multer";
import path from "node:path";

import { config } from "../config.js";
import {
  batchPredictionHandler,
  historyHandler,
  singlePredictionHandler,
  trainModelHandler
} from "../controllers/mlController.js";

const upload = multer({
  dest: path.resolve(config.uploadsDir)
});

export const mlRouter = Router();

mlRouter.post("/train", upload.single("dataset"), trainModelHandler);
mlRouter.post("/predict", singlePredictionHandler);
mlRouter.post("/predict-batch", upload.single("dataset"), batchPredictionHandler);
mlRouter.get("/history", historyHandler);
