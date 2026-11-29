import { DatabaseSync } from "node:sqlite";
import { config } from "../config.js";

/**
 * SQLite (módulo nativo node:sqlite, sin dependencias nativas que compilar).
 * Las migraciones son incrementales y se registran en la tabla schema_migrations.
 */
const MIGRATIONS: string[] = [
  /* 1: esquema inicial */ `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    goals TEXT NOT NULL DEFAULT '[]',          -- JSON array
    interests TEXT NOT NULL DEFAULT '[]',      -- JSON array
    daily_minutes INTEGER NOT NULL DEFAULT 20,
    preferred_accent TEXT NOT NULL DEFAULT 'en-US',
    placement_done INTEGER NOT NULL DEFAULT 0,
    overall_level TEXT NOT NULL DEFAULT 'A1',
    reading_level TEXT NOT NULL DEFAULT 'A1',
    listening_level TEXT NOT NULL DEFAULT 'A1',
    writing_level TEXT NOT NULL DEFAULT 'A1',
    speaking_level TEXT NOT NULL DEFAULT 'A1',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Cada actividad realizada (lección, ejercicio, evaluación)
  CREATE TABLE attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    module TEXT NOT NULL,          -- reading | listening | writing | speaking | grammar | vocabulary | evaluation
    skill TEXT NOT NULL,           -- reading | listening | writing | speaking | grammar | vocabulary
    content_id TEXT NOT NULL,
    level TEXT NOT NULL,
    score REAL,                    -- 0..100 (NULL = no evaluable)
    correct INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL DEFAULT 0,
    duration_sec INTEGER NOT NULL DEFAULT 0,
    is_assessment INTEGER NOT NULL DEFAULT 0,
    details TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_attempts_user ON attempts(user_id, created_at);
  CREATE INDEX idx_attempts_skill ON attempts(user_id, skill, level);

  -- Evidencias de dominio para cada conocimiento (tema gramatical o competencia)
  CREATE TABLE mastery_evidence (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL,       -- grammar | competency
    item_id TEXT NOT NULL,
    score REAL NOT NULL,
    source TEXT NOT NULL,          -- practice | assessment
    attempt_id INTEGER REFERENCES attempts(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_evidence ON mastery_evidence(user_id, item_type, item_id, created_at);

  CREATE TABLE mastery (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL,
    item_id TEXT NOT NULL,
    status TEXT NOT NULL,          -- to_learn | developing | mastered
    evidence_count INTEGER NOT NULL,
    recent_avg REAL NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, item_type, item_id)
  );

  -- Repetición espaciada (SM-2) para vocabulario
  CREATE TABLE vocab_cards (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    word_id TEXT NOT NULL,
    ease REAL NOT NULL DEFAULT 2.5,
    interval_days REAL NOT NULL DEFAULT 0,
    repetitions INTEGER NOT NULL DEFAULT 0,
    lapses INTEGER NOT NULL DEFAULT 0,
    review_count INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    due_at TEXT NOT NULL DEFAULT (datetime('now')),
    last_reviewed TEXT,
    PRIMARY KEY (user_id, word_id)
  );

  -- Registro de errores para detectar errores recurrentes
  CREATE TABLE error_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill TEXT NOT NULL,
    category TEXT NOT NULL,
    grammar_topic TEXT,
    original TEXT,
    correction TEXT,
    explanation TEXT,
    attempt_id INTEGER REFERENCES attempts(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_errors ON error_log(user_id, category);

  CREATE TABLE writing_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    prompt_id TEXT NOT NULL,
    text TEXT NOT NULL,
    feedback TEXT,
    score REAL,
    attempt_id INTEGER REFERENCES attempts(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE speaking_recordings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exercise_id TEXT NOT NULL,
    target_text TEXT,
    transcript TEXT,
    audio BLOB,
    audio_mime TEXT,
    metrics TEXT NOT NULL DEFAULT '{}',
    feedback TEXT,
    attempt_id INTEGER REFERENCES attempts(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_recordings ON speaking_recordings(user_id, exercise_id);

  CREATE TABLE tutor_conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    mode TEXT NOT NULL DEFAULT 'tutor',  -- tutor | roleplay:<scenarioId>
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE tutor_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id INTEGER NOT NULL REFERENCES tutor_conversations(id) ON DELETE CASCADE,
    role TEXT NOT NULL,            -- user | assistant
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Exámenes generados (las respuestas correctas nunca se envían al cliente)
  CREATE TABLE exam_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,            -- placement | diagnostic | progress | level
    level TEXT,
    spec TEXT NOT NULL,            -- JSON
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at TEXT
  );

  CREATE TABLE evaluations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id INTEGER REFERENCES exam_sessions(id) ON DELETE SET NULL,
    type TEXT NOT NULL,            -- placement | diagnostic | progress | level | unit
    level TEXT,
    score REAL,
    section_scores TEXT NOT NULL DEFAULT '{}',
    passed INTEGER,
    report TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_evaluations ON evaluations(user_id, type, created_at);

  CREATE TABLE certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    level TEXT NOT NULL,
    evaluation_id INTEGER NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    code TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE level_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill TEXT NOT NULL,           -- overall | reading | listening | writing | speaking
    level TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Ejercicios personalizados generados a partir de errores recurrentes
  CREATE TABLE custom_exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    payload TEXT NOT NULL,         -- JSON con preguntas
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  `,
];

export const db = new DatabaseSync(config.databasePath);
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

function migrate() {
  db.exec("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')))");
  const row = db.prepare("SELECT MAX(version) AS v FROM schema_migrations").get() as { v: number | null };
  const current = row.v ?? 0;
  for (let i = current; i < MIGRATIONS.length; i++) {
    db.exec("BEGIN");
    try {
      db.exec(MIGRATIONS[i]);
      db.prepare("INSERT INTO schema_migrations (version) VALUES (?)").run(i + 1);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
}
migrate();

export function tx<T>(fn: () => T): T {
  db.exec("BEGIN");
  try {
    const r = fn();
    db.exec("COMMIT");
    return r;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function json<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
