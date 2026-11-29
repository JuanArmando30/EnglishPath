import { useState } from "react";
import { Link } from "react-router-dom";
import { useApi } from "../lib/hooks";
import { ACCENT_NAMES, type Accent } from "../lib/speech";
import { Badge, ErrorBox, LevelBadge, LevelFilter, Notice, PageHeader, Spinner } from "../components/ui";

const GENRE: Record<string, string> = { story: "Historia", article: "Artículo", dialogue: "Diálogo", news: "Noticia", academic: "Académico", email: "Correo" };
const CONTEXT: Record<string, string> = { everyday: "Cotidiano", professional: "Profesional", academic: "Académico" };

export function ActivityListPage({ module }: { module: "reading" | "listening" }) {
  const { data, error, loading, reload } = useApi<any>(`/${module}`);
  const [level, setLevel] = useState<string>("rec");
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const lv = level === "rec" ? data.recommendedLevel : level;
  const items = data.items.filter((i: any) => lv === "all" || i.level === lv);

  return (
    <div>
      <PageHeader
        title={module === "reading" ? "Reading" : "Listening"}
        subtitle={module === "reading" ? "Lecturas por nivel con preguntas de comprensión, vocabulario en contexto, inferencia y gramática. Toca palabras desconocidas para consultarlas." : "Conversaciones y audios con distintos acentos. La transcripción se muestra solo al terminar para entrenar tu oído."}
      />
      {data.reinforcement && <div className="mb-4"><Notice tone="warn">Tus últimos resultados fueron bajos: te recomendamos reforzar con actividades de {data.recommendedLevel} antes de avanzar.</Notice></div>}
      <div className="mb-5"><LevelFilter value={lv} onChange={setLevel} recommended={data.recommendedLevel} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((it: any) => (
          <Link key={it.id} to={`/${module}/${it.id}`} className="rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-primary">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-ink">{it.title}</h3>
              <LevelBadge level={it.level} />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {module === "reading" ? (
                <>
                  <Badge>{GENRE[it.genre]}</Badge>
                  <Badge>{it.topic}</Badge>
                  <Badge>{it.words} palabras</Badge>
                </>
              ) : (
                <>
                  <Badge>{ACCENT_NAMES[it.accent as Accent]}</Badge>
                  <Badge>{CONTEXT[it.context]}</Badge>
                </>
              )}
              {it.recommended && <Badge tone="primary">★ Recomendado</Badge>}
            </div>
            <div className="mt-3 text-xs text-muted">{it.attempts ? `Mejor resultado: ${Math.round(it.best)}% · ${it.attempts} intento(s)` : "Sin realizar"}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
