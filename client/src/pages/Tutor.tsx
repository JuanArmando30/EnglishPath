import { useEffect, useRef, useState } from "react";
import { Bot, Plus, Send, Trash2, User as UserIcon } from "lucide-react";
import { api, ApiError, streamPost } from "../lib/api";
import { useApi } from "../lib/hooks";
import { useAuth } from "../lib/auth";
import { SpeakButton } from "../components/Audio";
import { AINotice, Button, ErrorBox, PageHeader, Spinner, cx } from "../components/ui";

const STARTERS = [
  "¿Cuál es la diferencia entre present perfect y past simple?",
  "Explícame cuándo usar 'make' y 'do'",
  "Corrige este texto: Yesterday I go to the cinema with my friends and we watch a very good movie.",
  "Let's practise a conversation at a hotel reception",
  "¿Qué ejercicios me recomiendas según mis errores?",
  "What's the difference between 'actually' and 'currently'?",
];

/** Renderizado ligero de markdown (negritas, cursivas, listas, código). */
function Markdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((p, i) =>
      p.startsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith("`") ? <code key={i} className="rounded bg-surface px-1">{p.slice(1, -1)}</code> : p.startsWith("*") && p.length > 2 ? <em key={i}>{p.slice(1, -1)}</em> : p,
    );
  return (
    <div className="space-y-1.5">
      {lines.map((l, i) => {
        if (/^#{1,4}\s/.test(l)) return <div key={i} className="mt-2 font-semibold">{inline(l.replace(/^#+\s/, ""))}</div>;
        if (/^\s*[-*]\s/.test(l)) return <div key={i} className="flex gap-2 pl-1"><span>•</span><span>{inline(l.replace(/^\s*[-*]\s/, ""))}</span></div>;
        if (/^\s*\d+\.\s/.test(l)) return <div key={i} className="pl-1">{inline(l)}</div>;
        if (!l.trim()) return <div key={i} className="h-1" />;
        return <p key={i}>{inline(l)}</p>;
      })}
    </div>
  );
}

export function TutorPage() {
  const { me } = useAuth();
  const list = useApi<any>("/tutor/conversations");
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeId) return setMessages([]);
    api<any>(`/tutor/conversations/${activeId}`).then((c) => setMessages(c.messages)).catch((e) => setErr(e));
  }, [activeId]);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  if (list.loading && !list.data) return <Spinner />;
  if (list.error) return <ErrorBox error={list.error} />;
  const aiEnabled = list.data.aiEnabled;

  const send = async (text: string) => {
    if (!text.trim() || streaming) return;
    setErr(null);
    let id = activeId;
    try {
      if (!id) {
        const c = await api<any>("/tutor/conversations", { body: { title: text.slice(0, 60) } });
        id = c.id;
        setActiveId(c.id);
        list.reload();
      }
      setMessages((m) => [...m, { role: "user", content: text }, { role: "assistant", content: "" }]);
      setInput("");
      setStreaming(true);
      await streamPost(`/tutor/conversations/${id}/messages`, { content: text }, (chunk) =>
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: copy[copy.length - 1].content + chunk };
          return copy;
        }),
      );
    } catch (e) {
      setErr(e as ApiError);
      setMessages((m) => (m[m.length - 1]?.content === "" ? m.slice(0, -1) : m));
    } finally {
      setStreaming(false);
    }
  };

  const remove = async (cid: number) => {
    await api(`/tutor/conversations/${cid}`, { method: "DELETE" });
    if (cid === activeId) setActiveId(null);
    list.reload();
  };

  return (
    <div>
      <PageHeader title="AI Tutor" subtitle={`Tu tutor personal adapta el idioma de sus explicaciones a tu nivel (${me?.profile.overall_level}): más español al principio, más inglés a medida que avanzas.`} />
      {!aiEnabled && <div className="mb-4"><AINotice feature="El tutor de IA" /></div>}
      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        <aside className="space-y-2">
          <Button variant="secondary" className="w-full" onClick={() => setActiveId(null)}><Plus className="h-4 w-4" aria-hidden /> Nueva conversación</Button>
          <ul className="max-h-[60vh] space-y-1 overflow-y-auto">
            {list.data.conversations.map((c: any) => (
              <li key={c.id} className={cx("group flex items-center gap-1 rounded-xl text-sm", c.id === activeId ? "bg-primary-soft text-primary" : "text-ink-2 hover:bg-surface-2")}>
                <button className="flex-1 truncate px-3 py-2 text-left" onClick={() => setActiveId(c.id)}>{c.title}</button>
                <button className="p-2 opacity-60 hover:opacity-100" onClick={() => remove(c.id)} aria-label="Eliminar conversación"><Trash2 className="h-3.5 w-3.5" /></button>
              </li>
            ))}
          </ul>
        </aside>
        <section className="flex min-h-[65vh] flex-col rounded-2xl border border-line bg-surface">
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="py-6 text-center">
                <Bot className="mx-auto h-10 w-10 text-primary" aria-hidden />
                <p className="mt-2 font-medium text-ink">¿En qué te ayudo hoy?</p>
                <div className="mx-auto mt-4 grid max-w-2xl gap-2 sm:grid-cols-2">
                  {STARTERS.map((s) => (
                    <button key={s} disabled={!aiEnabled} onClick={() => send(s)} className="rounded-xl border border-line px-3 py-2 text-left text-sm text-ink-2 hover:bg-surface-2 disabled:opacity-50">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={cx("flex gap-3", m.role === "user" && "flex-row-reverse")}>
                <div className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", m.role === "user" ? "bg-primary text-primary-ink" : "bg-surface-2 text-primary")}>{m.role === "user" ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</div>
                <div className={cx("max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed", m.role === "user" ? "bg-primary text-primary-ink" : "bg-surface-2 text-ink")}>
                  {m.role === "assistant" ? (m.content ? <Markdown text={m.content} /> : <span className="text-muted">Pensando…</span>) : m.content}
                  {m.role === "assistant" && m.content && !streaming && <div className="mt-1"><SpeakButton text={m.content.replace(/[*#`]/g, "").slice(0, 600)} label="Escuchar" /></div>}
                </div>
              </div>
            ))}
            <div ref={bottom} />
          </div>
          <ErrorBox error={err} />
          <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
              rows={2}
              disabled={!aiEnabled}
              placeholder="Pregunta una duda, pega un texto para corregir o pide una conversación…"
              className="flex-1 resize-none rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink"
              aria-label="Mensaje"
            />
            <Button type="submit" loading={streaming} disabled={!aiEnabled || !input.trim()} aria-label="Enviar"><Send className="h-4 w-4" /></Button>
          </form>
        </section>
      </div>
    </div>
  );
}
