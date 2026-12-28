"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, BellRing, TrendingDown, TrendingUp } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { loadNotifyPrefs, saveNotifyPrefs, syncPushSubscription, type NotifyPrefs } from "@/lib/notify";

export function NotificationToggle({ variant = "icon" }: { variant?: "icon" | "menu" }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<NotifyPrefs>({ up: false, down: false });
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const saved = loadNotifyPrefs();
    setPrefs(saved);
    if (saved.up || saved.down) void syncPushSubscription(saved);
    setPermission("Notification" in window ? Notification.permission : "unsupported");
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const anyOn = prefs.up || prefs.down;

  async function toggle(kind: keyof NotifyPrefs) {
    const next = { ...prefs, [kind]: !prefs[kind] };
    if (next[kind] && "Notification" in window && Notification.permission === "default") {
      const p = await Notification.requestPermission();
      setPermission(p);
      if (p !== "granted") return;
    }
    setPrefs(next);
    saveNotifyPrefs(next);
    void syncPushSubscription(next);
  }

  const toggles =
    permission === "unsupported" ? (
      <p className="text-xs text-text2 px-1">{t("notify.unsupported")}</p>
    ) : permission === "denied" ? (
      <p className="text-xs text-text2 px-1">{t("notify.denied")}</p>
    ) : (
      <div className="grid gap-2">
        {(
          [
            { kind: "up" as const, icon: <TrendingUp size={16} />, label: t("notify.up"), on: prefs.up, onCls: "border-up bg-up/10 text-up", trackCls: "bg-up" },
            { kind: "down" as const, icon: <TrendingDown size={16} />, label: t("notify.down"), on: prefs.down, onCls: "border-down bg-down/10 text-down", trackCls: "bg-down" },
          ]
        ).map((row) => (
          <button
            key={row.kind}
            type="button"
            role="switch"
            aria-checked={row.on}
            aria-label={`${row.label}: ${row.on ? t("notify.enabled") : t("notify.disabled")}`}
            onClick={() => toggle(row.kind)}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
              row.on ? row.onCls : "border-border text-text2"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {row.icon} {row.label}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className={`text-xs font-extrabold ${row.on ? "" : "opacity-70"}`}>
                {row.on ? t("notify.enabled") : t("notify.disabled")}
              </span>
              <span
                aria-hidden="true"
                className={`relative inline-block h-6 w-11 shrink-0 rounded-full transition-colors ${
                  row.on ? row.trackCls : "bg-border"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    row.on ? "start-[22px]" : "start-0.5"
                  }`}
                />
              </span>
            </span>
          </button>
        ))}
      </div>
    );

  if (variant === "menu") {
    return (
      <div className="px-1 py-1">
        <div className="flex items-center gap-2.5 px-2 py-1.5 text-sm font-bold">
          {anyOn ? <BellRing size={17} className="text-accent" /> : <Bell size={17} />}
          {t("menu.notifications")}
        </div>
        <div className="ps-2 pe-1 pb-1">{toggles}</div>
      </div>
    );
  }

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t("notify.title")}
        title={t("notify.title")}
        className={`w-10 h-10 grid place-items-center rounded-full border bg-surface transition ${
          anyOn ? "border-accent text-accent" : "border-border hover:border-accent"
        }`}
      >
        {anyOn ? <BellRing size={18} /> : <Bell size={18} />}
      </button>
      {open ? (
        <div className="absolute end-0 top-12 w-64 rounded-2xl border border-border bg-surface p-3 shadow-xl z-50">
          <div className="font-display font-extrabold text-sm mb-2">{t("notify.title")}</div>
          {toggles}
        </div>
      ) : null}
    </div>
  );
}
