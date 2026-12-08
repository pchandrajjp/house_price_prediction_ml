import cors from "cors";
import express from "express";
import fs from "node:fs";

import { config } from "./config.js";
import { connectDatabase } from "./db.js";
import { mlRouter } from "./routes/mlRoutes.js";

async function bootstrap(): Promise<void> {
  fs.mkdirSync(config.uploadsDir, { recursive: true });
  fs.mkdirSync(config.modelDir, { recursive: true });

  await connectDatabase();

  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, message: "House Price API running" });
  });

  app.use("/api/ml", mlRouter);

  app.listen(config.port, () => {
    console.log(`Server listening on http://localhost:${config.port}`);
  });
}

bootstrap().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
