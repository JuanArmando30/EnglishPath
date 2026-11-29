import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useApi } from "../lib/hooks";
import { ACCENT_NAMES, decodeLines } from "../lib/speech";
import { DialoguePlayer, SpeakButton } from "../components/Audio";
import { QuestionList, ResultSummary } from "../components/Questions";
import { Button, Card, ErrorBox, LevelBadge, Spinner } from "../components/ui";
import { BackLink, useActivitySubmit } from "./Reading";

export function ListeningActivity() {
  const { id } = useParams();
  const { data, error, loading } = useApi<any>(`/listening/${id}`, [id]);
  const s = useActivitySubmit(`/listening/${id}/submit`);
  const lines = useMemo(() => (data ? decodeLines(data.audio) : []), [data]);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  const answered = Object.keys(s.answers).length;

  return (
    <div className="space-y-5">
      <BackLink to="/listening" label="Listening" />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-ink">{data.title}</h1>
        <LevelBadge level={data.level} />
        <span className="text-sm text-muted">Acento {ACCENT_NAMES[data.accent as keyof typeof ACCENT_NAMES]}</span>
      </div>
      <p className="text-sm text-ink-2">Escucha el audio las veces que necesites (puedes reducir la velocidad) y responde. La transcripción aparecerá al terminar.</p>
      <DialoguePlayer lines={lines} accent={data.accent} audioUrl={data.audioUrl} />
      {s.result && <ResultSummary score={s.result.score} correct={s.result.correct} total={s.result.total} levelUp={s.result.levelUp} note={s.result.openNote} />}
      <QuestionList questions={data.questions} answers={s.answers} onChange={s.set} results={s.result?.results} accent={data.accent} />
      <ErrorBox error={s.error} />
      {s.result ? (
        <>
          <Card title="Transcripción">
            <dl className="space-y-2">
              {s.result.transcript.map((l: any, i: number) => (
                <div key={i} className="flex gap-3">
                  <dt className="w-6 shrink-0 font-bold text-muted">{l.speaker}</dt>
                  <dd className="flex-1 text-ink">{l.text} <SpeakButton text={l.text} accent={data.accent} /></dd>
                </div>
              ))}
            </dl>
          </Card>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={s.retry}>Intentar de nuevo</Button>
            <Link to="/listening" className="inline-flex items-center rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-ink">Siguiente audio</Link>
          </div>
        </>
      ) : (
        <Button onClick={s.submit} loading={s.submitting} disabled={answered === 0}>Comprobar respuestas ({answered}/{data.questions.length})</Button>
      )}
    </div>
  );
}
