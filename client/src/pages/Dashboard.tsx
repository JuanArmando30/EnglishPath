import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Flame, Headphones, Mic, PenLine, Target } from "lucide-react";
import { useApi, SKILL_LABEL, fmtDate } from "../lib/hooks";
import { useAuth } from "../lib/auth";
import { Badge, Card, ErrorBox, LevelBadge, ProgressBar, Spinner, Stat } from "../components/ui";
import { StudyCalendar } from "../components/Charts";

const ICONS = { reading: BookOpen, listening: Headphones, writing: PenLine, speaking: Mic };
const KIND_TONE: Record<string, "primary" | "warn" | "good" | "neutral" | "bad"> = { review: "primary", reinforcement: "warn", evaluation: "good", practice: "neutral", goal: "neutral", custom: "bad" };
const KIND_LABEL: Record<string, string> = { review: "Repaso", reinforcement: "Refuerzo", evaluation: "Evaluación", practice: "Práctica", goal: "Meta", custom: "Errores" };

export function Dashboard() {
  const { me } = useAuth();
  const { data, error, loading, reload } = useApi<any>("/dashboard");
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return null;
  const metCount = data.readiness.criteria.filter((c: any) => c.met).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Hola, {me?.user.name.split(" ")[0]} 👋</h1>
          <p className="text-sm text-ink-2">Este es el resumen de tu aprendizaje.</p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
          <div className="text-sm text-ink-2">Nivel general</div>
          <div className="text-3xl font-bold text-primary">{data.levels.overall}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Racha" value={<span className="flex items-center gap-1"><Flame className="h-6 w-6 text-warn" aria-hidden />{data.streak.current} {data.streak.current === 1 ? "día" : "días"}</span>} hint={`Mejor racha: ${data.streak.best}`} />
        <Stat label="Hoy" value={`${data.today.minutes}/${data.today.goal} min`} hint={data.today.minutes >= data.today.goal ? "¡Meta diaria cumplida!" : "Meta diaria"} />
        <Stat label="Vocabulario" value={data.vocabulary.mastered} hint={`dominadas · ${data.vocabulary.developing} en desarrollo · ${data.vocabulary.due} por repasar`} />
        <Stat label="Gramática" value={data.grammar.mastered} hint={`temas dominados · ${data.grammar.developing} en desarrollo`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(["reading", "listening", "writing", "speaking"] as const).map((s, i) => {
          const sk = data.skills[s];
          const Icon = ICONS[s];
          return (
            <Link key={s} to={`/${s}`} className="group rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-primary">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-ink"><Icon className="h-5 w-5" style={{ color: `var(--series-${i + 1})` }} aria-hidden /> {SKILL_LABEL[s]}</div>
                <LevelBadge level={sk.level} />
              </div>
              <div className="mt-4"><ProgressBar value={sk.progress} label={`Avance en ${sk.level}`} color={`var(--series-${i + 1})`} /></div>
              <div className="mt-2 text-xs text-muted">{sk.activities ? `${sk.activities} actividades · promedio ${sk.average}%` : "Aún sin actividades"}</div>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Recomendado para ti" className="lg:col-span-2">
          <ul className="divide-y divide-line">
            {data.recommendations.map((r: any) => (
              <li key={r.id}>
                <Link to={r.link} className="flex items-center gap-3 py-3 hover:opacity-80">
                  <Badge tone={KIND_TONE[r.kind]}>{KIND_LABEL[r.kind]}</Badge>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-ink">{r.title}</div>
                    <div className="text-xs text-ink-2">{r.reason}</div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={<span className="flex items-center gap-2"><Target className="h-4 w-4" aria-hidden /> Examen de nivel {data.levels.overall}</span>}>
          <ProgressBar value={(metCount / data.readiness.criteria.length) * 100} label={`${metCount}/${data.readiness.criteria.length} criterios cumplidos`} />
          <ul className="mt-4 space-y-2 text-sm">
            {data.readiness.criteria.map((c: any) => (
              <li key={c.key} className="flex gap-2">
                <span aria-hidden>{c.met ? "✅" : "⬜"}</span>
                <span className={c.met ? "text-ink-2" : "text-ink"}>{c.label}<span className="block text-xs text-muted">{c.detail}</span></span>
              </li>
            ))}
          </ul>
          <Link to="/path" className="mt-4 inline-block text-sm font-medium text-primary">Ver ruta de aprendizaje →</Link>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Calendario de estudio" className="lg:col-span-2">
          <StudyCalendar days={data.calendar} goalMinutes={data.today.goal} />
        </Card>
        <Card title="Actividad reciente">
          {data.recent.length === 0 ? (
            <p className="text-sm text-muted">Aún no hay actividades. ¡Empieza con una recomendación!</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.recent.map((a: any) => (
                <li key={a.id} className="flex items-center justify-between gap-2">
                  <span className="text-ink-2">{SKILL_LABEL[a.module] ?? a.module} · <LevelBadge level={a.level} /></span>
                  <span className="text-xs text-muted">{a.score === null ? "—" : `${Math.round(a.score)}%`} · {fmtDate(a.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
