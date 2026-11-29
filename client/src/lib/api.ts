export class ApiError extends Error {
  constructor(public status: number, message: string, public data?: any) {
    super(message);
  }
  get aiNotConfigured() {
    return this.data?.details?.code === "AI_NOT_CONFIGURED";
  }
  get fields(): { path: string; message: string }[] {
    return this.data?.fields ?? [];
  }
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
      headers: opts.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      credentials: "same-origin",
      signal: opts.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(0, "No se pudo conectar con el servidor. Verifica que esté en ejecución.");
  }
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/auth")) window.dispatchEvent(new Event("ep:unauthorized"));
    throw new ApiError(res.status, data?.error ?? `Error ${res.status}`, data);
  }
  return data as T;
}

/** Streaming SSE (tutor). Llama onText por cada fragmento. */
export async function streamPost(path: string, body: unknown, onText: (t: string) => void): Promise<void> {
  const res = await fetch(`/api${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => null);
    throw new ApiError(res.status, data?.error ?? `Error ${res.status}`, data);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const parts = buf.split("\n\n");
    buf = parts.pop() ?? "";
    for (const p of parts) {
      const line = p.replace(/^data: /, "");
      if (!line.trim()) continue;
      const ev = JSON.parse(line);
      if (ev.error) throw new ApiError(500, ev.error);
      if (ev.text) onText(ev.text);
    }
  }
}
