import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useApi, useTimer } from "../lib/hooks";
import { useAuth } from "../lib/auth";
import { InteractiveText } from "../components/WordLookup";
import { QuestionList, ResultSummary } from "../components/Questions";
import { Button, Card, ErrorBox, LevelBadge, Spinner } from "../components/ui";

export function useActivitySubmit(path: string) {
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const timer = useTimer();
  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      setResult(await api(path, { body: { answers, durationSec: timer.elapsed() } }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setSubmitting(false);
    }
  };
  const retry = () => {
    setAnswers({});
    setResult(null);
    timer.reset();
    window.scrollTo({ top: 0 });
  };
  return { answered: Object.values(answers).some((v) => v !== "" && v !== null && v !== undefined), answers, set:(id: string, v: unknown) => setAnswers((a) => ({ ...a, [id]: v })), result, error, submitting, submit, retry };
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return <Link to={to} className="mb-4 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink"><ArrowLeft className="h-4 w-4" aria-hidden /> {label}</Link>;
}

export function ReadingActivity() {
  const { id } = useParams();
  const { me } = useAuth();
  const { data, error, loading } = useApi<any>(`/reading/${id}`, [id]);
  const s = useActivitySubmit(`/reading/${id}/submit`);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  const answered = Object.keys(s.answers).length;

  return (
    <div className="space-y-5">
      <BackLink to="/reading" label="Lecturas" />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-ink">{data.title}</h1>
        <LevelBadge level={data.level} />
        <span className="text-sm text-muted">{data.topic}</span>
      </div>
      {s.result && <ResultSummary score={s.result.score} correct={s.result.correct} total={s.result.total} levelUp={s.result.levelUp} note={s.result.openNote} />}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
          <InteractiveText text={data.text} accent={me?.profile.preferred_accent} />
        </Card>
        <div className="space-y-4">
          <QuestionList questions={data.questions} answers={s.answers} onChange={s.set} results={s.result?.results} />
          <ErrorBox error={s.error} />
          {s.result ? (
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={s.retry}>Intentar de nuevo</Button>
              <Link to="/reading" className="inline-flex items-center rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-ink">Siguiente lectura</Link>
            </div>
          ) : (
            <Button onClick={s.submit} loading={s.submitting} disabled={answered === 0}>Comprobar respuestas ({answered}/{data.questions.length})</Button>
          )}
        </div>
      </div>
    </div>
  );
}
