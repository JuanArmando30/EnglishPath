import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3, Bell, BookOpen, Bot, ClipboardCheck, GraduationCap, Headphones, LayoutDashboard, LogOut, Map, Menu, Mic, Moon, PenLine, Sun, User, Library, X,
} from "lucide-react";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { LevelBadge, cx } from "./ui";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/path", label: "Learning Path", icon: Map },
  { to: "/reading", label: "Reading", icon: BookOpen },
  { to: "/listening", label: "Listening", icon: Headphones },
  { to: "/writing", label: "Writing", icon: PenLine },
  { to: "/speaking", label: "Speaking", icon: Mic },
  { to: "/grammar", label: "Grammar", icon: GraduationCap },
  { to: "/vocabulary", label: "Vocabulary", icon: Library },
  { to: "/tutor", label: "AI Tutor", icon: Bot },
  { to: "/progress", label: "Progress", icon: BarChart3 },
  { to: "/evaluations", label: "Evaluations", icon: ClipboardCheck },
  { to: "/profile", label: "Profile", icon: User },
];

export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("ep-theme", next ? "dark" : "light"); } catch { /* noop */ }
  };
  return { dark, toggle };
}

export function Layout() {
  const { me, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<{ id: string; title: string; link: string; kind: string }[]>([]);
  const loc = useLocation();

  useEffect(() => {
    setOpen(false);
    setNotifOpen(false);
    api("/notifications").then(setNotifs).catch(() => {});
  }, [loc.pathname]);

  return (
    <div className="min-h-screen bg-bg">
      {/* Sidebar */}
      <aside className={cx("fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-surface transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")} aria-label="Navegación principal">
        <div className="flex h-16 items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-ink">
            <img src="/favicon.svg" alt="" className="h-8 w-8" /> EnglishPath
          </Link>
          <button className="rounded-lg p-1 text-muted lg:hidden" onClick={() => setOpen(false)} aria-label="Cerrar menú"><X className="h-5 w-5" /></button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cx("flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium", isActive ? "bg-primary-soft text-primary" : "text-ink-2 hover:bg-surface-2 hover:text-ink")}
            >
              <Icon className="h-4.5 w-4.5" aria-hidden /> {label}
            </NavLink>
          ))}
        </nav>
        {me && (
          <div className="border-t border-line p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-ink">{me.user.name}</div>
                <div className="flex items-center gap-1 text-xs text-muted">Nivel <LevelBadge level={me.profile.overall_level} /></div>
              </div>
              <button onClick={logout} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-ink" aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut className="h-4 w-4" /></button>
            </div>
          </div>
        )}
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 text-ink-2 hover:bg-surface-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Abrir menú"><Menu className="h-5 w-5" /></button>
          <div className="hidden text-sm text-muted sm:block">{me?.ai.enabled ? "🟢 Tutor IA disponible" : "⚪ IA no configurada"}</div>
          <div className="ml-auto flex items-center gap-1">
            <div className="relative">
              <button onClick={() => setNotifOpen((o) => !o)} className="relative rounded-lg p-2 text-ink-2 hover:bg-surface-2" aria-label={`Notificaciones (${notifs.length})`} aria-expanded={notifOpen}>
                <Bell className="h-5 w-5" />
                {notifs.length > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-bad px-1 text-[10px] font-bold text-white">{notifs.length}</span>}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-surface p-2 shadow-xl">
                  <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted">Actividades pendientes</div>
                  {notifs.length === 0 && <div className="px-3 py-4 text-sm text-muted">¡Todo al día! 🎉</div>}
                  {notifs.map((n) => (
                    <Link key={n.id} to={n.link} className="block rounded-xl px-3 py-2 text-sm text-ink hover:bg-surface-2">{n.title}</Link>
                  ))}
                </div>
              )}
            </div>
            <button onClick={toggle} className="rounded-lg p-2 text-ink-2 hover:bg-surface-2" aria-label={dark ? "Modo claro" : "Modo oscuro"} title={dark ? "Modo claro" : "Modo oscuro"}>
              {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
