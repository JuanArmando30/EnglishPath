/**
 * Copia de seguridad portátil: exporta todas las tablas a un archivo JSON.
 * Funciona igual con PGlite (desarrollo) y con Neon (producción, usando DATABASE_URL).
 * Uso: npm run backup -w server  [-- carpeta_destino]
 *
 * En producción se recomienda además el respaldo nativo de Neon y el workflow de
 * GitHub Actions descrito en docs/DEPLOY.md (pg_dump diario).
 */
import path from "node:path";
import fs from "node:fs";
import { db, closeDb } from "./database.js";
import { LOCAL_DIR } from "../config.js";

const TABLES = [
  "users", "profiles", "attempts", "mastery_evidence", "mastery", "vocab_cards", "error_log", "writing_submissions",
  "speaking_recordings", "tutor_conversations", "tutor_messages", "exam_sessions", "evaluations", "certificates",
  "level_history", "custom_exercises", "integration_links",
];

const dir = path.resolve(process.argv[2] ?? path.join(LOCAL_DIR, "backups"));
fs.mkdirSync(dir, { recursive: true });
const out: Record<string, unknown[]> = {};
for (const t of TABLES) {
  const rows = await db.all(`SELECT * FROM ${t}`);
  // Los audios se guardan en base64 para que el archivo sea JSON válido
  out[t] = rows.map((r) => (r.audio ? { ...r, audio: Buffer.from(r.audio as Uint8Array).toString("base64") } : r));
}
const file = path.join(dir, `englishpath-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
fs.writeFileSync(file, JSON.stringify({ version: 1, createdAt: new Date().toISOString(), tables: out }));
console.log(`Copia creada: ${file}`);
// Conserva solo las 14 copias más recientes
const old = fs.readdirSync(dir).filter((f) => f.startsWith("englishpath-") && f.endsWith(".json")).sort().slice(0, -14);
for (const f of old) fs.unlinkSync(path.join(dir, f));
await closeDb();
