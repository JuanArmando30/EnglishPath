import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";

export type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export interface Me {
  user: { id: number; email: string; name: string; created_at: string };
  profile: {
    goals: string[];
    interests: string[];
    daily_minutes: number;
    preferred_accent: "en-US" | "en-GB" | "en-AU" | "en-IN";
    placement_done: boolean;
    overall_level: Level;
    reading_level: Level;
    listening_level: Level;
    writing_level: Level;
    speaking_level: Level;
  };
  ai: { enabled: boolean; model: string };
}

interface AuthCtx {
  me: Me | null;
  loading: boolean;
  refresh: () => Promise<void>;
  setMe: (m: Me | null) => void;
  logout: () => Promise<void>;
}
const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      setMe(await api<Me>("/auth/me"));
    } catch {
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    refresh();
    const onUnauth = () => setMe(null);
    window.addEventListener("ep:unauthorized", onUnauth);
    return () => window.removeEventListener("ep:unauthorized", onUnauth);
  }, [refresh]);
  const logout = async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    setMe(null);
  };
  return <Ctx.Provider value={{ me, loading, refresh, setMe, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
