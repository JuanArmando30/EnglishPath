import { useMemo, useState } from "react";
import { api, ApiError } from "../lib/api";
import { useTimer } from "../lib/hooks";
import { decodeLines, type Accent, type RecordingResult } from "../lib/speech";
import { QuestionList, type PublicQuestion, type Result } from "./Questions";
import { DialoguePlayer, Recorder, SpeakButton } from "./Audio";
import { Button, Card, ErrorBox, Notice, cx } from "./ui";

export interface ExamData {
  sessionId: number;
  type: string;
  level: string | null;
  aiEnabled: boolean;
  sections: {
    grammar?: PublicQuestion[];
    vocabulary?: PublicQuestion[];
    reading?: { contentId: string; title: string; text: string; questions: PublicQuestion[] }[];
    listening?: { contentId: string; title: string; accent: Accent; audio: string; questions: PublicQuestion[] }[];
    writing?: { title: string; instructions: string; minWords: number; optional: boolean };
    speaking?: { target: string; optional: boolean };
  };
}

const LABELS: Record<string, string> = { grammar: "Grammar", vocabulary: "Vocabulary", reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking" };

export function ExamBody({ exam, onSubmitted }: { exam: ExamData; onSubmitted: (result: any) => void }) {
  const steps = useMemo(() => (Object.keys(LABELS) as (keyof ExamData["sections"])[]).filter((k) => exam.sections[k] && (!Array.isArray(exam.sections[k]) || (exam.sections[k] as unknown[]).length)), [exam]);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [writing, setWriting] = useState("");
  const [speech, setSpeech] = useState<RecordingResult | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const timer = useTimer();
  const set = (id: string, v: unknown) => setAnswers((a) => ({ ...a, [id]: v }));
  const key = steps[step];
  const results: Result[] | null = null;

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const r = await api(`/evaluations/${exam.sessionId}/submit`, {
        body: { answers, writingText: writing || undefined, speakingTranscript: speech?.transcript || undefined, durationSec: timer.elapsed() },
      });
      onSubmitted(r);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setSubmitting(false);
    }
  };

  const words = writing.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="space-y-5">
      <nav className="flex flex-wrap gap-2" aria-label="Secciones">
        {steps.map((s, i) => (
          <button key={s} onClick={() => setStep(i)} className={cx("rounded-lg px-3 py-1.5 text-sm", i === step ? "bg-primary text-primary-ink" : "bg-surface-2 text-ink-2")} aria-current={i === step}>
            {i + 1}. {LABELS[s]}
          </button>
        ))}
      </nav>

      {(key === "grammar" || key === "vocabulary") && (
        <QuestionList questions={exam.sections[key]!} answers={answers} onChange={set} results={results} />
      )}
      {key === "reading" &&
        exam.sections.reading!.map((r) => (
          <div key={r.contentId} className="space-y-4">
            <Card title={r.title}><div className="reading-text whitespace-pre-line text-ink">{r.text}</div></Card>
            <QuestionList questions={r.questions} answers={answers} onChange={set} />
          </div>
        ))}
      {key === "listening" &&
        exam.sections.listening!.map((l) => (
          <div key={l.contentId} className="space-y-4">
            <DialoguePlayer lines={decodeLines(l.audio)} accent={l.accent} />
            <QuestionList questions={l.questions} answers={answers} onChange={set} accent={l.accent} />
          </div>
        ))}
      {key === "writing" && (
        <Card title={exam.sections.writing!.title}>
          <p className="mb-3 text-sm text-ink-2">{exam.sections.writing!.instructions}</p>
          {exam.sections.writing!.optional && <p className="mb-3 text-xs text-muted">Sección opcional: mejora la precisión de tu diagnóstico.</p>}
          {!exam.aiEnabled && <div className="mb-3"><Notice tone="warn">La IA no está configurada: esta sección se registrará como "no evaluada" (no se inventará una puntuación).</Notice></div>}
          <textarea value={writing} onChange={(e) => setWriting(e.target.value)} className="min-h-48 w-full rounded-xl border border-line bg-bg p-3 text-ink" placeholder="Write here…" aria-label="Texto" />
          <div className="mt-1 text-xs text-muted">{words} palabras · mínimo {exam.sections.writing!.minWords}</div>
        </Card>
      )}
      {key === "speaking" && (
        <Card title="Speaking: lee en voz alta">
          <p className="mb-2 text-sm text-ink-2">Pulsa grabar y lee el texto con claridad.{exam.sections.speaking!.optional && " (Opcional)"}</p>
          <blockquote className="mb-3 rounded-xl bg-surface-2 p-4 text-lg text-ink">
            {exam.sections.speaking!.target} <SpeakButton text={exam.sections.speaking!.target} label="modelo" />
          </blockquote>
          <Recorder onDone={setSpeech} />
          {speech && (
            <p className="mt-3 text-sm text-ink-2">
              {speech.transcript ? <>Transcripción: <em className="text-ink">{speech.transcript}</em></> : "No se reconoció habla. Puedes volver a grabar."}
            </p>
          )}
        </Card>
      )}

      <ErrorBox error={error} />
      <div className="flex flex-wrap justify-between gap-3">
        <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>Anterior</Button>
        {step < steps.length - 1 ? (
          <Button onClick={() => { setStep((s) => s + 1); window.scrollTo({ top: 0 }); }}>Siguiente sección</Button>
        ) : (
          <Button onClick={submit} loading={submitting}>Enviar evaluación</Button>
        )}
      </div>
    </div>
  );
}
