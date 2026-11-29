import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Award, ClipboardCheck, Printer, RefreshCcw, TrendingUp } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useApi, fmtDate, SKILL_LABEL } from "../lib/hooks";
import { useAuth } from "../lib/auth";
import { ExamBody, type ExamData } from "../components/Exam";
import { WritingFeedbackView } from "./Writing";
import { AINotice, Badge, Button, Card, ErrorBox, LevelBadge, Notice, PageHeader, ProgressBar, ScoreRing, Spinner } from "../components/ui";
import { BackLink } from "./Reading";

const TYPE_ES: Record<string, string> = { placement: "Colocación", diagnostic: "Diagnóstico periódico", progress: "Prueba de progreso", level: "Examen de nivel", unit: "Evaluación de unidad" };
const SECTION_ES: Record<string, string> = { grammar: "Grammar", vocabulary: "Vocabulary", reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking" };

export function EvaluationsPage() {
  const { data, error, loading, reload } = useApi<any>("/evaluations");
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const r = data.readiness;
  return (
    <div className="space-y-6">
      <PageHeader title="Evaluations" subtitle="Evaluaciones periódicas para comprobar tu aprendizaje real y comparar tus resultados en el tiempo." />
      <div className="grid gap-4 md:grid-cols-3">
        <Card title={<span className="flex items-center gap-2"><Award className="h-4 w-4" aria-hidden /> Examen de nivel {data.currentLevel}</span>}>
          <p className="text-sm text-ink-2">Evaluación integral de las cuatro habilidades + gramática y vocabulario. Al aprobarla obtienes el certificado interno y avanzas de nivel.</p>
          <ul className="mt-3 space-y-1 text-xs">{r.criteria.map((c: any) => <li key={c.key} className={c.met ? "text-good" : "text-ink-2"}>{c.met ? "✅" : "⬜"} {c.label}</li>)}</ul>
          <div className="mt-4">{r.ready ? <Link to="/evaluations/exam/level" className="inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-ink">Comenzar examen</Link> : <p className="text-xs text-muted">Se habilita al cumplir los criterios de dominio.</p>}</div>
        </Card>
        <Card title={<span className="flex items-center gap-2"><TrendingUp className="h-4 w-4" aria-hidden /> Prueba de progreso</span>}>
          <p className="text-sm text-ink-2">Prueba breve de tu nivel actual (gramática, vocabulario, lectura y audio). Cuenta como evidencia de evaluación y se compara con la anterior.</p>
          <Link to="/evaluations/exam/progress" className="mt-4 inline-flex rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-2">Comenzar ({data.currentLevel})</Link>
        </Card>
        <Card title={<span className="flex items-center gap-2"><RefreshCcw className="h-4 w-4" aria-hidden /> Diagnóstico periódico</span>}>
          <p className="text-sm text-ink-2">Repite la prueba de colocación (A1–C2) para comparar tu nivel con tu diagnóstico anterior. Recomendado cada mes.</p>
          <Link to="/evaluations/exam/diagnostic" className="mt-4 inline-flex rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-2">Comenzar diagnóstico</Link>
        </Card>
      </div>
      {!data.aiEnabled && <Notice tone="warn">Sin IA configurada, la sección de Writing de los exámenes se marcará como "no evaluada". Las demás secciones se califican automáticamente.</Notice>}
      {data.certificates.length > 0 && (
        <Card title="Certificados internos">
          <div className="flex flex-wrap gap-3">{data.certificates.map((c: any) => <Link key={c.id} to={`/evaluations/${c.evaluation_id}`} className="flex items-center gap-2 rounded-xl border border-line px-4 py-3 hover:bg-surface-2"><Award className="h-5 w-5 text-good" aria-hidden /><LevelBadge level={c.level} /><span className="text-xs text-muted">{c.code}</span></Link>)}</div>
        </Card>
      )}
      <Card title="Historial y comparación">
        {data.evaluations.length === 0 ? <p className="text-sm text-muted">Aún no hay evaluaciones.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-line text-left text-xs uppercase text-muted"><th className="py-2">Fecha</th><th>Tipo</th><th>Nivel</th><th>Global</th>{Object.keys(SECTION_ES).map((s) => <th key={s} className="hidden md:table-cell">{SECTION_ES[s]}</th>)}<th /></tr></thead>
              <tbody>
                {data.evaluations.map((e: any) => (
                  <tr key={e.id} className="border-b border-line last:border-0">
                    <td className="py-2 text-ink-2">{fmtDate(e.created_at)}</td>
                    <td className="text-ink">{TYPE_ES[e.type]}</td>
                    <td>{e.level ? <LevelBadge level={e.level} /> : "—"}</td>
                    <td className="font-semibold text-ink">{e.score === null ? "—" : `${Math.round(e.score)}%`} {e.passed !== null && (e.passed ? "✅" : "")}</td>
                    {Object.keys(SECTION_ES).map((s) => <td key={s} className="hidden text-ink-2 md:table-cell">{e.section_scores[s] == null ? "—" : `${e.section_scores[s]}%`}</td>)}
                    <td>{e.type !== "unit" && <Link to={`/evaluations/${e.id}`} className="text-xs font-medium text-primary">Reporte</Link>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export function ExamRunner() {
  const { type } = useParams();
  const nav = useNavigate();
  const { refresh } = useAuth();
  const [exam, setExam] = useState<ExamData | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  useEffect(() => {
    api<ExamData>("/evaluations/start", { body: { type } }).then(setExam).catch(setErr);
  }, [type]);
  if (err)
    return (
      <div className="space-y-4">
        <BackLink to="/evaluations" label="Evaluaciones" />
        <ErrorBox error={err} />
        {err.data?.details?.criteria && <ul className="space-y-1 text-sm">{err.data.details.criteria.map((c: any) => <li key={c.key}>{c.met ? "✅" : "⬜"} {c.label} — {c.detail}</li>)}</ul>}
      </div>
    );
  if (!exam) return <Spinner label="Preparando evaluación…" />;
  return (
    <div className="space-y-5">
      <BackLink to="/evaluations" label="Evaluaciones" />
      <PageHeader title={<span className="flex items-center gap-2"><ClipboardCheck className="h-6 w-6" aria-hidden /> {TYPE_ES[exam.type]} {exam.level && <LevelBadge level={exam.level} />}</span>} subtitle="Responde sin ayudas externas para obtener un resultado fiel a tu nivel. Puedes moverte entre secciones antes de enviar." />
      {exam.type === "level" && !exam.aiEnabled && <AINotice feature="La evaluación de la sección Writing" />}
      <ExamBody exam={exam} onSubmitted={async (r) => { await refresh(); nav(`/evaluations/${r.evaluationId}`, { replace: true }); }} />
    </div>
  );
}

export function EvaluationReport() {
  const { id } = useParams();
  const { data, error, loading } = useApi<any>(`/evaluations/${id}`, [id]);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  const rep = data.report;
  const sections = Object.entries(data.section_scores as Record<string, number | null>);
  const cmp = rep.comparison;
  return (
    <div className="space-y-5">
      <BackLink to="/evaluations" label="Evaluaciones" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-ink">Reporte: {TYPE_ES[data.type]} {data.level && <LevelBadge level={data.level} />}</h1>
        <Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden /> Imprimir</Button>
      </div>
      <Card>
        <div className="flex flex-wrap items-center gap-6">
          <ScoreRing score={data.score === null ? null : Math.round(data.score)} size={110} />
          <div className="flex-1">
            <div className="text-sm text-muted">{fmtDate(data.created_at)}</div>
            {data.passed !== null && <Badge tone={data.passed ? "good" : "bad"}>{data.passed ? "Aprobado" : "No aprobado"}</Badge>}
            {rep.verdict && <p className="mt-2 text-sm text-ink">{rep.verdict}</p>}
            {rep.placementLevels && <p className="mt-2 text-sm text-ink">Nivel estimado: <strong className="text-primary">{rep.placementLevels.overall}</strong> · {["reading", "listening", "writing", "speaking"].map((s) => `${SKILL_LABEL[s]} ${rep.placementLevels[s]}`).join(" · ")}</p>}
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map(([k, v]) => (
            <div key={k}>
              {v === null ? <div className="text-sm"><span className="text-ink-2">{SECTION_ES[k]}</span> <span className="text-muted">— no evaluado</span></div> : <ProgressBar value={v} label={SECTION_ES[k]} color={v >= 70 ? "var(--good)" : v >= 60 ? "var(--warn)" : "var(--bad)"} />}
              {cmp?.previousSections?.[k] != null && v != null && <div className="mt-0.5 text-xs text-muted">Anterior: {cmp.previousSections[k]}% ({v - cmp.previousSections[k] >= 0 ? "+" : ""}{v - cmp.previousSections[k]})</div>}
            </div>
          ))}
        </div>
        {cmp && <p className="mt-4 text-sm text-ink-2">Comparación con la evaluación del {fmtDate(cmp.previousDate)}: global {cmp.previousScore ?? "—"}% → {data.score ?? "—"}%{cmp.previousLevels && ` · nivel anterior ${cmp.previousLevels.overall}`}.</p>}
        {rep.notEvaluated?.length > 0 && <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-warn">{rep.notEvaluated.map((n: any) => <li key={n.section}>{SECTION_ES[n.section]}: {n.reason}</li>)}</ul>}
      </Card>

      {data.certificate && (
        <div className="rounded-3xl border-4 border-double border-primary bg-surface p-8 text-center print:border-black">
          <Award className="mx-auto h-12 w-12 text-primary" aria-hidden />
          <div className="mt-2 text-sm uppercase tracking-widest text-muted">Certificado interno EnglishPath</div>
          <div className="mt-4 text-lg text-ink-2">Se certifica que</div>
          <div className="text-3xl font-bold text-ink">{data.user.name}</div>
          <div className="mt-2 text-ink-2">ha aprobado la evaluación integral del nivel</div>
          <div className="mt-2 text-5xl font-bold text-primary">{data.certificate.level}</div>
          <div className="mt-1 text-ink-2">{data.plan?.name}</div>
          <div className="mt-4 text-sm text-muted">Puntuación global {Math.round(data.score)}% · {fmtDate(data.certificate.created_at)} · Código {data.certificate.code}</div>
          <p className="mx-auto mt-4 max-w-md text-xs text-muted">{rep.disclaimer}</p>
        </div>
      )}

      {(rep.competenciesAcquired || rep.skillsToStrengthen) && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Competencias adquiridas"><ul className="space-y-1 text-sm text-ink-2">{rep.competenciesAcquired.map((c: string) => <li key={c}>✅ {c}</li>)}</ul></Card>
          <Card title="Habilidades por fortalecer"><ul className="space-y-1 text-sm text-ink-2">{rep.skillsToStrengthen.length ? rep.skillsToStrengthen.map((c: string) => <li key={c}>🎯 {c}</li>) : <li>¡Ninguna! Excelente desempeño.</li>}</ul></Card>
        </div>
      )}

      {rep.speakingDetail && (
        <Card title="Speaking">
          <p className="text-sm text-ink-2">Transcripción: <em className="text-ink">{rep.speakingDetail.transcript}</em></p>
          {rep.speakingDetail.missing.length > 0 && <p className="mt-1 text-sm text-ink-2">Palabras no reconocidas: {rep.speakingDetail.missing.join(", ")}</p>}
          <p className="mt-1 text-xs text-muted">{rep.speakingDetail.note}</p>
        </Card>
      )}
      {rep.writingFeedback && <WritingFeedbackView fb={rep.writingFeedback} score={data.section_scores.writing} />}
      {rep.sectionResults && <AnswerReview results={rep.sectionResults} />}
    </div>
  );
}

function AnswerReview({ results }: { results: Record<string, any[]> }) {
  const [open, setOpen] = useState(false);
  const wrong = Object.entries(results).flatMap(([sec, rs]) => rs.filter((r) => r.correct === false).map((r) => ({ ...r, sec })));
  return (
    <Card title={`Revisión de errores (${wrong.length})`} action={<button className="text-sm font-medium text-primary" onClick={() => setOpen((o) => !o)}>{open ? "Ocultar" : "Mostrar"}</button>}>
      {open && (
        <ul className="space-y-3 text-sm">
          {wrong.map((r, i) => (
            <li key={i} className="rounded-xl bg-bad-soft p-3">
              <Badge>{SECTION_ES[r.sec]}</Badge> <span className="text-ink-2">Correcta:</span> <strong className="text-ink">{r.expected}</strong>
              <p className="mt-1 text-ink-2">{r.explanation}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
