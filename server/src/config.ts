import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(here, "..");
export const DATA_DIR = path.join(SERVER_ROOT, "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

function loadJwtSecret(): string {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32) return process.env.JWT_SECRET;
  const file = path.join(DATA_DIR, ".jwt-secret");
  if (fs.existsSync(file)) return fs.readFileSync(file, "utf8").trim();
  const secret = crypto.randomBytes(48).toString("hex");
  fs.writeFileSync(file, secret, { mode: 0o600 });
  return secret;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  isProduction: process.env.NODE_ENV === "production",
  jwtSecret: loadJwtSecret(),
  databasePath: path.resolve(SERVER_ROOT, process.env.DATABASE_PATH ?? "./data/englishpath.db"),
  groqApiKey: process.env.GROQ_API_KEY ?? "",
  aiModel: process.env.AI_MODEL || "openai/gpt-oss-120b",
  aiEnabled: Boolean(process.env.GROQ_API_KEY),
  externalDictionary: (process.env.ENABLE_EXTERNAL_DICTIONARY ?? "true") !== "false",
  clientDist: path.resolve(SERVER_ROOT, "../client/dist"),
};
