import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Brain, Layers, Search } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useApi, useTimer } from "../lib/hooks";
import { useAuth } from "../lib/auth";
import { SpeakButton } from "../components/Audio";
import { QuestionList, ResultSummary } from "../components/Questions";
import { Badge, Button, Card, Empty, ErrorBox, LevelBadge, LevelFilter, LinkButton, PageHeader, Spinner, StatusPill, cx } from "../components/ui";
import { BackLink } from "./Reading";

const POS_ES: Record<string, string> = { noun: "sustantivo", verb: "verbo", adjective: "adjetivo", adverb: "adverbio", "phrasal verb": "phrasal verb", idiom: "idiom", collocation: "collocation", expression: "expresión", preposition: "preposición" };

export function VocabularyPage() {
  const { me } = useAuth();
  const { data, error, loading, reload } = useApi<any>("/vocabulary");
  const [level, setLevel] = useState("all");
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const accent = me?.profile.preferred_accent ?? "en-US";
  const words = useMemo(
    () => (data?.words ?? []).filter((w: any) => (level === "all" || w.level === level) && (cat === "all" || w.category === cat) && (status === "all" || w.status === status) && (!q || `${w.word} ${w.es}`.toLowerCase().includes(q.toLowerCase()))),
    [data, level, cat, status, q],
  );
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const due = data.words.filter((w: any) => w.due && new Date(w.due.replace(" ", "T") + "Z") <= new Date()).length;
  const sel = "rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vocabulary"
        subtitle={`${data.words.filter((w: any) => w.status === "mastered").length} dominadas · ${data.words.filter((w: any) => w.status === "developing").length} en desarrollo · ${data.words.length} en total`}
        action={
          <div className="flex flex-wrap gap-2">
            <LinkButton to="/vocabulary/review"><Layers className="h-4 w-4" aria-hidden /> Flashcards {due > 0 && `(${due} por repasar)`}</LinkButton>
            <LinkButton to="/vocabulary/quiz" variant="secondary"><Brain className="h-4 w-4" aria-hidden /> Recuperación activa</LinkButton>
          </div>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <LevelFilter value={level} onChange={setLevel} />
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={sel} aria-label="Categoría">
          <option value="all">Todas las categorías</option>
          {data.categories.map((c: string) => <option key={c}>{c}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={sel} aria-label="Estado">
          <option value="all">Todos los estados</option>
          <option value="to_learn">Por aprender</option>
          <option value="developing">En desarrollo</option>
          <option value="mastered">Dominado</option>
        </select>
        <label className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en inglés o español…" className={cx(sel, "w-full pl-9")} aria-label="Buscar palabra" />
        </label>
      </div>
      {words.length === 0 && <Empty>No hay palabras con esos filtros.</Empty>}
      <div className="grid gap-4 md:grid-cols-2">
        {words.map((w: any) => (
          <Card key={w.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-ink">{w.word}</h3>
                  <SpeakButton text={w.word} accent={accent} />
                  <span className="text-sm text-muted">{w.ipa}</span>
                </div>
                <div className="text-sm"><span className="font-medium text-primary">{w.es}</span> <span className="text-muted">· {POS_ES[w.pos]}</span></div>
              </div>
              <div className="flex flex-col items-end gap-1"><LevelBadge level={w.level} /><StatusPill status={w.status} /></div>
            </div>
            <p className="mt-2 text-sm text-ink-2">{w.definition}</p>
            <ul className="mt-2 space-y-1">{w.examples.map((e: string) => <li key={e} className="flex items-center gap-1 text-sm italic text-ink-2"><SpeakButton text={e} accent={accent} /> {e}</li>)}</ul>
            <div className="mt-2 flex flex-wrap gap-1">
              <Badge>{w.category}</Badge>
              {w.synonyms?.length > 0 && <Badge tone="good">≈ {w.synonyms.join(", ")}</Badge>}
              {w.antonyms?.length > 0 && <Badge tone="bad">≠ {w.antonyms.join(", ")}</Badge>}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function VocabReview() {
  const { me } = useAuth();
  const { data, error, loading, reload } = useApi<any>("/vocabulary/review");
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [mode, setMode] = useState<"en-es" | "es-en">("en-es");
  const [typed, setTyped] = useState("");
  const [done, setDone] = useState<{ word: string; q: number }[]>([]);
  const [err, setErr] = useState<ApiError | null>(null);
  const shown = useRef(performance.now());
  const accent = me?.profile.preferred_accent ?? "en-US";
  const deck = useMemo(() => (data ? [...data.due, ...data.new] : []), [data]);
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} />;

  if (i >= deck.length) {
    return (
      <div className="space-y-5">
        <BackLink to="/vocabulary" label="Vocabulary" />
        <Card title="¡Sesión completada!">
          {deck.length === 0 ? <p className="text-ink-2">No tienes tarjetas pendientes. Vuelve más tarde o haz un quiz de recuperación activa.</p> : (
            <>
              <p className="text-ink-2">Repasaste {done.length} palabras. Las que marcaste como difíciles volverán pronto; las fáciles, en más días.</p>
              <ul className="mt-3 flex flex-wrap gap-2">{done.map((d) => <Badge key={d.word} tone={d.q >= 4 ? "good" : d.q === 3 ? "warn" : "bad"}>{d.word}</Badge>)}</ul>
            </>
          )}
          <div className="mt-4 flex gap-2">
            <Button onClick={() => { setI(0); setDone([]); reload(); }}>Nueva sesión</Button>
            <LinkButton to="/vocabulary/quiz" variant="secondary">Quiz de recuperación</LinkButton>
          </div>
        </Card>
      </div>
    );
  }

  const w = deck[i];
  const isNew = i >= data.due.length;
  const rate = async (q: number) => {
    setErr(null);
    try {
      await api("/vocabulary/review", { body: { wordId: w.id, quality: q, durationSec: Math.round((performance.now() - shown.current) / 1000) } });
      setDone((d) => [...d, { word: w.word, q }]);
      setI(i + 1);
      setRevealed(false);
      setTyped("");
      shown.current = performance.now();
    } catch (e) {
      setErr(e as ApiError);
    }
  };
  const typedOk = typed.trim().toLowerCase() === w.word.toLowerCase();

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <BackLink to="/vocabulary" label="Vocabulary" />
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted">Tarjeta {i + 1} de {deck.length} {isNew && <Badge tone="primary">Nueva</Badge>}</span>
        <div className="flex gap-1 text-sm" role="group" aria-label="Modo">
          {(["en-es", "es-en"] as const).map((m) => <button key={m} onClick={() => { setMode(m); setRevealed(false); }} className={cx("rounded-lg px-2 py-1", mode === m ? "bg-primary-soft font-medium text-primary" : "text-ink-2")}>{m === "en-es" ? "EN → ES" : "ES → EN"}</button>)}
        </div>
      </div>
      <Card className="text-center">
        <LevelBadge level={w.level} />
        {mode === "en-es" ? (
          <div className="mt-4">
            <div className="text-3xl font-bold text-ink">{w.word}</div>
            <div className="mt-1 flex items-center justify-center gap-2 text-muted">{w.ipa} <SpeakButton text={w.word} accent={accent} /></div>
            <p className="mt-3 text-sm italic text-ink-2">{w.examples[0]}</p>
          </div>
        ) : (
          <div className="mt-4">
            <div className="text-3xl font-bold text-ink">{w.es}</div>
            <p className="mt-2 text-sm text-ink-2">{w.definition}</p>
            {!revealed && (
              <input value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setRevealed(true)} placeholder="Escribe la palabra en inglés…" className="mt-4 w-full rounded-xl border border-line bg-bg px-3 py-2 text-center text-ink" aria-label="Respuesta" autoFocus />
            )}
          </div>
        )}
        {revealed ? (
          <div className="mt-5 space-y-2 border-t border-line pt-4 text-left">
            {mode === "es-en" && typed && <p className={cx("text-center text-sm font-medium", typedOk ? "text-good" : "text-bad")}>{typedOk ? "¡Correcto!" : `Escribiste: ${typed}`}</p>}
            <div className="text-center text-xl font-semibold text-primary">{mode === "en-es" ? w.es : <>{w.word} <SpeakButton text={w.word} accent={accent} /></>}</div>
            <p className="text-sm text-ink-2">{w.definition}</p>
            <ul className="text-sm italic text-ink-2">{w.examples.map((e: string) => <li key={e}>• {e}</li>)}</ul>
          </div>
        ) : (
          <Button className="mt-5" onClick={() => setRevealed(true)}>Mostrar respuesta</Button>
        )}
      </Card>
      {revealed && (
        <div>
          <p className="mb-2 text-center text-sm text-ink-2">¿Qué tan bien la recordaste?</p>
          <div className="grid grid-cols-4 gap-2">
            {[[1, "Otra vez", "bad"], [3, "Difícil", "warn"], [4, "Bien", "good"], [5, "Fácil", "primary"]].map(([q, l, t]) => (
              <button key={q} onClick={() => rate(q as number)} className={cx("rounded-xl px-2 py-3 text-sm font-medium", t === "bad" && "bg-bad-soft text-bad", t === "warn" && "bg-warn-soft text-warn", t === "good" && "bg-good-soft text-good", t === "primary" && "bg-primary-soft text-primary")}>{l as string}</button>
            ))}
          </div>
        </div>
      )}
      <ErrorBox error={err} />
    </div>
  );
}

export function VocabQuiz() {
  const { me } = useAuth();
  const [level, setLevel] = useState<string>(me?.profile.overall_level ?? "A1");
  const { data, error, loading, reload } = useApi<any>(`/vocabulary/quiz?level=${level}`, [level]);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [result, setResult] = useState<any>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useTimer();
  const submit = async () => {
    setBusy(true);
    try {
      setResult(await api(`/vocabulary/quiz/${data.quizId}`, { body: { answers, durationSec: timer.elapsed() } }));
    } catch (e) {
      setErr(e as ApiError);
    } finally {
      setBusy(false);
    }
  };
  const restart = () => { setAnswers({}); setResult(null); timer.reset(); reload(); };
  return (
    <div className="space-y-5">
      <BackLink to="/vocabulary" label="Vocabulary" />
      <PageHeader title="Recuperación activa" subtitle="Recuerda las palabras sin ver la respuesta: es la forma más eficaz de fijarlas. Las que falles volverán a tus flashcards." />
      <LevelFilter value={level} onChange={(l) => { if (l !== "all") { setLevel(l); setAnswers({}); setResult(null); } }} levels={["A1", "A2", "B1", "B2", "C1", "C2"]} />
      {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} /> : (
        <>
          {result && <ResultSummary score={result.score} correct={result.correct} total={result.total} />}
          <QuestionList questions={data.questions} answers={answers} onChange={(id, v) => setAnswers((a) => ({ ...a, [id]: v }))} results={result?.results} />
          <ErrorBox error={err} />
          {result ? <Button onClick={restart}>Nuevo quiz</Button> : <Button onClick={submit} loading={busy}>Comprobar</Button>}
          <p className="text-xs text-muted"><Link to="/vocabulary" className="text-primary">Explorar el banco de vocabulario</Link></p>
        </>
      )}
    </div>
  );
}
