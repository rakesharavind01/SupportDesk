import mongoose from "mongoose";
import { config } from "./env.js";

export async function connectToDatabase() {
  await mongoose.connect(config.mongoUri);
}
