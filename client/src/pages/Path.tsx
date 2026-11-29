import { useState } from "react";
import { Link } from "react-router-dom";
import { Award, CheckCircle2, ChevronDown, Lock } from "lucide-react";
import { useApi, SKILL_LABEL } from "../lib/hooks";
import { Card, ErrorBox, LevelBadge, LinkButton, PageHeader, ProgressBar, Spinner, StatusPill, cx } from "../components/ui";

export function PathPage() {
  const { data, error, loading, reload } = useApi<any>("/path");
  const [open, setOpen] = useState<string | null>(null);
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const current = open ?? data.current;

  return (
    <div>
      <PageHeader title="Learning Path" subtitle="Tu ruta del A1 al C2. Avanzas de nivel demostrando dominio con evidencias y aprobando el examen integral, no solo completando actividades." />
      <ol className="space-y-4">
        {data.levels.map((lv: any) => {
          const expanded = current === lv.level;
          const allActs = Object.values(lv.activities).flat() as any[];
          const done = allActs.filter((a) => a.done).length;
          const gm = lv.grammar.filter((g: any) => g.status === "mastered").length;
          return (
            <li key={lv.level} className={cx("rounded-2xl border bg-surface", lv.status === "current" ? "border-primary" : "border-line")}>
              <button className="flex w-full items-center gap-4 p-5 text-left" onClick={() => setOpen(expanded ? "" : lv.level)} aria-expanded={expanded}>
                <div className={cx("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold", lv.status === "completed" ? "bg-good-soft text-good" : lv.status === "current" ? "bg-primary text-primary-ink" : "bg-surface-2 text-muted")}>
                  {lv.status === "completed" ? <CheckCircle2 className="h-6 w-6" aria-label="Completado" /> : lv.status === "locked" ? <Lock className="h-5 w-5" aria-label="Bloqueado" /> : lv.level}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{lv.level} · {lv.name}</span>
                    {lv.status === "current" && <span className="rounded-md bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">Nivel actual</span>}
                    {lv.certificate && <span className="flex items-center gap-1 rounded-md bg-good-soft px-2 py-0.5 text-xs font-medium text-good"><Award className="h-3 w-3" /> Certificado</span>}
                  </div>
                  <p className="text-sm text-ink-2">{lv.description}</p>
                  <div className="mt-1 text-xs text-muted">{done}/{allActs.length} actividades · {gm}/{lv.grammar.length} temas dominados · {lv.vocabularyCount} palabras</div>
                </div>
                <ChevronDown className={cx("h-5 w-5 shrink-0 text-muted transition-transform", expanded && "rotate-180")} aria-hidden />
              </button>
              {expanded && (
                <div className="space-y-5 border-t border-line p-5">
                  {lv.status === "locked" && <p className="text-sm text-warn">Puedes explorar este contenido, pero el nivel se desbloquea oficialmente al aprobar el examen del nivel anterior.</p>}
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <h3 className="mb-2 text-sm font-semibold text-ink">Objetivos de aprendizaje</h3>
                      <ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">{lv.objectives.map((o: string) => <li key={o}>{o}</li>)}</ul>
                    </div>
                    <div>
                      <h3 className="mb-2 text-sm font-semibold text-ink">Al terminar podrás…</h3>
                      <ul className="space-y-1 text-sm text-ink-2">{lv.canDo.map((c: any) => <li key={c.skill}><strong className="text-ink">{SKILL_LABEL[c.skill]}:</strong> {c.text}</li>)}</ul>
                    </div>
                  </div>
                  <div>
                    <h3 className="mb-2 text-sm font-semibold text-ink">Temas gramaticales</h3>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {lv.grammar.map((g: any) => (
                        <Link key={g.id} to={`/grammar/${g.id}`} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-sm hover:bg-surface-2">
                          <span className="text-ink">{g.title}</span>
                          <StatusPill status={g.status} />
                        </Link>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {Object.entries(lv.activities).map(([skill, acts]: [string, any]) => (
                      <div key={skill}>
                        <h3 className="mb-2 text-sm font-semibold text-ink">{SKILL_LABEL[skill]}</h3>
                        <ul className="space-y-1 text-sm">
                          {acts.map((a: any) => (
                            <li key={a.id}>
                              <Link to={a.id.startsWith("order-") ? `/writing/order/${lv.level}` : `/${skill}/${a.id}`} className="flex items-center gap-2 text-ink-2 hover:text-primary">
                                <span aria-hidden>{a.done ? "✅" : "○"}</span> <span className="truncate">{a.title}</span>
                                {a.best !== null && <span className="ml-auto text-xs text-muted">{Math.round(a.best)}%</span>}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  {lv.readiness && (
                    <Card title={`Criterios para avanzar de ${lv.level}`}>
                      <ProgressBar value={(lv.readiness.criteria.filter((c: any) => c.met).length / lv.readiness.criteria.length) * 100} />
                      <ul className="mt-3 space-y-1 text-sm">
                        {lv.readiness.criteria.map((c: any) => <li key={c.key}>{c.met ? "✅" : "⬜"} {c.label} — <span className="text-muted">{c.detail}</span></li>)}
                        <li>⬜ Aprobar el examen integral (≥ {data.criteria.examPassScore}% global, ninguna sección &lt; {data.criteria.examMinSection}%)</li>
                      </ul>
                      <div className="mt-4">
                        {lv.readiness.ready ? <LinkButton to="/evaluations">Presentar examen de nivel</LinkButton> : <p className="text-xs text-muted">El examen se habilita cuando cumplas los criterios anteriores. Así garantizamos que tu avance se basa en evidencias.</p>}
                      </div>
                    </Card>
                  )}
                  {lv.certificate && <LinkButton variant="secondary" to={`/evaluations/${lv.certificate.evaluation_id}`}>Ver reporte y certificado <LevelBadge level={lv.level} /></LinkButton>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
