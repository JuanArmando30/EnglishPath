/**
 * Copia de seguridad en caliente de la base de datos SQLite.
 * Uso: npm run backup -w server  [-- carpeta_destino]
 */
import path from "node:path";
import fs from "node:fs";
import { backup } from "node:sqlite";
import { db } from "./database.js";
import { DATA_DIR } from "../config.js";

const dir = path.resolve(process.argv[2] ?? path.join(DATA_DIR, "backups"));
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `englishpath-${new Date().toISOString().replace(/[:.]/g, "-")}.db`);
await backup(db, file);
console.log(`Copia creada: ${file}`);
// Conserva solo las 14 copias más recientes
const old = fs.readdirSync(dir).filter((f) => f.startsWith("englishpath-") && f.endsWith(".db")).sort().slice(0, -14);
for (const f of old) fs.unlinkSync(path.join(dir, f));
