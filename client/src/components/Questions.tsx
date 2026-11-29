import { useEffect, useState } from "react";
import { CheckCircle2, RotateCcw, Volume2, XCircle } from "lucide-react";
import { cx } from "./ui";
import { speak, type Accent } from "../lib/speech";

export interface PublicQuestion {
  id: string;
  kind: "mcq" | "tf" | "gap" | "order" | "dictation" | "open";
  prompt: string;
  options?: string[];
  words?: string[];
  audioText?: string;
  focus?: string;
}
export interface Result {
  questionId: string;
  correct: boolean | null;
  score: number | null;
  userAnswer: unknown;
  expected: string;
  explanation: string;
  feedback?: string;
}

const FOCUS: Record<string, string> = { main_idea: "Idea principal", detail: "Detalle", vocabulary: "Vocabulario", inference: "Inferencia", grammar: "Gramática", context: "Contexto" };

export function QuestionList({
  questions, answers, onChange, results, accent = "en-US", numbered = true,
}: {
  questions: PublicQuestion[];
  answers: Record<string, unknown>;
  onChange: (id: string, v: unknown) => void;
  results?: Result[] | null;
  accent?: Accent;
  numbered?: boolean;
}) {
  const rmap = new Map((results ?? []).map((r) => [r.questionId, r]));
  return (
    <ol className="space-y-5">
      {questions.map((q, i) => (
        <li key={q.id} className="rounded-xl border border-line bg-surface p-4">
          <div className="mb-3 flex items-start justify-between gap-3">
            <p className="font-medium text-ink">
              {numbered && <span className="mr-2 text-muted">{i + 1}.</span>}
              {q.prompt}
            </p>
            {q.focus && <span className="shrink-0 rounded-md bg-surface-2 px-2 py-0.5 text-xs text-muted">{FOCUS[q.focus] ?? q.focus}</span>}
          </div>
          <QuestionInput q={q} value={answers[q.id]} onChange={(v) => onChange(q.id, v)} disabled={Boolean(results)} accent={accent} />
          {rmap.get(q.id) && <Feedback r={rmap.get(q.id)!} q={q} />}
        </li>
      ))}
    </ol>
  );
}

function QuestionInput({ q, value, onChange, disabled, accent }: { q: PublicQuestion; value: unknown; onChange: (v: unknown) => void; disabled: boolean; accent: Accent }) {
  const base = "w-full rounded-xl border border-line bg-bg px-3 py-2 text-ink placeholder:text-muted disabled:opacity-70";
  switch (q.kind) {
    case "mcq":
      return (
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
          {q.options!.map((o, idx) => (
            <label key={idx} className={cx("flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm", value === idx ? "border-primary bg-primary-soft text-ink" : "border-line text-ink-2 hover:bg-surface-2", disabled && "cursor-default")}>
              <input type="radio" name={q.id} className="accent-[var(--primary)]" checked={value === idx} disabled={disabled} onChange={() => onChange(idx)} />
              {o}
            </label>
          ))}
        </div>
      );
    case "tf":
      return (
        <div className="flex gap-2" role="radiogroup">
          {[true, false].map((b) => (
            <label key={String(b)} className={cx("flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm", value === b ? "border-primary bg-primary-soft" : "border-line hover:bg-surface-2")}>
              <input type="radio" name={q.id} className="accent-[var(--primary)]" checked={value === b} disabled={disabled} onChange={() => onChange(b)} />
              {b ? "True" : "False"}
            </label>
          ))}
        </div>
      );
    case "gap":
      return <input className={base} value={String(value ?? "")} disabled={disabled} onChange={(e) => onChange(e.target.value)} placeholder="Escribe la respuesta…" aria-label="Respuesta" autoComplete="off" spellCheck={false} />;
    case "open":
      return <textarea className={cx(base, "min-h-24")} value={String(value ?? "")} disabled={disabled} onChange={(e) => onChange(e.target.value)} placeholder="Answer in English…" aria-label="Respuesta abierta" />;
    case "dictation":
      return (
        <div className="space-y-2">
          <div className="flex gap-2">
            <button type="button" className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-surface-2" onClick={() => speak(q.audioText!, { accent, rate: 0.9 })}>
              <Volume2 className="h-4 w-4" aria-hidden /> Escuchar
            </button>
            <button type="button" className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-surface-2" onClick={() => speak(q.audioText!, { accent, rate: 0.6 })}>
              <Volume2 className="h-4 w-4" aria-hidden /> Lento
            </button>
          </div>
          <input className={base} value={String(value ?? "")} disabled={disabled} onChange={(e) => onChange(e.target.value)} placeholder="Escribe lo que escuchas…" aria-label="Dictado" autoComplete="off" spellCheck={false} />
        </div>
      );
    case "order":
      return <WordOrder words={q.words!} value={String(value ?? "")} onChange={onChange} disabled={disabled} />;
  }
}

