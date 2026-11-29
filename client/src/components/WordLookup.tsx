import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { SpeakButton } from "./Audio";
import { Spinner } from "./ui";

interface Entry {
  source: string;
  word: string;
  ipa: string;
  translation: string | null;
  definition: string;
  meaningInContext?: string;
  examples: string[];
  note?: string;
  wordId?: string;
}

/** Texto interactivo: toca una palabra para ver significado, pronunciación y ejemplos. */
export function InteractiveText({ text, accent = "en-US" }: { text: string; accent?: "en-US" | "en-GB" | "en-AU" | "en-IN" }) {
  const [sel, setSel] = useState<{ word: string; sentence: string; key: string } | null>(null);
  const paragraphs = text.split(/\n+/);
  return (
    <div className="relative">
      <div className="reading-text text-[1.05rem] text-ink">
        {paragraphs.map((p, pi) => {
          const sentences = p.match(/[^.!?]+[.!?]*\s*/g) ?? [p];
          return (
            <p key={pi}>
              {sentences.map((s, si) =>
                s.split(/(\s+)/).map((tok, ti) => {
                  const clean = tok.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, "");
                  if (!clean) return tok;
                  const key = `${pi}-${si}-${ti}`;
                  return (
                    <span
                      key={key}
                      role="button"
                      tabIndex={0}
                      className={`word ${sel?.key === key ? "word-selected" : ""}`}
                      onClick={() => setSel({ word: clean, sentence: s.trim(), key })}
                      onKeyDown={(e) => e.key === "Enter" && setSel({ word: clean, sentence: s.trim(), key })}
                    >
                      {tok}
                    </span>
                  );
                }),
              )}
            </p>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">💡 Toca cualquier palabra para ver su significado, pronunciación y ejemplos.</p>
      {sel && <WordCard key={sel.key} word={sel.word} sentence={sel.sentence} accent={accent} onClose={() => setSel(null)} />}
    </div>
  );
}

function WordCard({ word, sentence, accent, onClose }: { word: string; sentence: string; accent: "en-US" | "en-GB" | "en-AU" | "en-IN"; onClose: () => void }) {
  const [entry, setEntry] = useState<Entry | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    api<Entry>(`/vocabulary/dictionary/${encodeURIComponent(word.toLowerCase())}?sentence=${encodeURIComponent(sentence)}`, { signal: ctrl.signal })
      .then(setEntry)
      .catch((e) => e.name !== "AbortError" && setErr(e instanceof ApiError ? e.message : "Error"));
    return () => ctrl.abort();
  }, [word, sentence]);
  return (
    <div className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-md rounded-2xl border border-line bg-surface p-4 shadow-xl sm:inset-x-auto sm:right-6" role="dialog" aria-label={`Definición de ${word}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-ink">{entry?.word ?? word}</h3>
            <SpeakButton text={entry?.word ?? word} accent={accent} />
            <SpeakButton text={entry?.word ?? word} accent={accent} rate={0.6} label="lento" />
          </div>
          {entry?.ipa && <div className="text-sm text-muted">{entry.ipa}</div>}
        </div>
        <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-surface-2" aria-label="Cerrar"><X className="h-4 w-4" /></button>
      </div>
      {!entry && !err && <Spinner label="Buscando…" />}
      {err && <p className="mt-2 text-sm text-bad">{err}</p>}
      {entry && (
        <div className="mt-2 space-y-2 text-sm">
          {entry.translation && <div><span className="text-muted">Español:</span> <strong className="text-ink">{entry.translation}</strong></div>}
          {entry.meaningInContext && <div className="text-ink-2"><span className="text-muted">En este texto:</span> {entry.meaningInContext}</div>}
          <div className="text-ink-2">{entry.definition}</div>
          {entry.examples.length > 0 && (
            <ul className="space-y-1">
              {entry.examples.map((ex) => (
                <li key={ex} className="flex items-center gap-1 italic text-ink-2">
                  <SpeakButton text={ex} accent={accent} /> {ex}
                </li>
              ))}
            </ul>
          )}
          {entry.note && <p className="text-xs text-warn">{entry.note}</p>}
          <p className="text-xs text-muted">Fuente: {entry.source === "local" ? "diccionario EnglishPath" : entry.source === "ai" ? "tutor IA" : entry.source}</p>
        </div>
      )}
    </div>
  );
}
