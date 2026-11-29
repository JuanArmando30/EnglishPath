import type { Request, Response, NextFunction, RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { z, ZodError } from "zod";
import { config } from "../config.js";

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export const COOKIE_NAME = "ep_session";

export interface AuthedRequest extends Request {
  userId: number;
}

export function signSession(userId: number): string {
  return jwt.sign({ sub: String(userId) }, config.jwtSecret, { expiresIn: "30d" });
}

export function setSessionCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: config.isProduction,
    maxAge: 30 * 24 * 3600 * 1000,
    path: "/",
  });
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return next(new HttpError(401, "No has iniciado sesión"));
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { sub: string };
    (req as AuthedRequest).userId = Number(payload.sub);
    next();
  } catch {
    next(new HttpError(401, "Sesión expirada o inválida"));
  }
};

/** Envuelve un handler asíncrono y le pasa el userId autenticado. */
export function authed(fn: (req: AuthedRequest, res: Response) => unknown | Promise<unknown>): RequestHandler {
  return async (req, res, next) => {
    try {
      const out = await fn(req as AuthedRequest, res);
      if (out !== undefined && !res.headersSent) res.json(out);
    } catch (e) {
      next(e);
    }
  };
}

export function parseBody<S extends z.ZodType>(schema: S, body: unknown): z.infer<S> {
  return schema.parse(body);
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Datos inválidos",
      fields: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
}
