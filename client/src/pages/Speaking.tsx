import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Bot, User as UserIcon } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useApi, fmtDate } from "../lib/hooks";
import { useAuth } from "../lib/auth";
import { blobToBase64, loadVoices, speak, type RecordingResult } from "../lib/speech";
import { Recorder, SpeakButton } from "../components/Audio";
import { AINotice, Badge, Button, Card, ErrorBox, LevelBadge, LevelFilter, Notice, PageHeader, ScoreRing, Spinner, cx } from "../components/ui";
import { BackLink } from "./Reading";

const TYPE: Record<string, string> = { read_aloud: "Lectura en voz alta", pronunciation: "Pronunciación", qa: "Preguntas y respuestas", describe: "Describir una escena", roleplay: "Conversación simulada" };
const CRIT: Record<string, string> = { grammar: "Gramática", vocabulary: "Vocabulario", sentence_construction: "Construcción de oraciones", clarity: "Claridad del mensaje" };

export function SpeakingPage() {
  const { data, error, loading, reload } = useApi<any>("/speaking");
  const [level, setLevel] = useState("rec");
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const lv = level === "rec" ? data.recommendedLevel : level;
  const groups = Object.keys(TYPE);
  return (
    <div className="space-y-6">
      <PageHeader title="Speaking" subtitle="Grábate, recibe retroalimentación y compara tus grabaciones para ver tu evolución." />
      <Notice>
        El reconocimiento de voz funciona en Chrome y Edge. La pronunciación se estima por <strong>inteligibilidad</strong> (si el reconocedor entiende lo que dices); el acento y la entonación no se puntúan, y siempre te indicamos qué aspectos no pudieron evaluarse.
      </Notice>
      {!data.aiEnabled && <AINotice feature="La retroalimentación de gramática y vocabulario en respuestas libres y las conversaciones simuladas" />}
      <LevelFilter value={lv} onChange={setLevel} recommended={data.recommendedLevel} />
      {groups.map((g) => {
        const items = data.items.filter((i: any) => i.type === g && (lv === "all" || i.level === lv || g === "pronunciation"));
        if (!items.length) return null;
        return (
          <div key={g}>
            <h2 className="mb-3 text-lg font-semibold text-ink">{TYPE[g]}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((it: any) => (
                <Link key={it.id} to={`/speaking/${it.id}`} className="rounded-2xl border border-line bg-surface p-4 hover:border-primary">
                  <div className="flex items-start justify-between gap-2"><h3 className="font-medium text-ink">{it.title}</h3><LevelBadge level={it.level} /></div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {it.needsAI && !data.aiEnabled && <Badge tone="warn">Requiere IA</Badge>}
                    {it.attempts > 0 && <Badge tone="good">{it.attempts} grabación(es){it.best !== null ? ` · mejor ${Math.round(it.best)}%` : ""}</Badge>}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SpeakingActivity() {
  const { id } = useParams();
  const { me } = useAuth();
  const { data, error, loading, reload } = useApi<any>(`/speaking/${id}`, [id]);
  const [part, setPart] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const accent = me?.profile.preferred_accent ?? "en-US";
  useEffect(() => { loadVoices(); }, []);
  useEffect(() => { setResult(null); }, [part]);
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} />;

  const submit = async (rec: RecordingResult, extra: Record<string, unknown> = {}) => {
    setBusy(true);
    setErr(null);
    try {
      const audioBase64 = rec.audio ? await blobToBase64(rec.audio) : undefined;
      const r = await api(`/speaking/${id}/submit`, {
        body: { transcript: rec.transcript, audioBase64, audioMime: rec.audio?.type, durationSec: rec.durationSec, recognitionAvailable: rec.recognitionAvailable, ...extra },
      });
      setResult(r);
      reload();
    } catch (e) {
      setErr(e as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <BackLink to="/speaking" label="Speaking" />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-ink">{data.title}</h1>
        <LevelBadge level={data.level} />
        <Badge>{TYPE[data.type]}</Badge>
      </div>
      <p className="text-ink-2">{data.instructions}</p>

      {data.type === "read_aloud" && (
        <Card>
          <blockquote className="text-lg leading-relaxed text-ink">{data.target}</blockquote>
          <div className="mt-3 flex gap-2"><SpeakButton text={data.target} accent={accent} label="Escuchar modelo" /><SpeakButton text={data.target} accent={accent} rate={0.7} label="Lento" /></div>
          <div className="mt-4"><Recorder onDone={(r) => submit(r)} accent={accent} disabled={busy} /></div>
        </Card>
      )}

      {data.type === "pronunciation" && (
        <Card>
          <div className="flex flex-wrap gap-2">
            {data.words.map((w: string, i: number) => (
              <button key={w} onClick={() => setPart(i)} className={cx("rounded-xl border px-3 py-2 text-sm", i === part ? "border-primary bg-primary-soft font-semibold text-primary" : "border-line hover:bg-surface-2")}>{w}</button>
            ))}
          </div>
          <div className="mt-5 flex items-center gap-3">
            <span className="text-3xl font-bold text-ink">{data.words[part]}</span>
            <SpeakButton text={data.words[part]} accent={accent} label="Escuchar" />
            <SpeakButton text={data.words[part]} accent={accent} rate={0.6} label="Lento" />
          </div>
          <div className="mt-4"><Recorder onDone={(r) => submit(r, { part })} accent={accent} disabled={busy} /></div>
        </Card>
      )}

      {data.type === "qa" && (
        <Card>
          <div className="mb-3 flex gap-2">
            {data.questions.map((_: string, i: number) => (
              <button key={i} onClick={() => setPart(i)} className={cx("h-8 w-8 rounded-lg text-sm", i === part ? "bg-primary text-primary-ink" : "bg-surface-2 text-ink-2")} aria-label={`Pregunta ${i + 1}`}>{i + 1}</button>
            ))}
          </div>
          <p className="text-lg font-medium text-ink">{data.questions[part]} <SpeakButton text={data.questions[part]} accent={accent} /></p>
          <p className="mt-1 text-xs text-muted">Piensa unos segundos y responde de forma espontánea.</p>
          <div className="mt-4"><Recorder onDone={(r) => submit(r, { part })} accent={accent} disabled={busy} /></div>
        </Card>
      )}

      {data.type === "describe" && (
        <Card>
          <div className="rounded-2xl bg-surface-2 p-6 text-center text-6xl" role="img" aria-label={data.scene.description}>{data.scene.emoji}</div>
          <p className="mt-3 text-sm text-ink-2"><strong className="text-ink">Escena:</strong> {data.scene.description}</p>
          <div className="mt-4"><Recorder onDone={(r) => submit(r)} accent={accent} disabled={busy} /></div>
        </Card>
      )}

      {data.type === "roleplay" && (data.aiEnabled ? <RolePlay data={data} accent={accent} onFinish={(conv, rec) => submit(rec, { conversation: conv })} busy={busy} /> : <AINotice feature="La conversación simulada" />)}

      {busy && <Spinner label="Analizando tu respuesta…" />}
      <ErrorBox error={err} />
      {result && <SpeakingResult r={result} />}
      <RecordingHistory recordings={data.recordings} />
    </div>
  );
}

function SpeakingResult({ r }: { r: any }) {
  const fb = r.feedback ?? {};
  return (
    <Card title="Resultado">
      <div className="flex flex-wrap items-start gap-6">
        <ScoreRing score={r.score} />
        <div className="min-w-0 flex-1 space-y-2 text-sm">
          <div><span className="text-muted">Transcripción:</span> <em className="text-ink">{r.transcript || "(no se reconoció habla)"}</em></div>
          {r.metrics.wordsPerMinute != null && <div><span className="text-muted">Velocidad:</span> <span className="text-ink">{r.metrics.wordsPerMinute} palabras/min</span></div>}
          {r.levelUp && <div className="font-medium text-good">🎉 Tu nivel de Speaking subió a {r.levelUp.to}</div>}
        </div>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {fb.pronunciation && (
          <div className="rounded-xl bg-surface-2 p-3 text-sm">
            <div className="font-semibold text-ink">Pronunciación (inteligibilidad): {fb.pronunciation.score}%</div>
            <p className="mt-1 text-ink-2">{fb.pronunciation.comment}</p>
            <p className="mt-1 text-xs text-muted">{fb.pronunciation.limitation}</p>
          </div>
        )}
        {fb.fluency && (
          <div className="rounded-xl bg-surface-2 p-3 text-sm">
            <div className="font-semibold text-ink">Fluidez</div>
            <p className="mt-1 text-ink-2">{fb.fluency.comment}</p>
            <p className="mt-1 text-xs text-muted">{fb.fluency.limitation}</p>
          </div>
        )}
        {Object.entries(CRIT).map(([k, label]) =>
          fb[k] ? (
            <div key={k} className="rounded-xl bg-surface-2 p-3 text-sm">
              <div className="font-semibold text-ink">{label}: {fb[k].score === null ? "no evaluable" : `${fb[k].score}%`}</div>
              <p className="mt-1 text-ink-2">{fb[k].comment}</p>
            </div>
          ) : null,
        )}
      </div>
      {fb.errors?.length > 0 && (
        <ul className="mt-4 space-y-2 text-sm">
          {fb.errors.map((e: any, i: number) => (
            <li key={i} className="rounded-xl border border-line p-3">
              <span className="text-bad line-through">{e.original}</span> → <span className="font-medium text-good">{e.correction}</span>
              <p className="mt-1 text-ink-2">{e.explanation}</p>
            </li>
          ))}
        </ul>
      )}
      {fb.improved_answer && <div className="mt-4 rounded-xl bg-primary-soft p-3 text-sm text-ink"><strong>Respuesta modelo:</strong> {fb.improved_answer} <SpeakButton text={fb.improved_answer} /></div>}
      {fb.tips?.length > 0 && <ul className="mt-3 list-disc pl-5 text-sm text-ink-2">{fb.tips.map((t: string) => <li key={t}>{t}</li>)}</ul>}
      {r.notAssessed?.length > 0 && (
        <div className="mt-4 rounded-xl border border-warn/30 bg-warn-soft p-3 text-sm text-warn">
          <strong>No evaluado con precisión:</strong>
          <ul className="mt-1 list-disc pl-5">{r.notAssessed.map((n: string) => <li key={n}>{n}</li>)}</ul>
        </div>
      )}
    </Card>
  );
}

function RecordingHistory({ recordings }: { recordings: any[] }) {
  if (!recordings?.length) return null;
  return (
    <Card title="Tus grabaciones — compara tu evolución">
      <ul className="space-y-3">
        {recordings.map((r) => (
          <li key={r.id} className="rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-muted">{fmtDate(r.created_at)}</span>
              <span className="font-medium text-ink">{r.metrics.score == null ? "Sin puntuación" : `${r.metrics.score}%`}{r.metrics.wordsPerMinute ? ` · ${r.metrics.wordsPerMinute} ppm` : ""}</span>
            </div>
            {r.has_audio ? <audio controls preload="none" src={`/api/speaking/recordings/${r.id}/audio`} className="mt-2 w-full" /> : null}
            {r.transcript && <p className="mt-1 text-sm italic text-ink-2">“{r.transcript}”</p>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function RolePlay({ data, accent, onFinish, busy }: { data: any; accent: any; onFinish: (conv: { role: "user" | "assistant"; content: string }[], rec: RecordingResult) => void; busy: boolean }) {
  const [conv, setConv] = useState<{ role: "user" | "assistant"; content: string; correction?: string }[]>([{ role: "assistant", content: data.roleplay.opener }]);
  const [thinking, setThinking] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const [typed, setTyped] = useState("");
  const [lastRec, setLastRec] = useState<RecordingResult | null>(null);
  const [totalSec, setTotalSec] = useState(0);
  useEffect(() => { loadVoices().then(() => speak(data.roleplay.opener, { accent })); }, [data.roleplay.opener, accent]);

  const send = async (text: string) => {
    if (!text.trim()) return;
    const next = [...conv, { role: "user" as const, content: text.trim() }];
    setConv(next);
    setThinking(true);
    setErr(null);
    try {
      const r = await api<any>(`/speaking/${data.id}/roleplay`, { body: { history: next.map(({ role, content }) => ({ role, content })) } });
      setConv((c) => {
        const copy = [...c];
        if (r.correction) copy[copy.length - 1] = { ...copy[copy.length - 1], correction: r.correction };
        return [...copy, { role: "assistant", content: r.reply }];
      });
      speak(r.reply, { accent });
    } catch (e) {
      setErr(e as ApiError);
    } finally {
      setThinking(false);
    }
  };

  return (
    <Card title={`Escenario: ${data.roleplay.setting}`}>
      <p className="mb-4 text-sm text-ink-2"><strong className="text-ink">Tu objetivo:</strong> {data.roleplay.goal}</p>
      <div className="max-h-[28rem] space-y-3 overflow-y-auto pr-1" aria-live="polite">
        {conv.map((m, i) => (
          <div key={i} className={cx("flex gap-2", m.role === "user" && "flex-row-reverse")}>
            <div className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", m.role === "user" ? "bg-primary text-primary-ink" : "bg-surface-2 text-ink-2")}>{m.role === "user" ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</div>
            <div className="max-w-[80%]">
              <div className={cx("rounded-2xl px-4 py-2 text-sm", m.role === "user" ? "bg-primary text-primary-ink" : "bg-surface-2 text-ink")}>
                {m.content} {m.role === "assistant" && <SpeakButton text={m.content} accent={accent} />}
              </div>
              {m.correction && <div className="mt-1 rounded-xl bg-warn-soft px-3 py-1.5 text-xs text-warn">✏️ {m.correction}</div>}
            </div>
          </div>
        ))}
        {thinking && <div className="text-sm text-muted">Escribiendo…</div>}
      </div>
      <ErrorBox error={err} />
      <div className="mt-4 space-y-3 border-t border-line pt-4">
        <Recorder accent={accent} disabled={thinking || busy} onDone={(r) => { setLastRec(r); setTotalSec((s) => s + r.durationSec); if (r.transcript) send(r.transcript); }} />
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(typed); setTyped(""); }}>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} className="flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink" placeholder="¿Sin micrófono? También puedes escribir tu respuesta…" aria-label="Respuesta escrita" />
          <Button type="submit" variant="secondary" disabled={thinking}>Enviar</Button>
        </form>
        <Button
          disabled={conv.filter((m) => m.role === "user").length < 2 || busy}
          onClick={() => onFinish(conv.map(({ role, content }) => ({ role, content })), { transcript: "", audio: lastRec?.audio ?? null, durationSec: totalSec, recognitionAvailable: true })}
        >
          Terminar y recibir evaluación
        </Button>
      </div>
    </Card>
  );
}
