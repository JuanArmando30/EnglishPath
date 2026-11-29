import type { Options, Store, ClientRateLimitInfo } from "express-rate-limit";
import { db } from "../db/database.js";

/**
 * Almacén de express-rate-limit sobre Postgres. En un hosting serverless cada instancia tiene
 * su propia memoria, así que un contador en memoria no limitaría nada: se comparte en la base.
 */
export class PostgresRateLimitStore implements Store {
  windowMs = 60_000;
  localKeys = false;
  constructor(public prefix: string) {}

  init(options: Options) {
    this.windowMs = options.windowMs;
  }

  private key(k: string) {
    return `${this.prefix}:${k}`;
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const r = (await db.get<{ hits: number; reset_at: string }>(
      `INSERT INTO rate_limits (key, hits, reset_at) VALUES (?, 1, now() + make_interval(secs => ?))
       ON CONFLICT (key) DO UPDATE SET
         hits = CASE WHEN rate_limits.reset_at <= now() THEN 1 ELSE rate_limits.hits + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= now() THEN excluded.reset_at ELSE rate_limits.reset_at END
       RETURNING hits, reset_at`,
      this.key(key), this.windowMs / 1000,
    ))!;
    return { totalHits: r.hits, resetTime: new Date(r.reset_at) };
  }

  async decrement(key: string) {
    await db.run("UPDATE rate_limits SET hits = GREATEST(0, hits - 1) WHERE key=?", this.key(key));
  }

  async resetKey(key: string) {
    await db.run("DELETE FROM rate_limits WHERE key=?", this.key(key));
  }
}
