import "dotenv/config";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(here, "..");

const isProduction = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

/**
 * Carpeta local para datos de desarrollo (base de datos PGlite, secreto JWT, copias).
 * Vive FUERA del proyecto (y por tanto fuera de OneDrive) para que la sincronización
 * no corrompa archivos en uso. Windows: %LOCALAPPDATA%\EnglishPath. Otros: ~/.local/share/englishpath.
 */
export const LOCAL_DIR =
  process.env.ENGLISHPATH_HOME ||
  (process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "EnglishPath") : path.join(os.homedir(), ".local", "share", "englishpath"));

/** Carpeta antigua (versión SQLite). Solo se lee para migrar datos o reutilizar el secreto JWT existente. */
export const LEGACY_DATA_DIR = path.join(SERVER_ROOT, "data");

function loadJwtSecret(): string {
  const env = process.env.JWT_SECRET ?? "";
  if (env.length >= 32) return env;
  if (isProduction) throw new Error("JWT_SECRET es obligatorio en producción (mínimo 32 caracteres). Genera uno con: openssl rand -hex 48");
  if (isTest) return "test-secret-".padEnd(64, "x");
  for (const dir of [LOCAL_DIR, LEGACY_DATA_DIR]) {
    const file = path.join(dir, ".jwt-secret");
    if (fs.existsSync(file)) return fs.readFileSync(file, "utf8").trim();
  }
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  const secret = crypto.randomBytes(48).toString("hex");
  fs.writeFileSync(path.join(LOCAL_DIR, ".jwt-secret"), secret, { mode: 0o600 });
  return secret;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  isProduction,
  isTest,
  jwtSecret: loadJwtSecret(),
  /** Postgres (Neon u otro). Si está vacío se usa PGlite (Postgres embebido) en pgliteDir. */
  databaseUrl: process.env.DATABASE_URL ?? "",
  /** "memory://" para una base en memoria (pruebas). */
  pgliteDir: process.env.PGLITE_DIR || path.join(LOCAL_DIR, "pgdata"),
  /** Zona horaria por defecto para usuarios que aún no la han enviado desde el navegador. */
  defaultTimezone: process.env.DEFAULT_TIMEZONE || "America/Mexico_City",
  groqApiKey: process.env.GROQ_API_KEY ?? "",
  aiModel: process.env.AI_MODEL || "openai/gpt-oss-120b",
  aiEnabled: Boolean(process.env.GROQ_API_KEY),
  externalDictionary: (process.env.ENABLE_EXTERNAL_DICTIONARY ?? "true") !== "false",
  /** Secreto que Vercel Cron envía como "Authorization: Bearer <CRON_SECRET>". */
  cronSecret: process.env.CRON_SECRET ?? "",
  /** Envío automático de eventos a JACR tras cada registro (desactivado en pruebas). */
  autoDispatch: !isTest && process.env.INTEGRATION_AUTO_DISPATCH !== "false",
  clientDist: path.resolve(SERVER_ROOT, "../client/dist"),
};
