import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { ACCENT_NAMES, type Accent } from "../lib/speech";
import { ExamBody, type ExamData } from "../components/Exam";
import { Button, Card, ErrorBox, LevelBadge, cx } from "../components/ui";

const GOALS = ["Trabajo / carrera profesional", "Viajes", "Estudios / universidad", "Examen oficial (IELTS, TOEFL, Cambridge)", "Entrevistas de trabajo", "Conversación diaria", "Entender series y películas", "Mudarme a otro país"];
const INTERESTS = ["Tecnología", "Ciencia", "Deportes", "Cultura", "Negocios", "Salud", "Viajes", "Educación"];
const SKILL_ES: Record<string, string> = { overall: "General", reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking" };

export function Onboarding() {
  const { me, refresh } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState<"profile" | "exam" | "result">("profile");
  const [goals, setGoals] = useState<string[]>(me?.profile.goals ?? []);
  const [interests, setInterests] = useState<string[]>(me?.profile.interests ?? []);
  const [minutes, setMinutes] = useState(me?.profile.daily_minutes ?? 20);
  const [accent, setAccent] = useState<Accent>(me?.profile.preferred_accent ?? "en-US");
  const [exam, setExam] = useState<ExamData | null>(null);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);

  const toggle = (arr: string[], v: string, set: (a: string[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const saveAndStart = async () => {
    if (!goals.length) return setError(new ApiError(400, "Elige al menos un objetivo."));
    setLoading(true);
    setError(null);
    try {
      await api("/profile", { method: "PUT", body: { goals, interests, daily_minutes: minutes, preferred_accent: accent } });
      setExam(await api<ExamData>("/evaluations/start", { body: { type: "placement" } }));
      setStep("exam");
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setLoading(false);
    }
  };

  const chip = (active: boolean) => cx("rounded-xl border px-3 py-2 text-left text-sm", active ? "border-primary bg-primary-soft font-medium text-primary" : "border-line bg-surface text-ink-2 hover:bg-surface-2");

  return (
    <div className="min-h-screen bg-bg px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-2 text-lg font-bold text-ink"><img src="/favicon.svg" alt="" className="h-8 w-8" /> EnglishPath</div>
        {step === "profile" && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-ink">¡Hola, {me?.user.name}! Diseñemos tu ruta</h1>
              <p className="mt-1 text-ink-2">Primero cuéntanos tus objetivos. Después harás una prueba de colocación (~15 minutos) para estimar tu nivel en el MCER.</p>
            </div>
            <Card title="¿Para qué quieres aprender inglés?">
              <div className="grid gap-2 sm:grid-cols-2">{GOALS.map((g) => <button key={g} className={chip(goals.includes(g))} onClick={() => toggle(goals, g, setGoals)} aria-pressed={goals.includes(g)}>{g}</button>)}</div>
            </Card>
            <Card title="Temas que te interesan">
              <div className="flex flex-wrap gap-2">{INTERESTS.map((g) => <button key={g} className={chip(interests.includes(g))} onClick={() => toggle(interests, g, setInterests)} aria-pressed={interests.includes(g)}>{g}</button>)}</div>
            </Card>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card title="Tiempo diario de estudio">
                <div className="flex flex-wrap gap-2">{[10, 15, 20, 30, 45, 60].map((m) => <button key={m} className={chip(minutes === m)} onClick={() => setMinutes(m)}>{m} min</button>)}</div>
              </Card>
              <Card title="Acento preferido">
                <div className="flex flex-wrap gap-2">{(Object.keys(ACCENT_NAMES) as Accent[]).map((a) => <button key={a} className={chip(accent === a)} onClick={() => setAccent(a)}>{ACCENT_NAMES[a]}</button>)}</div>
              </Card>
            </div>
            <ErrorBox error={error} />
            <Button onClick={saveAndStart} loading={loading} className="w-full sm:w-auto">Comenzar prueba de colocación</Button>
          </>
        )}
        {step === "exam" && exam && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-ink">Prueba de colocación</h1>
              <p className="mt-1 text-sm text-ink-2">Responde lo que sepas; si no conoces una respuesta, déjala en blanco (adivinar distorsiona tu diagnóstico). Las preguntas aumentan de dificultad de A1 a C2.</p>
            </div>
            <ExamBody exam={exam} onSubmitted={(r) => { setResult(r); setStep("result"); window.scrollTo({ top: 0 }); }} />
          </>
        )}
        {step === "result" && result && (
          <>
            <h1 className="text-2xl font-bold text-ink">Tu perfil de aprendizaje</h1>
            <Card>
              <div className="flex flex-wrap items-center gap-6">
                <div className="text-center">
                  <div className="text-sm text-muted">Nivel inicial estimado</div>
                  <div className="mt-1 text-5xl font-bold text-primary">{result.report.placementLevels.overall}</div>
                </div>
                <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
                  {["reading", "listening", "writing", "speaking"].map((s) => (
                    <div key={s} className="rounded-xl bg-surface-2 p-3 text-center">
                      <div className="text-xs text-muted">{SKILL_ES[s]}</div>
                      <LevelBadge level={result.report.placementLevels[s]} className="mt-1 text-sm" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
                {Object.entries(result.sectionScores as Record<string, number | null>).map(([k, v]) => (
                  <div key={k} className="flex justify-between rounded-lg bg-surface-2 px-3 py-2"><span className="text-ink-2">{k}</span><span className="font-medium text-ink">{v === null ? "No evaluado" : `${v}%`}</span></div>
                ))}
              </div>
              {result.report.notEvaluated?.length > 0 && (
                <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-muted">
                  {result.report.notEvaluated.map((n: any) => <li key={n.section}>{n.section}: {n.reason}. El nivel de esa habilidad se estimó a partir del resto de la prueba y se ajustará con tu práctica.</li>)}
                </ul>
              )}
              <p className="mt-4 text-sm text-ink-2">Este es un nivel aproximado. EnglishPath lo ajustará automáticamente según tu desempeño en las actividades y evaluaciones.</p>
            </Card>
            <Button onClick={async () => { await refresh(); nav("/"); }}>Ir a mi dashboard</Button>
          </>
        )}
      </div>
    </div>
  );
}