function WordOrder({ words, value, onChange, disabled }: { words: string[]; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const [picked, setPicked] = useState<number[]>([]);
  useEffect(() => {
    if (!value) setPicked([]);
  }, [value]);
  const update = (p: number[]) => {
    setPicked(p);
    onChange(p.map((i) => words[i]).join(" "));
  };
  return (
    <div className="space-y-3">
      <div className="flex min-h-11 flex-wrap gap-2 rounded-xl border border-dashed border-line bg-bg p-2" aria-label="Tu oración">
        {picked.length === 0 && <span className="px-1 py-1 text-sm text-muted">Toca las palabras en orden…</span>}
        {picked.map((i, k) => (
          <button key={k} type="button" disabled={disabled} className="rounded-lg bg-primary px-2.5 py-1 text-sm text-primary-ink" onClick={() => update(picked.filter((_, j) => j !== k))}>
            {words[i]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {words.map((w, i) =>
          picked.includes(i) ? null : (
            <button key={i} type="button" disabled={disabled} className="rounded-lg border border-line bg-surface px-2.5 py-1 text-sm hover:bg-surface-2" onClick={() => update([...picked, i])}>
              {w}
            </button>
          ),
        )}
        {picked.length > 0 && !disabled && (
          <button type="button" className="inline-flex items-center gap-1 px-2 text-sm text-muted hover:text-ink" onClick={() => update([])}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reiniciar
          </button>
        )}
      </div>
    </div>
  );
}

function Feedback({ r, q }: { r: Result; q: PublicQuestion }) {
  const userText =
    q.kind === "mcq" && typeof r.userAnswer === "number" ? q.options![r.userAnswer] : q.kind === "tf" && typeof r.userAnswer === "boolean" ? (r.userAnswer ? "True" : "False") : r.userAnswer ? String(r.userAnswer) : "—";
  if (r.correct === null)
    return (
      <div className="mt-3 rounded-xl bg-surface-2 p-3 text-sm text-ink-2">
        <div className="font-medium text-ink">Respuesta modelo: <span className="font-normal">{r.expected}</span></div>
        <div className="mt-1">{r.explanation}</div>
        {r.feedback && <div className="mt-1">{r.feedback}</div>}
      </div>
    );
  return (
    <div className={cx("mt-3 rounded-xl p-3 text-sm", r.correct ? "bg-good-soft" : "bg-bad-soft")}>
      <div className={cx("flex items-center gap-2 font-medium", r.correct ? "text-good" : "text-bad")}>
        {r.correct ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <XCircle className="h-4 w-4" aria-hidden />}
        {r.correct ? "Correcto" : "Incorrecto"}
        {q.kind === "dictation" && r.score !== null && <span className="font-normal">({Math.round(r.score * 100)}% de precisión)</span>}
        {q.kind === "open" && r.score !== null && <span className="font-normal">({Math.round(r.score * 100)}/100)</span>}
      </div>
      {!r.correct && (
        <div className="mt-1 text-ink-2">
          Tu respuesta: <span className="text-ink">{userText}</span> · Correcta: <span className="font-medium text-ink">{r.expected}</span>
        </div>
      )}
      <div className="mt-1 text-ink-2">{r.explanation}</div>
      {r.feedback && <div className="mt-1 text-ink-2">{r.feedback}</div>}
    </div>
  );
}

export function ResultSummary({ score, correct, total, levelUp, note }: { score: number | null; correct: number; total: number; levelUp?: { skill: string; from: string; to: string }; note?: string | null }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5" role="status">
      <div className="flex flex-wrap items-center gap-4">
        <div className="text-3xl font-bold text-ink">{score === null ? "—" : `${score}%`}</div>
        <div className="text-sm text-ink-2">
          {total > 0 ? `${correct} de ${total} respuestas correctas` : "Sin preguntas puntuables"}
          <div className="text-xs text-muted">Revisa las explicaciones de cada respuesta: cada error es una oportunidad de aprendizaje.</div>
        </div>
      </div>
      {levelUp && (
        <div className="mt-3 rounded-xl bg-good-soft p-3 text-sm font-medium text-good">
          🎉 ¡Tu nivel de {levelUp.skill} subió de {levelUp.from} a {levelUp.to}! Tus resultados recientes son consistentemente altos.
        </div>
      )}
      {note && <div className="mt-3 text-sm text-warn">{note}</div>}
    </div>
  );
}
