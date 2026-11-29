import { useEffect, useRef, useState } from "react";
import { Mic, Pause, Play, Square, Volume2 } from "lucide-react";
import { ACCENT_NAMES, hasAccent, loadVoices, recognitionSupported, speak, startRecording, stopSpeaking, ttsSupported, type Accent, type RecordingResult } from "../lib/speech";
import { Button, Notice, cx } from "./ui";

/** Reproductor de diálogos con TTS: velocidad ajustable, reproducción lenta y repetición. */
export function DialoguePlayer({ lines, accent, audioUrl }: { lines: { speaker: string; text: string }[]; accent: Accent; audioUrl?: string | null }) {
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [plays, setPlays] = useState(0);
  const [accentOk, setAccentOk] = useState(true);
  const cancelled = useRef(false);
  useEffect(() => {
    loadVoices().then(() => setAccentOk(hasAccent(accent)));
    return () => stopSpeaking();
  }, [accent]);

  if (audioUrl) return <audio controls src={audioUrl} className="w-full" />;
  if (!ttsSupported()) return <Notice tone="warn">Tu navegador no admite síntesis de voz. Usa Chrome, Edge o Safari actualizados.</Notice>;

  const play = async (r = rate) => {
    stopSpeaking();
    cancelled.current = false;
    setPlaying(true);
    setPlays((p) => p + 1);
    const speakers = [...new Set(lines.map((l) => l.speaker))];
    for (const l of lines) {
      if (cancelled.current) break;
      await speak(l.text, { accent, rate: r, voiceIndex: speakers.indexOf(l.speaker) });
      await new Promise((res) => setTimeout(res, 250));
    }
    setPlaying(false);
  };
  const stop = () => {
    cancelled.current = true;
    stopSpeaking();
    setPlaying(false);
  };

  return (
    <div className="rounded-2xl border border-line bg-surface-2 p-4">
      <div className="flex flex-wrap items-center gap-3">
        {playing ? (
          <Button onClick={stop} variant="secondary"><Pause className="h-4 w-4" aria-hidden /> Detener</Button>
        ) : (
          <Button onClick={() => play()}><Play className="h-4 w-4" aria-hidden /> {plays ? "Repetir" : "Reproducir"}</Button>
        )}
        <Button variant="secondary" onClick={() => play(0.7)} disabled={playing}>🐢 Lento</Button>
        <label className="flex items-center gap-2 text-sm text-ink-2">
          Velocidad
          <input type="range" min={0.5} max={1.3} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} aria-label="Velocidad" />
          <span className="w-8 font-medium text-ink">{rate.toFixed(1)}×</span>
        </label>
        <span className="text-xs text-muted">Acento: {ACCENT_NAMES[accent]} · reproducciones: {plays}</span>
      </div>
      <p className="mt-2 text-xs text-muted">
        Audio generado con la voz sintetizada de tu navegador.{!accentOk && ` Tu sistema no tiene una voz ${ACCENT_NAMES[accent].toLowerCase()} instalada; se usa otra voz en inglés.`}
      </p>
    </div>
  );
}

export function SpeakButton({ text, accent = "en-US", label, rate = 1 }: { text: string; accent?: Accent; label?: string; rate?: number }) {
  return (
    <button type="button" onClick={() => { loadVoices().then(() => speak(text, { accent, rate })); }} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-primary hover:bg-primary-soft" aria-label={`Escuchar: ${text}`}>
      <Volume2 className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}

/** Grabadora con reconocimiento de voz en vivo. */
export function Recorder({ onDone, accent = "en-US", disabled }: { onDone: (r: RecordingResult) => void; accent?: Accent; disabled?: boolean }) {
  const [state, setState] = useState<"idle" | "recording" | "processing">("idle");
  const [interim, setInterim] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const ctl = useRef<Awaited<ReturnType<typeof startRecording>> | null>(null);
  const supported = typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== "undefined";

  const start = async () => {
    setErr(null);
    setInterim("");
    try {
      ctl.current = await startRecording(setInterim, accent);
      setState("recording");
    } catch {
      setErr("No se pudo acceder al micrófono. Revisa los permisos del navegador.");
    }
  };
  const stop = async () => {
    if (!ctl.current) return;
    setState("processing");
    const r = await ctl.current.stop();
    ctl.current = null;
    setState("idle");
    onDone(r);
  };

  if (!supported) return <Notice tone="warn">Tu navegador no permite grabar audio.</Notice>;
  return (
    <div className="space-y-3">
      {!recognitionSupported() && (
        <Notice tone="warn">Tu navegador no ofrece reconocimiento de voz (disponible en Chrome y Edge). Podrás grabarte y escucharte, pero no se podrá evaluar automáticamente.</Notice>
      )}
      <div className="flex items-center gap-3">
        {state === "recording" ? (
          <Button variant="danger" onClick={stop}><Square className="h-4 w-4" aria-hidden /> Detener</Button>
        ) : (
          <Button onClick={start} disabled={disabled || state === "processing"} loading={state === "processing"}><Mic className="h-4 w-4" aria-hidden /> Grabar</Button>
        )}
        {state === "recording" && <span className="flex items-center gap-2 text-sm text-bad"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-bad" /> Grabando…</span>}
      </div>
      {(state === "recording" || interim) && (
        <div className={cx("min-h-12 rounded-xl border border-line bg-bg p-3 text-sm", interim ? "text-ink" : "text-muted")} aria-live="polite">
          {interim || "Habla en inglés…"}
        </div>
      )}
      {err && <p className="text-sm text-bad">{err}</p>}
    </div>
  );
}
