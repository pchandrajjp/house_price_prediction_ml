import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

dotenv.config();

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);
const serverRoot = path.resolve(currentDir, "..");

export const config = {
  port: Number(process.env.PORT ?? 5000),
  mongodbUri: process.env.MONGODB_URI ?? "mongodb://localhost:27017/aiagent",
  pythonExecutable: process.env.PYTHON_EXECUTABLE ?? "python",
  mlServiceDir: path.resolve(serverRoot, process.env.ML_SERVICE_DIR ?? "../ml-service"),
  uploadsDir: path.resolve(serverRoot, "uploads"),
  modelDir: path.resolve(serverRoot, "models")
};
