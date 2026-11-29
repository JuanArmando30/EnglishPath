import { useEffect } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useApi, fmtDate } from "../lib/hooks";
import { useAuth } from "../lib/auth";
import { SpeakButton } from "../components/Audio";
import { QuestionList, ResultSummary, type PublicQuestion } from "../components/Questions";
import { Button, Card, ErrorBox, LevelBadge, PageHeader, Spinner, StatusPill, cx } from "../components/ui";
import { BackLink, useActivitySubmit } from "./Reading";

export function GrammarList() {
  const { data, error, loading, reload } = useApi<any[]>("/grammar");
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const levels = [...new Set(data!.map((g) => g.level))];
  const counts = { mastered: data!.filter((g) => g.status === "mastered").length, developing: data!.filter((g) => g.status === "developing").length };
  return (
    <div>
      <PageHeader title="Grammar" subtitle={`${counts.mastered} dominados · ${counts.developing} en desarrollo · ${data!.length - counts.mastered - counts.developing} por aprender`} />
      <p className="mb-6 max-w-3xl text-sm text-ink-2">
        Cada tema incluye explicación, estructura, ejemplos, errores comunes, práctica y una evaluación de unidad. Un tema solo se marca como <strong>dominado</strong> cuando demuestras resultados consistentes en varias actividades (incluida la evaluación) y en días distintos.
      </p>
      <div className="space-y-6">
        {levels.map((l) => (
          <div key={l}>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-ink"><LevelBadge level={l} /> Nivel {l}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data!.filter((g) => g.level === l).map((g) => (
                <Link key={g.id} to={`/grammar/${g.id}`} className="rounded-2xl border border-line bg-surface p-4 hover:border-primary">
                  <div className="flex items-start justify-between gap-2"><h3 className="font-medium text-ink">{g.title}</h3><StatusPill status={g.status} /></div>
                  <p className="mt-1 text-sm text-ink-2">{g.summary}</p>
                  {g.evidence > 0 && <div className="mt-2 text-xs text-muted">{g.evidence} evidencias · promedio reciente {g.recentAvg}%</div>}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GrammarTopic() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "lesson";
  const { me } = useAuth();
  const { data, error, loading, setData } = useApi<any>(`/grammar/${id}`, [id]);
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  const tabs = [["lesson", "Lección"], ["practice", "Práctica"], ["quiz", "Evaluación de unidad"]];
  const accent = me?.profile.preferred_accent ?? "en-US";

  return (
    <div className="space-y-5">
      <BackLink to="/grammar" label="Grammar" />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-ink">{data.title}</h1>
        <LevelBadge level={data.level} />
        <StatusPill status={data.mastery.status} />
      </div>
      <div className="flex gap-1 border-b border-line" role="tablist">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setParams({ tab: k })} className={cx("-mb-px border-b-2 px-4 py-2 text-sm font-medium", tab === k ? "border-primary text-primary" : "border-transparent text-ink-2 hover:text-ink")}>{l}</button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {tab === "lesson" && (
            <>
              <Card title="Explicación"><p className="leading-relaxed text-ink">{data.explanation}</p></Card>
              <Card title="Estructura">
                <ul className="space-y-2">{data.structure.map((s: string) => <li key={s} className="rounded-xl bg-surface-2 px-3 py-2 font-mono text-sm text-ink">{s}</li>)}</ul>
              </Card>
              <Card title="Ejemplos">
                <ul className="space-y-2">
                  {data.examples.map((e: any) => (
                    <li key={e.en} className="flex items-start gap-2">
                      <SpeakButton text={e.en} accent={accent} />
                      <div><div className="font-medium text-ink">{e.en}</div><div className="text-sm text-ink-2">{e.es}</div></div>
                    </li>
                  ))}
                </ul>
              </Card>
              <Card title="Errores comunes">
                <ul className="space-y-3">
                  {data.commonErrors.map((e: any) => (
                    <li key={e.wrong} className="text-sm">
                      <div><span className="text-bad line-through">✗ {e.wrong}</span></div>
                      <div><span className="font-medium text-good">✓ {e.right}</span></div>
                      <div className="text-ink-2">{e.why}</div>
                    </li>
                  ))}
                </ul>
              </Card>
              <Button onClick={() => setParams({ tab: "practice" })}>Practicar este tema</Button>
            </>
          )}
          {tab === "practice" && <Practice key={`p-${id}`} id={id!} questions={data.exercises} onMastery={(m) => setData({ ...data, mastery: m })} />}
          {tab === "quiz" && <Quiz key={`q-${id}`} id={id!} onMastery={(m) => setData({ ...data, mastery: m })} />}
        </div>
        <MasteryPanel m={data.mastery} />
      </div>
    </div>
  );
}

function Practice({ id, questions, onMastery }: { id: string; questions: PublicQuestion[]; onMastery: (m: any) => void }) {
  const s = useActivitySubmit(`/grammar/${id}/practice`);
  const [, setParams] = useSearchParams();
  const submit = () => s.submit();
  const attemptId = s.result?.attemptId;
  useEffect(() => {
    if (attemptId && s.result?.mastery) onMastery(s.result.mastery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId]);
  return (
    <div className="space-y-4">
      {s.result && <ResultSummary score={s.result.score} correct={s.result.correct} total={s.result.total} />}
      <QuestionList questions={questions} answers={s.answers} onChange={s.set} results={s.result?.results} />
      <ErrorBox error={s.error} />
      {s.result ? (
        <div className="flex gap-3">
          <Button variant="secondary" onClick={s.retry}>Repetir práctica</Button>
          <Button onClick={() => setParams({ tab: "quiz" })}>Ir a la evaluación de unidad</Button>
        </div>
      ) : (
        <Button onClick={submit} loading={s.submitting} disabled={!s.answered}>Comprobar</Button>
      )}
    </div>
  );
}

function Quiz({ id, onMastery }: { id: string; onMastery: (m: any) => void }) {
  const { data, error, loading } = useApi<any>(`/grammar/${id}/quiz`, [id]);
  const s = useActivitySubmit(`/grammar/${id}/quiz`);
  const attemptId = s.result?.attemptId;
  useEffect(() => {
    if (attemptId && s.result?.mastery) onMastery(s.result.mastery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId]);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">Esta evaluación usa preguntas distintas a las de la práctica y cuenta como evidencia de evaluación para el dominio del tema.</p>
      {s.result && <ResultSummary score={s.result.score} correct={s.result.correct} total={s.result.total} />}
      <QuestionList questions={data.questions} answers={s.answers} onChange={s.set} results={s.result?.results} />
      <ErrorBox error={s.error} />
      {s.result ? <Button variant="secondary" onClick={s.retry}>Volver a intentar</Button> : <Button onClick={s.submit} loading={s.submitting} disabled={!s.answered}>Enviar evaluación</Button>}
    </div>
  );
}

function MasteryPanel({ m }: { m: any }) {
  return (
    <Card title="Tu dominio del tema" className="h-fit lg:sticky lg:top-20">
      <StatusPill status={m.status} />
      {m.evidence.length > 0 && <div className="mt-2 text-sm text-ink-2">Promedio reciente: <strong className="text-ink">{m.recentAvg}%</strong></div>}
      {m.pending.length > 0 && (
        <>
          <div className="mt-4 text-sm font-medium text-ink">Para dominarlo te falta:</div>
          <ul className="mt-1 space-y-1 text-sm text-ink-2">{m.pending.map((p: string) => <li key={p}>• {p}</li>)}</ul>
        </>
      )}
      {m.status === "mastered" && <p className="mt-3 text-sm text-good">Has demostrado un desempeño consistente en distintas evaluaciones. ¡Excelente!</p>}
      {m.evidence.length > 0 && (
        <>
          <div className="mt-4 text-sm font-medium text-ink">Historial de evidencias</div>
          <ul className="mt-1 space-y-1 text-xs text-ink-2">
            {[...m.evidence].reverse().slice(0, 8).map((e: any, i: number) => (
              <li key={i} className="flex justify-between"><span>{e.source === "assessment" ? "📝 Evaluación" : "✏️ Práctica"} · {fmtDate(e.created_at)}</span><span className="font-medium text-ink">{Math.round(e.score)}%</span></li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
