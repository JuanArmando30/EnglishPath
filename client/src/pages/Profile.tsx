import { useState } from "react";
import { api, ApiError } from "../lib/api";
import { useAuth, type Me } from "../lib/auth";
import { ACCENT_NAMES, type Accent } from "../lib/speech";
import { useTheme } from "../components/Layout";
import { Button, Card, ErrorBox, LevelBadge, PageHeader, cx } from "../components/ui";
import { JacrConnect } from "../components/JacrConnect";

const GOALS = ["Trabajo / carrera profesional", "Viajes", "Estudios / universidad", "Examen oficial (IELTS, TOEFL, Cambridge)", "Entrevistas de trabajo", "Conversación diaria", "Entender series y películas", "Mudarme a otro país"];
const INTERESTS = ["Tecnología", "Ciencia", "Deportes", "Cultura", "Negocios", "Salud", "Viajes", "Educación"];

export function ProfilePage() {
  const { me, setMe, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const [form, setForm] = useState({ name: me!.user.name, goals: me!.profile.goals, interests: me!.profile.interests, daily_minutes: me!.profile.daily_minutes, preferred_accent: me!.profile.preferred_accent });
  const [custom, setCustom] = useState("");
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "" });
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<ApiError | null>(null);
  const [del, setDel] = useState("");
  const [delErr, setDelErr] = useState<ApiError | null>(null);

  const toggleIn = (key: "goals" | "interests", v: string) => setForm((f) => ({ ...f, [key]: f[key].includes(v) ? f[key].filter((x) => x !== v) : [...f[key], v] }));
  const chip = (a: boolean) => cx("rounded-xl border px-3 py-1.5 text-sm", a ? "border-primary bg-primary-soft font-medium text-primary" : "border-line text-ink-2 hover:bg-surface-2");

  const save = async () => {
    setBusy(true);
    setErr(null);
    setSaved(false);
    try {
      setMe(await api<Me>("/profile", { method: "PUT", body: form }));
      setSaved(true);
    } catch (e) {
      setErr(e as ApiError);
    } finally {
      setBusy(false);
    }
  };

  const allGoals = [...new Set([...GOALS, ...form.goals])];
  return (
    <div className="space-y-6">
      <PageHeader title="Profile" subtitle={me!.user.email} />
      <Card title="Tus niveles actuales">
        <div className="flex flex-wrap gap-4 text-sm">
          {(["overall", "reading", "listening", "writing", "speaking"] as const).map((s) => (
            <div key={s} className="flex items-center gap-2"><span className="text-ink-2">{s === "overall" ? "General" : s[0].toUpperCase() + s.slice(1)}</span><LevelBadge level={me!.profile[`${s}_level`]} /></div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Los niveles se actualizan con tus resultados y evaluaciones; no se pueden editar manualmente.</p>
      </Card>
      <Card title="Datos y objetivos">
        <div className="space-y-5">
          <div>
            <label htmlFor="name" className="mb-1 block text-sm font-medium text-ink">Nombre</label>
            <input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full max-w-sm rounded-xl border border-line bg-bg px-3 py-2 text-ink" />
          </div>
          <div>
            <div className="mb-2 text-sm font-medium text-ink">Objetivos</div>
            <div className="flex flex-wrap gap-2">{allGoals.map((g) => <button key={g} className={chip(form.goals.includes(g))} onClick={() => toggleIn("goals", g)} aria-pressed={form.goals.includes(g)}>{g}</button>)}</div>
            <form className="mt-2 flex max-w-sm gap-2" onSubmit={(e) => { e.preventDefault(); if (custom.trim()) { setForm((f) => ({ ...f, goals: [...f.goals, custom.trim()] })); setCustom(""); } }}>
              <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Otro objetivo…" maxLength={80} className="flex-1 rounded-xl border border-line bg-bg px-3 py-1.5 text-sm text-ink" />
              <Button size="sm" variant="secondary" type="submit">Añadir</Button>
            </form>
          </div>
          <div>
            <div className="mb-2 text-sm font-medium text-ink">Intereses</div>
            <div className="flex flex-wrap gap-2">{INTERESTS.map((g) => <button key={g} className={chip(form.interests.includes(g))} onClick={() => toggleIn("interests", g)}>{g}</button>)}</div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="mins" className="mb-1 block text-sm font-medium text-ink">Meta diaria (minutos)</label>
              <input id="mins" type="number" min={5} max={240} value={form.daily_minutes} onChange={(e) => setForm({ ...form, daily_minutes: Number(e.target.value) })} className="w-32 rounded-xl border border-line bg-bg px-3 py-2 text-ink" />
            </div>
            <div>
              <label htmlFor="acc" className="mb-1 block text-sm font-medium text-ink">Acento preferido</label>
              <select id="acc" value={form.preferred_accent} onChange={(e) => setForm({ ...form, preferred_accent: e.target.value as Accent })} className="rounded-xl border border-line bg-bg px-3 py-2 text-ink">
                {(Object.keys(ACCENT_NAMES) as Accent[]).map((a) => <option key={a} value={a}>{ACCENT_NAMES[a]}</option>)}
              </select>
            </div>
          </div>
          <p className="text-xs text-muted">Zona horaria: <strong>{me!.profile.timezone}</strong> (se toma de tu navegador; se usa para tus rachas y tus minutos de cada día).</p>
          <ErrorBox error={err} />
          <div className="flex items-center gap-3"><Button onClick={save} loading={busy}>Guardar cambios</Button>{saved && <span className="text-sm text-good">✓ Guardado</span>}</div>
        </div>
      </Card>
      <Card title="Apariencia">
        <Button variant="secondary" onClick={toggle}>{dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}</Button>
      </Card>
      <JacrConnect />
      <Card title="Seguridad">
        <form
          className="grid max-w-md gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setPwErr(null);
            setPwMsg(null);
            try {
              await api("/profile/password", { method: "PUT", body: pw });
              setPwMsg("Contraseña actualizada");
              setPw({ current: "", next: "" });
            } catch (e2) {
              setPwErr(e2 as ApiError);
            }
          }}
        >
          <input type="password" autoComplete="current-password" placeholder="Contraseña actual" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className="rounded-xl border border-line bg-bg px-3 py-2 text-ink" aria-label="Contraseña actual" />
          <input type="password" autoComplete="new-password" placeholder="Nueva contraseña (8+ caracteres, letras y números)" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className="rounded-xl border border-line bg-bg px-3 py-2 text-ink" aria-label="Nueva contraseña" />
          <ErrorBox error={pwErr} />
          {pwMsg && <p className="text-sm text-good">{pwMsg}</p>}
          <Button type="submit" variant="secondary" className="w-fit">Cambiar contraseña</Button>
        </form>
      </Card>
      <Card title="Zona de peligro">
        <p className="text-sm text-ink-2">Eliminar tu cuenta borra de forma permanente tu perfil, progreso, grabaciones y evaluaciones.</p>
        <div className="mt-3 flex max-w-md gap-2">
          <input type="password" placeholder="Confirma con tu contraseña" value={del} onChange={(e) => setDel(e.target.value)} className="flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-ink" aria-label="Contraseña para eliminar cuenta" />
          <Button variant="danger" disabled={!del} onClick={async () => {
            if (!confirm("¿Seguro que deseas eliminar tu cuenta? Esta acción no se puede deshacer.")) return;
            try { await api("/profile", { method: "DELETE", body: { password: del } }); await logout(); } catch (e) { setDelErr(e as ApiError); }
          }}>Eliminar cuenta</Button>
        </div>
        <div className="mt-2"><ErrorBox error={delErr} /></div>
      </Card>
    </div>
  );
}
