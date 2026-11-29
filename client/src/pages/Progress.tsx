import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { useApi, fmtDate, fmtMinutes, SKILL_LABEL } from "../lib/hooks";
import { MinutesBars, SkillTrend } from "../components/Charts";
import { QuestionList, ResultSummary } from "../components/Questions";
import { Badge, Button, Card, ErrorBox, LevelBadge, PageHeader, ProgressBar, Spinner, Stat, StatusPill, cx } from "../components/ui";
import { BackLink, useActivitySubmit } from "./Reading";

const FOCUS: Record<string, string> = {
  main_idea: "Idea principal", detail: "Detalles", vocabulary: "Vocabulario en contexto", inference: "Inferencia", grammar: "Gramática en contexto", context: "Contexto",
  grammar_w: "Gramática", spelling: "Ortografía", word_order: "Orden de palabras", coherence: "Coherencia", cohesion: "Cohesión", naturalness: "Naturalidad", task_completion: "Cumplimiento de la tarea",
  intelligibility: "Inteligibilidad", sentence_construction: "Construcción de oraciones", clarity: "Claridad",
};
const TYPE_ES: Record<string, string> = { placement: "Colocación", diagnostic: "Diagnóstico", progress: "Prueba de progreso", level: "Examen de nivel", unit: "Evaluación de unidad" };

