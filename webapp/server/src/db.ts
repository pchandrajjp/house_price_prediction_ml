import mongoose from "mongoose";
import { config } from "./config.js";

export async function connectDatabase(): Promise<void> {
  await mongoose.connect(config.mongodbUri);
  console.log("MongoDB connected");
}
