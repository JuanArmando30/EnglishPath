import { useState } from "react";
import { CheckCircle2, Link2, RefreshCw, Send, Unlink } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { fmtDateTime, useApi } from "../lib/hooks";
import { Badge, Button, Card, ErrorBox, Notice, Spinner } from "./ui";

interface Status {
  linked: boolean;
  endpoint?: string;
  last_success_at?: string | null;
  last_error?: string | null;
  last_error_at?: string | null;
  pending: number;
  delivered: number;
  stuck: number;
  ping?: { ok: boolean; status: number | null; error: string | null };
}

/**
 * Conexión con JACR (sistema personal de seguimiento). EnglishPath envía solo métricas
 * (tiempo, puntajes, niveles, palabras dominadas, sesiones del tutor), nunca textos ni audios.
 */
export function JacrConnect() {
  const { data, loading, error, reload, setData } = useApi<Status>("/integrations/jacr");
  const [form, setForm] = useState({ endpoint: "", secret: "" });
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setErr(null);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setErr(e as ApiError);
    } finally {
      setBusy(null);
    }
  };

  const connect = () =>
    run("connect", async () => {
      const r = await api<Status>("/integrations/jacr", { method: "PUT", body: form });
      setData(r);
      setForm({ endpoint: "", secret: "" });
      setMsg(r.ping?.ok ? "Conectado: JACR respondió a la prueba de conexión." : `Conexión guardada, pero la prueba falló (${r.ping?.error ?? "sin respuesta"}). Los eventos se reintentarán automáticamente.`);
    });
  const resync = () =>
    run("resync", async () => {
      const r = await api<{ counts: Record<string, number>; sent: number; failed: number; status: Status }>("/integrations/jacr/resync", { method: "POST" });
      setData(r.status);
      setMsg(`Historial en cola: ${r.counts.attempts} actividades, ${r.counts.evaluations} evaluaciones, ${r.counts.levelChanges} cambios de nivel, ${r.counts.words} palabras y ${r.counts.conversations} conversaciones del tutor. Enviados ahora: ${r.sent}.`);
    });
  const dispatch = () =>
    run("dispatch", async () => {
      const r = await api<{ sent: number; failed: number; status: Status }>("/integrations/jacr/dispatch", { method: "POST" });
      setData(r.status);
      setMsg(r.failed ? `No se pudieron enviar ${r.failed} eventos; se reintentarán.` : `Enviados ${r.sent} eventos.`);
    });
  const disconnect = () =>
    run("disconnect", async () => {
      if (!confirm("¿Desconectar JACR? Los eventos pendientes se descartarán. Podrás volver a conectarlo y resincronizar el historial.")) return;
      setData(await api<Status>("/integrations/jacr", { method: "DELETE" }));
      setMsg("JACR desconectado.");
    });

  const input = "w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink";
  return (
    <Card title="Conectar con JACR" action={data?.linked ? <Badge tone="good">Conectado</Badge> : <Badge>Sin conectar</Badge>}>
      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : (
        <div className="space-y-4 text-sm">
          <p className="text-ink-2">
            JACR es tu sistema personal de seguimiento. Al conectarlo, EnglishPath le envía <strong>solo métricas</strong>: tiempo de estudio
            (incluido el tutor de IA), puntajes, niveles, palabras dominadas y errores frecuentes por categoría. Nunca se envían tus textos, audios,
            transcripciones ni mensajes.
          </p>

          {data?.linked ? (
            <div className="space-y-3">
              <dl className="grid gap-2 sm:grid-cols-2">
                <div><dt className="text-muted">Destino</dt><dd className="break-all text-ink">{data.endpoint}</dd></div>
                <div><dt className="text-muted">Último envío correcto</dt><dd className="text-ink">{data.last_success_at ? fmtDateTime(data.last_success_at) : "Todavía ninguno"}</dd></div>
                <div><dt className="text-muted">Eventos pendientes</dt><dd className="text-ink">{data.pending}{data.stuck ? ` · ${data.stuck} detenidos tras varios intentos` : ""}</dd></div>
                <div><dt className="text-muted">Eventos entregados</dt><dd className="text-ink">{data.delivered}</dd></div>
              </dl>
              {data.last_error && <Notice tone="warn">Último error{data.last_error_at ? ` (${fmtDateTime(data.last_error_at)})` : ""}: {data.last_error}. Se reintentará automáticamente.</Notice>}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={dispatch} loading={busy === "dispatch"}><Send className="h-4 w-4" aria-hidden />Enviar ahora</Button>
                <Button size="sm" variant="secondary" onClick={resync} loading={busy === "resync"}><RefreshCw className="h-4 w-4" aria-hidden />Resincronizar historial</Button>
                <Button size="sm" variant="ghost" onClick={disconnect} loading={busy === "disconnect"}><Unlink className="h-4 w-4" aria-hidden />Desconectar</Button>
              </div>
              <details className="text-ink-2">
                <summary className="cursor-pointer text-muted">Cambiar URL o secreto</summary>
                <ConnectForm form={form} setForm={setForm} onSubmit={connect} busy={busy === "connect"} input={input} label="Actualizar conexión" />
              </details>
            </div>
          ) : (
            <ConnectForm form={form} setForm={setForm} onSubmit={connect} busy={busy === "connect"} input={input} label="Conectar" />
          )}

          {msg && <p className="flex items-start gap-2 text-good"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{msg}</p>}
          <ErrorBox error={err} />
        </div>
      )}
    </Card>
  );
}

function ConnectForm({ form, setForm, onSubmit, busy, input, label }: {
  form: { endpoint: string; secret: string }; setForm: (f: { endpoint: string; secret: string }) => void; onSubmit: () => void; busy: boolean; input: string; label: string;
}) {
  return (
    <form className="mt-3 grid max-w-xl gap-3" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <p className="text-muted">En JACR ve a <em>Ajustes → Integraciones → EnglishPath → Generar credencial</em> y copia aquí la URL y el secreto.</p>
      <div>
        <label htmlFor="jacr-url" className="mb-1 block font-medium text-ink">URL de eventos de JACR</label>
        <input id="jacr-url" className={input} type="url" required placeholder="https://tu-jacr.vercel.app/api/v1/integrations/englishpath/events" value={form.endpoint} onChange={(e) => setForm({ ...form, endpoint: e.target.value })} />
      </div>
      <div>
        <label htmlFor="jacr-secret" className="mb-1 block font-medium text-ink">Secreto</label>
        <input id="jacr-secret" className={input} type="password" required minLength={32} autoComplete="off" placeholder="Mínimo 32 caracteres" value={form.secret} onChange={(e) => setForm({ ...form, secret: e.target.value })} />
        <p className="mt-1 text-xs text-muted">Se guarda cifrado y nunca se vuelve a mostrar.</p>
      </div>
      <Button type="submit" className="w-fit" loading={busy}><Link2 className="h-4 w-4" aria-hidden />{label}</Button>
    </form>
  );
}
