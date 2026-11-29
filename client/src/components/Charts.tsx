import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart } from "recharts";
import { cx } from "./ui";

/** Paleta categórica validada (slots 1-4) para las cuatro habilidades, en orden fijo. */
export const SKILL_SERIES = [
  { key: "reading", label: "Reading", color: "var(--series-1)" },
  { key: "listening", label: "Listening", color: "var(--series-2)" },
  { key: "writing", label: "Writing", color: "var(--series-3)" },
  { key: "speaking", label: "Speaking", color: "var(--series-4)" },
];

const axis = { stroke: "var(--muted)", fontSize: 12, tickLine: false, axisLine: { stroke: "var(--border)" } };
const tooltipStyle = { contentStyle: { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--text)", fontSize: 13 }, labelStyle: { color: "var(--text)", fontWeight: 600 } };

/** Evolución del puntaje promedio por habilidad. Incluye vista de tabla accesible. */
export function SkillTrend({ data }: { data: Record<string, any>[] }) {
  const [table, setTable] = useState(false);
  if (!data.length) return <p className="py-8 text-center text-sm text-muted">Aún no hay datos suficientes. Completa actividades para ver tu evolución.</p>;
  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button className="text-xs font-medium text-primary" onClick={() => setTable((t) => !t)}>{table ? "Ver gráfica" : "Ver tabla"}</button>
      </div>
      {table ? (
        <DataTable rows={data} cols={[{ key: "period", label: "Periodo" }, ...SKILL_SERIES.map((s) => ({ key: s.key, label: s.label, fmt: (v: any) => (v == null ? "—" : `${v}%`) }))]} />
      ) : (
        <div className="h-64" role="img" aria-label="Gráfica de evolución del puntaje por habilidad">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="var(--grid)" vertical={false} />
              <XAxis dataKey="period" {...axis} />
              <YAxis domain={[0, 100]} {...axis} unit="%" />
              <Tooltip {...tooltipStyle} formatter={(v: any) => (v == null ? "—" : `${v}%`)} />
              <Legend wrapperStyle={{ fontSize: 12, color: "var(--text-2)" }} />
              {SKILL_SERIES.map((s) => (
                <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)", fill: s.color }} activeDot={{ r: 6 }} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

/** Minutos de estudio por periodo (una serie, un solo color). */
export function MinutesBars({ data }: { data: Record<string, any>[] }) {
  const [table, setTable] = useState(false);
  if (!data.length) return <p className="py-8 text-center text-sm text-muted">Sin datos todavía.</p>;
  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button className="text-xs font-medium text-primary" onClick={() => setTable((t) => !t)}>{table ? "Ver gráfica" : "Ver tabla"}</button>
      </div>
      {table ? (
        <DataTable rows={data} cols={[{ key: "period", label: "Periodo" }, { key: "minutes", label: "Minutos" }, { key: "activities", label: "Actividades" }]} />
      ) : (
        <div className="h-56" role="img" aria-label="Minutos de estudio por periodo">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="var(--grid)" vertical={false} />
              <XAxis dataKey="period" {...axis} />
              <YAxis {...axis} allowDecimals={false} />
              <Tooltip {...tooltipStyle} cursor={{ fill: "var(--surface-2)" }} formatter={(v: any) => `${v} min`} />
              <Bar dataKey="minutes" name="Minutos" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function DataTable({ rows, cols }: { rows: Record<string, any>[]; cols: { key: string; label: string; fmt?: (v: any) => string }[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase text-muted">{cols.map((c) => <th key={c.key} className="px-2 py-2 font-medium">{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line last:border-0">
              {cols.map((c) => <td key={c.key} className="px-2 py-2 text-ink">{c.fmt ? c.fmt(r[c.key]) : r[c.key] ?? "—"}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Calendario tipo mapa de calor (secuencial, un solo tono) de los últimos ~4 meses. */
export function StudyCalendar({ days, goalMinutes }: { days: { day: string; activities: number; seconds: number }[]; goalMinutes: number }) {
  const map = new Map(days.map((d) => [d.day, d]));
  const today = new Date();
  const cells: { date: string; min: number; acts: number }[] = [];
  const start = new Date(today);
  start.setDate(start.getDate() - 7 * 17 - start.getDay());
  for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    const key = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const e = map.get(key);
    cells.push({ date: key, min: e ? Math.round(e.seconds / 60) : 0, acts: e?.activities ?? 0 });
  }
  const weeks: (typeof cells)[] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  const step = (c: (typeof cells)[number]) => (c.acts === 0 ? 0 : c.min >= goalMinutes ? 4 : c.min >= goalMinutes / 2 ? 3 : c.min > 0 ? 2 : 1);
  const opacity = [0, 0.3, 0.5, 0.75, 1];
  const active = cells.filter((c) => c.acts > 0).length;
  return (
    <div>
      <div className="flex gap-1 overflow-x-auto pb-2" role="img" aria-label={`Días con estudio en los últimos meses: ${active}`}>
        {weeks.map((w, i) => (
          <div key={i} className="flex flex-col gap-1">
            {w.map((c) => (
              <div
                key={c.date}
                title={`${c.date}: ${c.acts ? `${c.min} min · ${c.acts} actividades` : "sin estudio"}`}
                className={cx("h-3.5 w-3.5 rounded-[4px]", step(c) === 0 && "bg-surface-2")}
                style={step(c) ? { background: "var(--series-1)", opacity: opacity[step(c)] } : undefined}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>{active} días con estudio</span>
        <span className="ml-auto flex items-center gap-1">
          Menos {opacity.map((o, i) => <span key={i} className={cx("h-3 w-3 rounded-[3px]", i === 0 && "bg-surface-2")} style={i ? { background: "var(--series-1)", opacity: o } : undefined} />)} Meta cumplida
        </span>
      </div>
    </div>
  );
}
