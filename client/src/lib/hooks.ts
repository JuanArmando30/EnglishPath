import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "./api";

export function useApi<T>(path: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const load = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    setError(null);
    try {
      setData(await api<T>(path));
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, String(e)));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, error, loading, reload: load, setData };
}

/** Cronómetro de la actividad (segundos transcurridos desde el montaje). */
export function useTimer() {
  const start = useRef(performance.now());
  return {
    elapsed: () => Math.round((performance.now() - start.current) / 1000),
    reset: () => (start.current = performance.now()),
  };
}

export const SKILL_LABEL: Record<string, string> = {
  reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking", grammar: "Grammar", vocabulary: "Vocabulary", evaluation: "Evaluación",
};

export const STATUS_LABEL: Record<string, string> = { to_learn: "Por aprender", developing: "En desarrollo", mastered: "Dominado" };

/** Convierte una fecha del servidor (ISO-8601, o el formato antiguo "YYYY-MM-DD HH:MM:SS" en UTC) a Date. */
export function parseDate(s: string) {
  return new Date(s.includes("T") ? s : s.replace(" ", "T") + "Z");
}

export function fmtDate(s: string) {
  return parseDate(s).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
}

export function fmtDateTime(s: string) {
  return parseDate(s).toLocaleString("es", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function fmtMinutes(m: number) {
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}
