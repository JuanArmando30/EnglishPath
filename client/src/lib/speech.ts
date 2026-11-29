/**
 * Audio del navegador:
 *  - Síntesis de voz (Web Speech API, speechSynthesis) para escuchar textos con distintos acentos.
 *  - Reconocimiento de voz (SpeechRecognition; disponible en Chrome y Edge).
 *  - Grabación (MediaRecorder) para guardar y comparar grabaciones.
 */

export type Accent = "en-US" | "en-GB" | "en-AU" | "en-IN";

export const ACCENT_NAMES: Record<Accent, string> = { "en-US": "Estadounidense", "en-GB": "Británico", "en-AU": "Australiano", "en-IN": "Indio" };

export const ttsSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

let voicesCache: SpeechSynthesisVoice[] = [];
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!ttsSupported()) return Promise.resolve([]);
  const v = speechSynthesis.getVoices();
  if (v.length) return Promise.resolve((voicesCache = v));
  return new Promise((resolve) => {
    const done = () => resolve((voicesCache = speechSynthesis.getVoices()));
    speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1500);
  });
}

/** Voces disponibles para un acento; si no hay del acento exacto, cualquier voz en inglés. */
export function voicesFor(accent: Accent): SpeechSynthesisVoice[] {
  const exact = voicesCache.filter((v) => v.lang.replace("_", "-") === accent);
  return exact.length ? exact : voicesCache.filter((v) => v.lang.startsWith("en"));
}

export function hasAccent(accent: Accent) {
  return voicesCache.some((v) => v.lang.replace("_", "-") === accent);
}

export function speak(text: string, opts: { accent?: Accent; rate?: number; voiceIndex?: number } = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!ttsSupported()) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    const accent = opts.accent ?? "en-US";
    u.lang = accent;
    const vs = voicesFor(accent);
    if (vs.length) u.voice = vs[(opts.voiceIndex ?? 0) % vs.length];
    u.rate = opts.rate ?? 1;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (ttsSupported()) speechSynthesis.cancel();
}

// ───────────── Reconocimiento de voz ─────────────
type Recognition = any;
export function recognitionSupported(): boolean {
  return typeof window !== "undefined" && Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export interface RecordingResult {
  transcript: string;
  audio: Blob | null;
  durationSec: number;
  recognitionAvailable: boolean;
}

/**
 * Inicia grabación + reconocimiento simultáneos. Devuelve un controlador con stop().
 */
export async function startRecording(onInterim: (text: string) => void, lang: Accent = "en-US") {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "";
  const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.start();
  const started = performance.now();

  let finalText = "";
  let rec: Recognition | null = null;
  let stopped = false;
  const available = recognitionSupported();
  if (available) {
    const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript + " ";
        else interim += e.results[i][0].transcript;
      }
      onInterim((finalText + interim).trim());
    };
    // Chrome detiene el reconocimiento tras silencios: se reinicia mientras se graba
    rec.onend = () => {
      if (!stopped) try { rec.start(); } catch { /* noop */ }
    };
    rec.onerror = () => {};
    try { rec.start(); } catch { /* noop */ }
  }

  return {
    stop(): Promise<RecordingResult> {
      stopped = true;
      return new Promise((resolve) => {
        const finish = () => {
          stream.getTracks().forEach((t) => t.stop());
          resolve({
            transcript: finalText.trim(),
            audio: chunks.length ? new Blob(chunks, { type: recorder.mimeType || "audio/webm" }) : null,
            durationSec: Math.round((performance.now() - started) / 100) / 10,
            recognitionAvailable: available,
          });
        };
        recorder.onstop = () => setTimeout(finish, available ? 600 : 0); // da tiempo al último resultado final
        try { rec?.stop(); } catch { /* noop */ }
        recorder.stop();
      });
    },
  };
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

export function decodeLines(b64: string): { speaker: string; text: string }[] {
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}
