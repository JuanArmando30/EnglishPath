import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Shuffle } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useApi, useTimer, fmtDate } from "../lib/hooks";
import { QuestionList, ResultSummary } from "../components/Questions";
import { AINotice, Badge, Button, Card, ErrorBox, LevelBadge, LevelFilter, Notice, PageHeader, ProgressBar, ScoreRing, Spinner, cx } from "../components/ui";
import { BackLink, useActivitySubmit } from "./Reading";

const TYPE: Record<string, string> = {
  sentences: "Oraciones", paragraph: "Párrafo", description: "Descripción", email_formal: "Email formal", email_informal: "Email informal",
  story: "Historia", opinion: "Opinión", open_answer: "Respuesta abierta", argumentative: "Argumentativo", professional: "Profesional",
};
const CRIT: Record<string, string> = {
  grammar: "Gramática", spelling: "Ortografía", vocabulary: "Vocabulario", word_order: "Orden de palabras", coherence: "Coherencia",
  cohesion: "Cohesión", naturalness: "Naturalidad", task_completion: "Cumplimiento de la tarea",
};

export function WritingPage() {
  const { data, error, loading, reload } = useApi<any>("/writing");
  const [level, setLevel] = useState("rec");
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const lv = level === "rec" ? data.recommendedLevel : level;
  return (
    <div className="space-y-6">
      <PageHeader title="Writing" subtitle="Construye oraciones, redacta textos y recibe correcciones que explican el porqué de cada error." />
      {!data.aiEnabled && <AINotice feature="El corrector inteligente de textos" />}
      <Card title={<span className="flex items-center gap-2"><Shuffle className="h-4 w-4" aria-hidden /> Construcción de oraciones (orden de palabras)</span>}>
        <p className="mb-3 text-sm text-ink-2">Ejercicios corregidos automáticamente. Disponibles sin IA.</p>
        <div className="flex flex-wrap gap-2">
          {data.orderLevels.map((l: string) => (
            <Link key={l} to={`/writing/order/${l}`} className={cx("rounded-xl border px-4 py-2 text-sm font-medium", l === data.recommendedLevel ? "border-primary bg-primary-soft text-primary" : "border-line hover:bg-surface-2")}>
              Nivel {l}
            </Link>
          ))}
        </div>
      </Card>
      <div>
        <h2 className="mb-3 text-lg font-semibold text-ink">Tareas de redacción</h2>
        <div className="mb-4"><LevelFilter value={lv} onChange={setLevel} recommended={data.recommendedLevel} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          {data.prompts.filter((p: any) => lv === "all" || p.level === lv).map((p: any) => (
            <Link key={p.id} to={`/writing/${p.id}`} className="rounded-2xl border border-line bg-surface p-5 hover:border-primary">
              <div className="flex items-start justify-between gap-2"><h3 className="font-semibold text-ink">{p.title}</h3><LevelBadge level={p.level} /></div>
              <p className="mt-1 line-clamp-2 text-sm text-ink-2">{p.instructions}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge>{TYPE[p.type]}</Badge>
                <Badge>{p.minWords}–{p.maxWords} palabras</Badge>
                {p.recommended && <Badge tone="primary">★ Recomendado</Badge>}
                {p.best !== null && <Badge tone="good">Mejor: {Math.round(p.best)}%</Badge>}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WordOrderPage() {
  const { level } = useParams();
  const { data, error, loading } = useApi<any>(`/writing/order/${level}`, [level]);
  const s = useActivitySubmit(`/writing/order/${level}`);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  return (
    <div className="space-y-5">
      <BackLink to="/writing" label="Writing" />
      <PageHeader title={<>Orden de palabras <LevelBadge level={String(level)} /></>} subtitle="Toca las palabras en el orden correcto para formar la oración." />
      {s.result && <ResultSummary score={s.result.score} correct={s.result.correct} total={s.result.total} levelUp={s.result.levelUp} />}
      <QuestionList questions={data.questions} answers={s.answers} onChange={s.set} results={s.result?.results} />
      <ErrorBox error={s.error} />
      {s.result ? <Button variant="secondary" onClick={s.retry}>Repetir</Button> : <Button onClick={s.submit} loading={s.submitting} disabled={!s.answered}>Comprobar</Button>}
    </div>
  );
}

export function WritingTask() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi<any>(`/writing/${id}`, [id]);
  const [text, setText] = useState("");
  const [result, setResult] = useState<any>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useTimer();
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  const words = text.trim().split(/\s+/).filter(Boolean).length;

  const submit = async () => {
    if (words < data.minWords) return setErr(new ApiError(400, `Escribe al menos ${data.minWords} palabras (llevas ${words}).`));
    setBusy(true);
    setErr(null);
    try {
      setResult(await api(`/writing/${id}/submit`, { body: { text, durationSec: timer.elapsed() } }));
      reload();
    } catch (e) {
      setErr(e as ApiError);
    } finally {
      setBusy(false);
    }
  };
  const loadPrevious = async (sid: number) => {
    const s = await api<any>(`/writing-submissions/${sid}`);
    setText(s.text);
    setResult({ feedback: s.feedback, score: s.score, words: s.text.split(/\s+/).length, previous: true });
  };

  return (
    <div className="space-y-5">
      <BackLink to="/writing" label="Writing" />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-ink">{data.title}</h1>
        <LevelBadge level={data.level} />
        <Badge>{TYPE[data.type]}</Badge>
      </div>
      <Card>
        <p className="text-ink">{data.instructions}</p>
        <ul className="mt-3 space-y-1 text-sm text-ink-2">{data.tips.map((t: string) => <li key={t}>💡 {t}</li>)}</ul>
      </Card>
      {!data.aiEnabled && <AINotice feature="La corrección de textos" />}
      <div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={busy}
          className="min-h-64 w-full rounded-2xl border border-line bg-surface p-4 leading-relaxed text-ink"
          placeholder="Write your text here…"
          aria-label="Tu texto"
          spellCheck={false}
        />
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{words} palabras (objetivo {data.minWords}–{data.maxWords})</span>
          <span>El corrector ortográfico del navegador está desactivado para que practiques sin ayudas.</span>
        </div>
      </div>
      <ErrorBox error={err} />
      <div className="flex gap-3">
        <Button onClick={submit} loading={busy} disabled={!data.aiEnabled || !text.trim()}>{busy ? "Analizando tu texto…" : "Corregir y evaluar"}</Button>
        {result && <Button variant="secondary" onClick={() => { setResult(null); timer.reset(); }}>Reescribir</Button>}
      </div>
      {result?.feedback && <WritingFeedbackView fb={result.feedback} score={result.score} levelUp={result.levelUp} />}
      {data.history.length > 0 && (
        <Card title="Tus entregas anteriores">
          <ul className="divide-y divide-line text-sm">
            {data.history.map((h: any) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2">
                <span className="truncate text-ink-2">{h.preview}…</span>
                <span className="shrink-0 text-xs text-muted">{h.score === null ? "—" : `${Math.round(h.score)}%`} · {fmtDate(h.created_at)}</span>
                <button className="shrink-0 text-xs font-medium text-primary" onClick={() => loadPrevious(h.id)}>Ver</button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

export function WritingFeedbackView({ fb, score, levelUp }: { fb: any; score: number; levelUp?: any }) {
  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center gap-6">
          <ScoreRing score={score} />
          <div className="flex-1">
            <div className="text-sm text-muted">Nivel estimado de este texto</div>
            <div className="text-2xl font-bold text-ink">{fb.estimated_cefr}</div>
            {levelUp && <div className="mt-2 text-sm font-medium text-good">🎉 Tu nivel de Writing subió a {levelUp.to}</div>}
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {Object.entries(fb.criteria).map(([k, v]: [string, any]) => (
            <div key={k}>
              <ProgressBar value={v.score} label={CRIT[k] ?? k} color={v.score >= 80 ? "var(--good)" : v.score >= 60 ? "var(--warn)" : "var(--bad)"} />
              <p className="mt-1 text-xs text-ink-2">{v.comment}</p>
            </div>
          ))}
        </div>
      </Card>
      {fb.errors.length > 0 && (
        <Card title={`Errores detectados (${fb.errors.length})`}>
          <ul className="space-y-4">
            {fb.errors.map((e: any, i: number) => (
              <li key={i} className="rounded-xl border border-line p-4">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="rounded bg-bad-soft px-1.5 text-bad line-through">{e.original}</span> →
                  <span className="rounded bg-good-soft px-1.5 font-medium text-good">{e.correction}</span>
                  <Badge>{CRIT[e.category] ?? e.category}</Badge>
                </div>
                <p className="mt-2 text-sm text-ink-2"><strong className="text-ink">¿Por qué?</strong> {e.explanation}</p>
                <p className="mt-1 text-sm italic text-ink-2">Ejemplo: {e.example}</p>
                {e.grammar_topic && <Link to={`/grammar/${e.grammar_topic}`} className="mt-1 inline-block text-xs font-medium text-primary">Repasar este tema →</Link>}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Versión corregida"><p className="whitespace-pre-line text-sm leading-relaxed text-ink">{fb.corrected_text}</p></Card>
        <Card title="Versión más natural"><p className="whitespace-pre-line text-sm leading-relaxed text-ink">{fb.natural_version}</p></Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Fortalezas"><ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">{fb.strengths.map((s: string) => <li key={s}>{s}</li>)}</ul></Card>
        <Card title="Próximos pasos"><ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">{fb.next_steps.map((s: string) => <li key={s}>{s}</li>)}</ul></Card>
      </div>
      <Notice>Los errores quedan registrados en tu perfil para detectar patrones y generar ejercicios personalizados (ver Progress → Errores).</Notice>
    </div>
  );
}
