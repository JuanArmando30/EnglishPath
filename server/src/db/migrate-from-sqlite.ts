/**
 * Copia los datos de la versión anterior (SQLite) a Postgres.
 *
 * Uso:
 *   npm run migrate:sqlite -w server                     → PGlite local (desarrollo)
 *   DATABASE_URL=postgres://… npm run migrate:sqlite -w server   → Neon (producción)
 *   Opcional: SQLITE_PATH=/ruta/englishpath.db (por defecto server/data/englishpath.db)
 *             -- --force   para copiar aunque el destino ya tenga usuarios
 *
 * - Conserva los ids originales y reinicia los contadores de identidad.
 * - Convierte las fechas de SQLite ("YYYY-MM-DD HH:MM:SS", en UTC) a timestamptz.
 * - Todo ocurre en una transacción: si algo falla, el destino queda como estaba.
 * - La base SQLite se abre en solo lectura y no se modifica.
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { db, tx, closeDb } from "./database.js";
import { LEGACY_DATA_DIR, config } from "../config.js";

const source = path.resolve(process.env.SQLITE_PATH || path.join(LEGACY_DATA_DIR, "englishpath.db"));
const force = process.argv.includes("--force");

// Orden respetando las claves foráneas
const TABLES = [
  "users", "profiles", "attempts", "mastery_evidence", "mastery", "vocab_cards", "error_log", "writing_submissions",
  "speaking_recordings", "tutor_conversations", "tutor_messages", "exam_sessions", "evaluations", "certificates",
  "level_history", "custom_exercises",
];
const TIMESTAMP_COLS = new Set(["created_at", "updated_at", "due_at", "last_reviewed", "started_at", "completed_at"]);
const sqliteTs = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/;

if (!fs.existsSync(source)) {
  console.error(`No se encontró la base SQLite en ${source}. Indica otra ruta con SQLITE_PATH.`);
  process.exit(1);
}
console.log(`Origen:  ${source}`);
console.log(`Destino: ${config.databaseUrl ? "Postgres (DATABASE_URL)" : `PGlite en ${config.pgliteDir}`}`);

const sqlite = new DatabaseSync(source, { readOnly: true });
const existing = (await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM users"))!.n;
if (existing > 0 && !force) {
  console.error(`El destino ya tiene ${existing} usuario(s). Usa -- --force si de verdad quieres añadir los datos.`);
  await closeDb();
  process.exit(1);
}

const sqliteTables = new Set((sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]).map((r) => r.name));
const summary: Record<string, number> = {};

await tx(async () => {
  for (const table of TABLES) {
    if (!sqliteTables.has(table)) continue;
    const targetCols = new Set((await db.all<{ column_name: string }>("SELECT column_name FROM information_schema.columns WHERE table_name=?", table)).map((r) => r.column_name));
    const rows = sqlite.prepare(`SELECT * FROM ${table}`).all() as Record<string, unknown>[];
    for (const row of rows) {
      const cols = Object.keys(row).filter((c) => targetCols.has(c));
      const vals = cols.map((c) => {
        const v = row[c];
        if (TIMESTAMP_COLS.has(c) && typeof v === "string" && sqliteTs.test(v)) return `${v.replace(" ", "T")}Z`;
        if (v instanceof Uint8Array) return Buffer.from(v);
        return v as string | number | null;
      });
      await db.run(`INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`, ...vals);
    }
    summary[table] = rows.length;
    // Reinicia el contador de ids para que los nuevos registros continúen después de los copiados
    if (targetCols.has("id"))
      await db.run(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1), (SELECT MAX(id) FROM ${table}) IS NOT NULL)`);
  }
});

sqlite.close();
await closeDb();
console.log("Migración completada:");
for (const [t, n] of Object.entries(summary)) console.log(`  ${t.padEnd(22)} ${n}`);
console.log("La zona horaria de cada usuario se tomará de su navegador al iniciar sesión.");
