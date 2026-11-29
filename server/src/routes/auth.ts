import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { db, json } from "../db/database.js";
import { COOKIE_NAME, HttpError, authed, requireAuth, setSessionCookie, signSession } from "../middleware/http.js";
import { aiStatus } from "../services/ai.js";

export const authRouter = Router();

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { error: "Demasiados intentos. Espera unos minutos." } });

const RegisterSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(60),
  email: z.string().trim().toLowerCase().email("Correo electrónico inválido"),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .max(128)
    .regex(/[A-Za-z]/, "La contraseña debe incluir letras")
    .regex(/\d/, "La contraseña debe incluir al menos un número"),
});
const LoginSchema = z.object({ email: z.string().trim().toLowerCase().email("Correo electrónico inválido"), password: z.string().min(1, "Ingresa tu contraseña") });

authRouter.post("/register", limiter, async (req, res, next) => {
  try {
    const body = RegisterSchema.parse(req.body);
    const exists = db.prepare("SELECT id FROM users WHERE email=?").get(body.email);
    if (exists) throw new HttpError(409, "Ya existe una cuenta con ese correo");
    const hash = await bcrypt.hash(body.password, 12);
    const id = Number(db.prepare("INSERT INTO users (email, password_hash, name) VALUES (?,?,?)").run(body.email, hash, body.name).lastInsertRowid);
    db.prepare("INSERT INTO profiles (user_id) VALUES (?)").run(id);
    setSessionCookie(res, signSession(id));
    res.status(201).json(me(id));
  } catch (e) {
    next(e);
  }
});

authRouter.post("/login", limiter, async (req, res, next) => {
  try {
    const body = LoginSchema.parse(req.body);
    const user = db.prepare("SELECT id, password_hash FROM users WHERE email=?").get(body.email) as { id: number; password_hash: string } | undefined;
    // Comparación siempre ejecutada para no revelar si el correo existe por diferencias de tiempo
    const ok = await bcrypt.compare(body.password, user?.password_hash ?? "$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva");
    if (!user || !ok) throw new HttpError(401, "Correo o contraseña incorrectos");
    setSessionCookie(res, signSession(user.id));
    res.json(me(user.id));
  } catch (e) {
    next(e);
  }
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});

authRouter.get("/me", requireAuth, authed((req) => me(req.userId)));

export function me(userId: number) {
  const user = db.prepare("SELECT id, email, name, created_at FROM users WHERE id=?").get(userId) as Record<string, unknown> | undefined;
  if (!user) throw new HttpError(401, "Usuario no encontrado");
  const p = db.prepare("SELECT * FROM profiles WHERE user_id=?").get(userId) as Record<string, unknown>;
  return {
    user,
    profile: { ...p, goals: json(p.goals, []), interests: json(p.interests, []), placement_done: Boolean(p.placement_done) },
    ai: aiStatus(),
  };
}

// ───────────────────────────── Perfil ─────────────────────────────
export const profileRouter = Router();
profileRouter.use(requireAuth);

const ProfileSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  goals: z.array(z.string().trim().min(1).max(80)).max(10).optional(),
  interests: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  daily_minutes: z.number().int().min(5, "Mínimo 5 minutos").max(240, "Máximo 240 minutos").optional(),
  preferred_accent: z.enum(["en-US", "en-GB", "en-AU", "en-IN"]).optional(),
});

profileRouter.get("/", authed((req) => me(req.userId)));

profileRouter.put(
  "/",
  authed((req) => {
    const b = ProfileSchema.parse(req.body);
    if (b.name) db.prepare("UPDATE users SET name=? WHERE id=?").run(b.name, req.userId);
    const fields: string[] = [], vals: (string | number)[] = [];
    if (b.goals) { fields.push("goals=?"); vals.push(JSON.stringify(b.goals)); }
    if (b.interests) { fields.push("interests=?"); vals.push(JSON.stringify(b.interests)); }
    if (b.daily_minutes !== undefined) { fields.push("daily_minutes=?"); vals.push(b.daily_minutes); }
    if (b.preferred_accent) { fields.push("preferred_accent=?"); vals.push(b.preferred_accent); }
    if (fields.length) db.prepare(`UPDATE profiles SET ${fields.join(", ")}, updated_at=datetime('now') WHERE user_id=?`).run(...vals, req.userId);
    return me(req.userId);
  }),
);

const PasswordSchema = z.object({
  current: z.string().min(1),
  next: RegisterSchema.shape.password,
});
profileRouter.put(
  "/password",
  authed(async (req) => {
    const b = PasswordSchema.parse(req.body);
    const u = db.prepare("SELECT password_hash FROM users WHERE id=?").get(req.userId) as { password_hash: string };
    if (!(await bcrypt.compare(b.current, u.password_hash))) throw new HttpError(400, "La contraseña actual no es correcta");
    db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(await bcrypt.hash(b.next, 12), req.userId);
    return { ok: true };
  }),
);

profileRouter.delete(
  "/",
  authed(async (req, res) => {
    const b = z.object({ password: z.string().min(1) }).parse(req.body);
    const u = db.prepare("SELECT password_hash FROM users WHERE id=?").get(req.userId) as { password_hash: string };
    if (!(await bcrypt.compare(b.password, u.password_hash))) throw new HttpError(400, "Contraseña incorrecta");
    db.prepare("DELETE FROM users WHERE id=?").run(req.userId);
    res.clearCookie(COOKIE_NAME, { path: "/" });
    return { ok: true };
  }),
);
