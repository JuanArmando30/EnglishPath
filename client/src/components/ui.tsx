import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, CircleDashed, Info, Loader2, Sparkles, XCircle } from "lucide-react";
import { ApiError } from "../lib/api";
import { STATUS_LABEL } from "../lib/hooks";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Card({ children, className, title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={cx("rounded-2xl border border-line bg-surface p-5 shadow-sm", className)}>
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-semibold text-ink">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; loading?: boolean; size?: "sm" | "md" };
export function Button({ variant = "primary", loading, size = "md", className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "px-3 py-1.5 text-sm" : "px-4 py-2.5 text-sm",
        variant === "primary" && "bg-primary text-primary-ink hover:opacity-90",
        variant === "secondary" && "border border-line bg-surface text-ink hover:bg-surface-2",
        variant === "ghost" && "text-ink-2 hover:bg-surface-2",
        variant === "danger" && "bg-bad text-white hover:opacity-90",
        className,
      )}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function LinkButton({ to, children, variant = "primary", className }: { to: string; children: ReactNode; variant?: "primary" | "secondary"; className?: string }) {
  return (
    <Link
      to={to}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors",
        variant === "primary" ? "bg-primary text-primary-ink hover:opacity-90" : "border border-line bg-surface text-ink hover:bg-surface-2",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function LevelBadge({ level, className }: { level: string; className?: string }) {
  return <span className={cx("inline-flex items-center rounded-lg bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary", className)}>{level}</span>;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" | "primary" }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-medium",
        tone === "neutral" && "bg-surface-2 text-ink-2",
        tone === "good" && "bg-good-soft text-good",
        tone === "warn" && "bg-warn-soft text-warn",
        tone === "bad" && "bg-bad-soft text-bad",
        tone === "primary" && "bg-primary-soft text-primary",
      )}
    >
      {children}
    </span>
  );
}

export function StatusPill({ status }: { status: string }) {
  const Icon = status === "mastered" ? CheckCircle2 : status === "developing" ? CircleDashed : CircleDashed;
  return (
    <Badge tone={status === "mastered" ? "good" : status === "developing" ? "warn" : "neutral"}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {STATUS_LABEL[status] ?? status}
    </Badge>
  );
}

export function ProgressBar({ value, label, color = "var(--primary)" }: { value: number; label?: string; color?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div>
      {label && (
        <div className="mb-1 flex justify-between text-xs text-ink-2">
          <span>{label}</span>
          <span className="font-medium text-ink">{Math.round(v)}%</span>
        </div>
      )}
      <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="h-full rounded-full transition-all" style={{ width: `${v}%`, background: color }} />
      </div>
    </div>
  );
}

export function Spinner({ label = "Cargando…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-muted" role="status">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {label}
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (!error) return null;
  if (error instanceof ApiError && error.aiNotConfigured) return <AINotice />;
  const msg = error instanceof Error ? error.message : String(error);
  return (
    <div className="flex items-start gap-3 rounded-xl border border-bad/30 bg-bad-soft p-4 text-sm text-bad" role="alert">
      <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="flex-1">
        {msg}
        {error instanceof ApiError && error.fields.length > 0 && (
          <ul className="mt-1 list-disc pl-5">
            {error.fields.map((f) => (
              <li key={f.path}>{f.message}</li>
            ))}
          </ul>
        )}
      </div>
      {onRetry && (
        <button className="font-medium underline" onClick={onRetry}>
          Reintentar
        </button>
      )}
    </div>
  );
}

export function AINotice({ feature = "Esta función" }: { feature?: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-warn/30 bg-warn-soft p-4 text-sm text-warn" role="note">
      <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div>
        <strong>{feature} requiere la IA configurada.</strong> El administrador debe definir <code>GROQ_API_KEY</code> (gratuita) en el archivo <code>.env</code> del servidor (ver README). EnglishPath no simula correcciones ni puntuaciones.
      </div>
    </div>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  const Icon = tone === "warn" ? AlertTriangle : Info;
  return (
    <div className={cx("flex items-start gap-3 rounded-xl p-4 text-sm", tone === "warn" ? "bg-warn-soft text-warn" : "bg-primary-soft text-primary")}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-1 text-2xl font-bold text-ink">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-ink-2">{hint}</div>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">{children}</div>;
}

export function LevelFilter({ value, onChange, levels = ["A1", "A2", "B1", "B2", "C1", "C2"], recommended }: { value: string; onChange: (v: string) => void; levels?: string[]; recommended?: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por nivel">
      {["all", ...levels].map((l) => (
        <button
          key={l}
          onClick={() => onChange(l)}
          aria-pressed={value === l}
          className={cx("rounded-lg border px-3 py-1 text-sm", value === l ? "border-primary bg-primary-soft font-semibold text-primary" : "border-line bg-surface text-ink-2 hover:bg-surface-2")}
        >
          {l === "all" ? "Todos" : l}
          {recommended === l && " ★"}
        </button>
      ))}
    </div>
  );
}

export function ScoreRing({ score, size = 96 }: { score: number | null; size?: number }) {
  const r = (size - 10) / 2, c = 2 * Math.PI * r;
  const v = score ?? 0;
  const color = score === null ? "var(--muted)" : v >= 80 ? "var(--good)" : v >= 60 ? "var(--warn)" : "var(--bad)";
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--surface-2)" strokeWidth={8} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={8} fill="none" strokeDasharray={c} strokeDashoffset={c - (c * v) / 100} strokeLinecap="round" />
      </svg>
      <span className="absolute text-xl font-bold text-ink">{score === null ? "—" : `${score}%`}</span>
    </div>
  );
}
