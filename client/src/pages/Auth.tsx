import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Headphones, Mic, PenLine } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth, type Me } from "../lib/auth";
import { Button, ErrorBox } from "../components/ui";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { setMe } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (mode === "register" && form.name.trim().length < 2) e.name = "Escribe tu nombre (mínimo 2 caracteres).";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Correo electrónico inválido.";
    if (mode === "register" && (form.password.length < 8 || !/\d/.test(form.password) || !/[A-Za-z]/.test(form.password)))
      e.password = "Mínimo 8 caracteres, con letras y al menos un número.";
    if (mode === "login" && !form.password) e.password = "Ingresa tu contraseña.";
    setClientErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setError(null);
    try {
      const me = await api<Me>(`/auth/${mode}`, { body: mode === "login" ? { email: form.email, password: form.password } : form });
      setMe(me);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setLoading(false);
    }
  };

  const field = (key: "name" | "email" | "password", label: string, type = "text", auto?: string) => (
    <div>
      <label htmlFor={key} className="mb-1 block text-sm font-medium text-ink">{label}</label>
      <input
        id={key}
        type={type}
        autoComplete={auto}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        aria-invalid={Boolean(clientErrors[key])}
        className="w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-ink focus:border-primary"
      />
      {clientErrors[key] && <p className="mt-1 text-xs text-bad">{clientErrors[key]}</p>}
    </div>
  );

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-primary p-12 text-white lg:flex">
        <div className="flex items-center gap-2 text-xl font-bold"><img src="/favicon.svg" alt="" className="h-9 w-9 rounded-lg ring-2 ring-white/40" /> EnglishPath</div>
        <div>
          <h1 className="text-4xl font-bold leading-tight">Tu tutor personal de inglés, de A1 a C2.</h1>
          <p className="mt-4 max-w-md text-white/85">Aprende, practica y mide tu dominio real en las cuatro habilidades, con una ruta que se adapta a tus resultados.</p>
          <div className="mt-8 grid max-w-md grid-cols-2 gap-3 text-sm">
            {[[BookOpen, "Reading"], [Headphones, "Listening"], [PenLine, "Writing"], [Mic, "Speaking"]].map(([Icon, l]) => {
              const I = Icon as typeof BookOpen;
              return <div key={l as string} className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2"><I className="h-4 w-4" /> {l as string}</div>;
            })}
          </div>
        </div>
        <p className="text-xs text-white/70">Basado en el Marco Común Europeo de Referencia (MCER). Las certificaciones son internas de la plataforma.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4" noValidate>
          <div>
            <h2 className="text-2xl font-bold text-ink">{mode === "login" ? "Bienvenido de nuevo" : "Crea tu cuenta"}</h2>
            <p className="mt-1 text-sm text-ink-2">{mode === "login" ? "Continúa tu ruta de aprendizaje." : "Empieza con un diagnóstico de tu nivel."}</p>
          </div>
          {mode === "register" && field("name", "Nombre", "text", "name")}
          {field("email", "Correo electrónico", "email", "email")}
          {field("password", "Contraseña", "password", mode === "login" ? "current-password" : "new-password")}
          <ErrorBox error={error} />
          <Button type="submit" loading={loading} className="w-full">{mode === "login" ? "Iniciar sesión" : "Crear cuenta"}</Button>
          <p className="text-center text-sm text-ink-2">
            {mode === "login" ? <>¿No tienes cuenta? <Link to="/register" className="font-medium text-primary">Regístrate</Link></> : <>¿Ya tienes cuenta? <Link to="/login" className="font-medium text-primary">Inicia sesión</Link></>}
          </p>
        </form>
      </div>
    </div>
  );
}
