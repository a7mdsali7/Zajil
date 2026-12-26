"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastKind = "success" | "info" | "error";
type Phase = "enter" | "leave";
type ToastItem = { id: number; message: string; kind: ToastKind; phase: Phase };

type Ctx = { show: (message: string, kind?: ToastKind) => void };
const ToastCtx = createContext<Ctx | null>(null);

const VISIBLE_MS = 2400;
const EXIT_MS = 220;

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const removeNow = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
    const timers = timersRef.current;
    const pending = timers.get(id);
    if (pending) {
      clearTimeout(pending);
      timers.delete(id);
    }
  }, []);

  const startLeave = useCallback(
    (id: number) => {
      setItems((prev) => prev.map((t) => (t.id === id ? { ...t, phase: "leave" } : t)));
      const handle = setTimeout(() => removeNow(id), EXIT_MS);
      timersRef.current.set(id, handle);
    },
    [removeNow],
  );

  const show = useCallback(
    (message: string, kind: ToastKind = "info") => {
      const id = nextId++;
      setItems((prev) => [...prev, { id, message, kind, phase: "enter" }]);
      const handle = setTimeout(() => startLeave(id), VISIBLE_MS);
      timersRef.current.set(id, handle);
    },
    [startLeave],
  );

  useEffect(
    () => () => {
      timersRef.current.forEach((h) => clearTimeout(h));
      timersRef.current.clear();
    },
    [],
  );

  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      <div className="fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 pointer-events-none">
        {items.map((t) => (
          <button
            type="button"
            key={t.id}
            onClick={() => startLeave(t.id)}
            style={{
              animation:
                t.phase === "enter"
                  ? "var(--animate-toast-in)"
                  : "var(--animate-toast-out)",
            }}
            className={cn(
              "pointer-events-auto rounded-2xl px-4 py-2.5 shadow-xl border text-sm font-bold flex items-center gap-2 backdrop-blur cursor-pointer",
              t.kind === "success" && "bg-success/10 border-success/30 text-success",
              t.kind === "error" && "bg-danger/10 border-danger/30 text-danger",
              t.kind === "info" && "bg-accent/10 border-accent/30 text-accent",
            )}
          >
            {t.kind === "success" && <CheckCircle2 size={16} />}
            {t.kind === "error" && <XCircle size={16} />}
            {t.kind === "info" && <Info size={16} />}
            <span>{t.message}</span>
          </button>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be inside ToastProvider");
  return ctx;
}

export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}