export function ProgressPage() {
  const { data, error, loading, reload } = useApi<any>("/progress");
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "overview";
  const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const tabs = [["overview", "Resumen"], ["skills", "Competencias"], ["knowledge", "Conocimientos"], ["errors", "Errores"], ["history", "Evaluaciones"]];

  return (
    <div className="space-y-6">
      <PageHeader title="Progress" subtitle="Qué has aprendido, qué dominas y qué necesitas reforzar — basado en evidencias de desempeño." />
      <div className="flex gap-1 overflow-x-auto border-b border-line" role="tablist">
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setParams({ tab: k })} className={cx("-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium", tab === k ? "border-primary text-primary" : "border-transparent text-ink-2 hover:text-ink")}>{l}</button>)}
      </div>

      {tab === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Nivel general" value={data.levels.overall} />
            <Stat label="Tiempo total" value={fmtMinutes(data.totals.minutes)} hint={`${data.streak.current} ${data.streak.current === 1 ? "día" : "días"} de racha · mejor ${data.streak.best}`} />
            <Stat label="Ejercicios" value={data.totals.exercises} hint={`${data.totals.lessons} lecciones/actividades distintas`} />
            <Stat label="Aciertos" value={data.totals.accuracy === null ? "—" : `${data.totals.accuracy}%`} hint={`${data.totals.correct} respuestas correctas`} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(["reading", "listening", "writing", "speaking"] as const).map((s, i) => (
              <Card key={s}>
                <div className="flex items-center justify-between"><span className="font-semibold text-ink">{SKILL_LABEL[s]}</span><LevelBadge level={data.skills[s].level} /></div>
                <div className="mt-3"><ProgressBar value={data.skills[s].progress} label="Avance del nivel" color={`var(--series-${i + 1})`} /></div>
                <div className="mt-2 text-xs text-muted">{data.skills[s].activities} actividades · promedio {data.skills[s].average ?? "—"}{data.skills[s].average !== null && "%"}</div>
              </Card>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Fortalezas">
              {data.strengths.length ? <ul className="space-y-1 text-sm">{data.strengths.map((s: any) => <li key={s.skill}>💪 <strong className="text-ink">{SKILL_LABEL[s.skill]}</strong> <span className="text-ink-2">— promedio reciente {s.avg}%</span></li>)}</ul> : <p className="text-sm text-muted">Completa más actividades para identificar tus fortalezas.</p>}
            </Card>
            <Card title="Necesitas reforzar">
              {data.weaknesses.length ? <ul className="space-y-1 text-sm">{data.weaknesses.map((s: any) => <li key={s.skill}>🎯 <Link to={`/${s.skill}`} className="font-semibold text-primary">{SKILL_LABEL[s.skill]}</Link> <span className="text-ink-2">— promedio reciente {s.avg}%</span></li>)}</ul> : <p className="text-sm text-muted">Sin debilidades detectadas por ahora.</p>}
            </Card>
          </div>
          <Card
            title="Evolución del desempeño"
            action={<div className="flex gap-1 text-sm" role="group">{(["weekly", "monthly"] as const).map((p) => <button key={p} onClick={() => setPeriod(p)} className={cx("rounded-lg px-2 py-1", period === p ? "bg-primary-soft font-medium text-primary" : "text-ink-2")}>{p === "weekly" ? "Semanal" : "Mensual"}</button>)}</div>}
          >
            <SkillTrend data={data[period]} />
          </Card>
          <Card title={`Tiempo de estudio (${period === "weekly" ? "por semana" : "por mes"})`}><MinutesBars data={data[period]} /></Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Vocabulario">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div><div className="text-2xl font-bold text-good">{data.vocabulary.mastered}</div><div className="text-xs text-muted">Dominadas</div></div>
                <div><div className="text-2xl font-bold text-warn">{data.vocabulary.developing}</div><div className="text-xs text-muted">En desarrollo</div></div>
                <div><div className="text-2xl font-bold text-ink-2">{data.vocabulary.toLearn}</div><div className="text-xs text-muted">Por aprender</div></div>
              </div>
            </Card>
            <Card title="Gramática">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div><div className="text-2xl font-bold text-good">{data.grammar.mastered}</div><div className="text-xs text-muted">Dominados</div></div>
                <div><div className="text-2xl font-bold text-warn">{data.grammar.developing}</div><div className="text-xs text-muted">En desarrollo</div></div>
                <div><div className="text-2xl font-bold text-ink-2">{data.grammar.toLearn}</div><div className="text-xs text-muted">Por aprender</div></div>
              </div>
            </Card>
          </div>
          {data.levelHistory.length > 0 && (
            <Card title="Historial de niveles">
              <ul className="space-y-1 text-sm">{[...data.levelHistory].reverse().map((h: any, i: number) => <li key={i} className="flex flex-wrap gap-2"><span className="text-muted">{fmtDate(h.created_at)}</span><span className="text-ink">{h.skill === "overall" ? "General" : SKILL_LABEL[h.skill]} → <LevelBadge level={h.level} /></span><span className="text-ink-2">{h.reason}</span></li>)}</ul>
            </Card>
          )}
        </>
      )}

      {tab === "skills" && (
        <Card title="Competencias por habilidad (sistema de dominio)">
          {data.competencies.length === 0 ? <p className="text-sm text-muted">Todavía no hay evidencias. Las competencias aparecen al completar actividades de Reading, Listening, Writing y Speaking.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-line text-left text-xs uppercase text-muted"><th className="py-2">Habilidad</th><th>Nivel</th><th>Competencia</th><th>Evidencias</th><th>Promedio</th><th>Estado</th></tr></thead>
                <tbody>
                  {data.competencies.map((c: any) => (
                    <tr key={c.item_id} className="border-b border-line last:border-0">
                      <td className="py-2 text-ink">{SKILL_LABEL[c.skill]}</td><td><LevelBadge level={c.level} /></td><td className="text-ink-2">{FOCUS[c.focus] ?? c.focus}</td><td className="text-ink-2">{c.evidence_count}</td><td className="text-ink">{c.recent_avg}%</td><td><StatusPill status={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === "knowledge" && (
        <Card title="Temas gramaticales">
          <div className="grid gap-2 sm:grid-cols-2">
            {data.grammar.topics.map((t: any) => (
              <Link key={t.id} to={`/grammar/${t.id}`} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-sm hover:bg-surface-2">
                <span className="flex items-center gap-2"><LevelBadge level={t.level} /> <span className="text-ink">{t.title}</span></span>
                <span className="flex items-center gap-2">{t.status !== "to_learn" && <span className="text-xs text-muted">{t.recentAvg}%</span>}<StatusPill status={t.status} /></span>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {tab === "errors" && <ErrorsTab frequent={data.frequentErrors} />}

      {tab === "history" && (
        <Card title="Historial de evaluaciones">
          {data.evaluations.length === 0 ? <p className="text-sm text-muted">Sin evaluaciones aún.</p> : (
            <ul className="divide-y divide-line">
              {data.evaluations.map((e: any) => (
                <li key={e.id}>
                  <Link to={`/evaluations/${e.id}`} className="flex flex-wrap items-center gap-3 py-3 text-sm hover:opacity-80">
                    <Badge tone={e.type === "level" ? "primary" : "neutral"}>{TYPE_ES[e.type]}</Badge>
                    {e.level && <LevelBadge level={e.level} />}
                    <span className="font-semibold text-ink">{e.score === null ? "—" : `${Math.round(e.score)}%`}</span>
                    {e.passed !== null && <Badge tone={e.passed ? "good" : "bad"}>{e.passed ? "Aprobado" : "No aprobado"}</Badge>}
                    <span className="ml-auto text-xs text-muted">{fmtDate(e.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}

function ErrorsTab({ frequent }: { frequent: any[] }) {
  const { data, error, loading } = useApi<any>("/errors");
  const custom = useApi<any[]>("/custom-exercises");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const nav = useNavigate();
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  const generate = async (category: string) => {
    setBusy(category);
    setErr(null);
    try {
      const r = await api<any>("/custom-exercises", { body: { category } });
      nav(`/practice/${r.id}`);
    } catch (e) {
      setErr(e as ApiError);
    } finally {
      setBusy(null);
    }
  };
  const max = Math.max(1, ...frequent.map((f) => f.count));
  return (
    <div className="space-y-4">
      <Card title="Errores más frecuentes (últimos 90 días)">
        {frequent.length === 0 ? <p className="text-sm text-muted">No hay errores registrados. ¡Sigue practicando!</p> : (
          <ul className="space-y-3">
            {frequent.map((f) => (
              <li key={f.category}>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-ink">{f.category}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-muted">{f.count} veces</span>
                    {f.grammar_topic && <Link to={`/grammar/${f.grammar_topic}`} className="text-xs font-medium text-primary">Repasar tema</Link>}
                    {data.aiEnabled && <Button size="sm" variant="secondary" loading={busy === f.category} onClick={() => generate(f.category)}>Ejercicios personalizados</Button>}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-surface-2"><div className="h-2 rounded-full" style={{ width: `${(f.count / max) * 100}%`, background: "var(--series-2)" }} /></div>
              </li>
            ))}
          </ul>
        )}
        {!data.aiEnabled && frequent.length > 0 && <p className="mt-3 text-xs text-muted">Con la IA configurada podrás generar ejercicios personalizados a partir de tus errores reales.</p>}
        <div className="mt-3"><ErrorBox error={err} /></div>
      </Card>
      {(custom.data?.length ?? 0) > 0 && (
        <Card title="Tus ejercicios personalizados">
          <ul className="divide-y divide-line text-sm">{custom.data!.map((c) => <li key={c.id} className="flex justify-between py-2"><Link to={`/practice/${c.id}`} className="text-primary">{c.title ?? c.category}</Link><span className="text-xs text-muted">{c.completed ? "✅ Completado" : "Pendiente"} · {fmtDate(c.created_at)}</span></li>)}</ul>
        </Card>
      )}
      <Card title="Registro reciente de errores">
        <ul className="divide-y divide-line text-sm">
          {data.recent.slice(0, 40).map((e: any) => (
            <li key={e.id} className="py-2">
              <div className="flex flex-wrap items-center gap-2"><Badge>{SKILL_LABEL[e.skill] ?? e.skill}</Badge><span className="text-ink-2">{e.category}</span><span className="ml-auto text-xs text-muted">{fmtDate(e.created_at)}</span></div>
              {e.original && <div className="mt-1"><span className="text-bad line-through">{e.original}</span>{e.correction && <> → <span className="text-good">{e.correction}</span></>}</div>}
              {e.explanation && <div className="text-xs text-ink-2">{e.explanation}</div>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function CustomExercise() {
  const { id } = useParams();
  const { data, error, loading } = useApi<any>(`/custom-exercises/${id}`, [id]);
  const s = useActivitySubmit(`/custom-exercises/${id}/submit`);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  return (
    <div className="space-y-5">
      <BackLink to="/progress?tab=errors" label="Errores" />
      <PageHeader title={data.title} subtitle={`Refuerzo personalizado: ${data.category}`} />
      <Card title="Recuerda"><p className="text-sm text-ink">{data.explanation}</p></Card>
      {s.result && <ResultSummary score={s.result.score} correct={s.result.correct} total={s.result.total} />}
      <QuestionList questions={data.questions} answers={s.answers} onChange={s.set} results={s.result?.results} />
      <ErrorBox error={s.error} />
      {s.result ? <Button variant="secondary" onClick={s.retry}>Repetir</Button> : <Button onClick={s.submit} loading={s.submitting} disabled={!s.answered}>Comprobar</Button>}
    </div>
  );
}
