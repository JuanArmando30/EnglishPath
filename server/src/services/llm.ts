import Groq from "groq-sdk";
import * as z from "zod/v4";
import { config } from "../config.js";
import { HttpError } from "../middleware/http.js";

/**
 * Capa de acceso al modelo de lenguaje (proveedor: Groq, plan gratuito).
 * Todo el resto de la app usa solo `structured()` y `streamText()`, así que cambiar
 * de proveedor implica modificar únicamente este archivo.
 */
let client: Groq | null = null;
function groq(): Groq {
  if (!config.aiEnabled)
    throw new HttpError(503, "La IA no está configurada. Define GROQ_API_KEY en el archivo .env (ver README).", { code: "AI_NOT_CONFIGURED" });
  client ??= new Groq({ apiKey: config.groqApiKey, maxRetries: 2, timeout: 90_000 });
  return client;
}

export type Effort = "low" | "medium" | "high";

/**
 * Convierte un esquema zod al JSON Schema "estricto" que exige Groq:
 * todo objeto con additionalProperties:false y todas sus propiedades en `required`.
 */
export function toStrictJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema) as Record<string, unknown>;
  delete json.$schema;
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const obj = node as Record<string, unknown>;
    if (obj.type === "object" && obj.properties && typeof obj.properties === "object") {
      obj.additionalProperties = false;
      obj.required = Object.keys(obj.properties as object);
    }
    // Groq no admite restricciones numéricas en modo estricto
    for (const k of ["minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "minLength", "maxLength", "minItems", "maxItems", "format", "pattern"]) delete obj[k];
    Object.values(obj).forEach(walk);
  };
  walk(json);
  return json;
}

/** Genera una respuesta JSON validada contra el esquema zod. */
export async function structured<T extends z.ZodType>(schema: T, name: string, system: string, user: string, effort: Effort = "medium"): Promise<z.infer<T>> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await groq().chat.completions.create({
        model: config.aiModel,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: { type: "json_schema", json_schema: { name, strict: true, schema: toStrictJsonSchema(schema) } },
        reasoning_effort: effort,
        include_reasoning: false,
        max_completion_tokens: 8192,
      });
      const content = res.choices[0]?.message?.content;
      if (!content) throw new HttpError(502, "La IA devolvió una respuesta vacía. Inténtalo de nuevo.");
      const parsed = schema.safeParse(JSON.parse(content));
      if (parsed.success) return parsed.data;
      lastError = new HttpError(502, "La IA devolvió una respuesta con formato inválido. Inténtalo de nuevo.");
    } catch (e) {
      lastError = mapError(e);
      // Solo se reintenta ante JSON mal formado; los errores de la API ya los reintenta el SDK
      if (!(e instanceof SyntaxError)) break;
    }
  }
  throw lastError;
}

/** Respuesta en streaming (texto libre) para el tutor. */
export async function* streamText(system: string, history: { role: "user" | "assistant"; content: string }[], effort: Effort = "low"): AsyncGenerator<string> {
  try {
    const stream = await groq().chat.completions.create({
      model: config.aiModel,
      messages: [{ role: "system", content: system }, ...history],
      stream: true,
      reasoning_effort: effort,
      include_reasoning: false,
      max_completion_tokens: 4096,
    });
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) yield text;
    }
  } catch (e) {
    throw mapError(e);
  }
}

function mapError(e: unknown): unknown {
  if (e instanceof HttpError) return e;
  if (e instanceof Groq.AuthenticationError) return new HttpError(503, "La clave de la API de IA no es válida. Revisa GROQ_API_KEY.", { code: "AI_AUTH" });
  if (e instanceof Groq.RateLimitError)
    return new HttpError(429, "Se alcanzó el límite gratuito de la IA (por minuto o por día). Espera un momento e inténtalo de nuevo.", { code: "AI_RATE_LIMIT" });
  if (e instanceof Groq.APIConnectionError) return new HttpError(503, "No se pudo conectar con el servicio de IA.");
  if (e instanceof Groq.APIError) return new HttpError(502, `Error del servicio de IA (${e.status ?? "?"}).`);
  if (e instanceof SyntaxError) return new HttpError(502, "La IA devolvió un JSON inválido. Inténtalo de nuevo.");
  return e;
}
