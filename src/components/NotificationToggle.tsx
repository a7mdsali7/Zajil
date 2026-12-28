"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, BellRing } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { loadNotifyPrefs, saveNotifyPrefs, syncPushSubscription } from "@/lib/notify";

// One switch only: notifications on or off (AHMED, twice). Internally the
// stored prefs keep the {up, down} shape for backend compatibility, always
// set together — enabling subscribes to both increase and decrease alerts.
export function NotificationToggle({ variant = "icon" }: { variant?: "icon" | "menu" }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const saved = loadNotifyPrefs();
    const on = saved.up || saved.down;
    setEnabled(on);
    if (on) {
      // Normalize legacy one-direction prefs to both and re-sync.
      const prefs = { up: true, down: true };
      saveNotifyPrefs(prefs);
      void syncPushSubscription(prefs);
    }
    setPermission("Notification" in window ? Notification.permission : "unsupported");
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  async function toggle() {
    const next = !enabled;
    if (next && "Notification" in window && Notification.permission === "default") {
      const p = await Notification.requestPermission();
      setPermission(p);
      if (p !== "granted") return;
    }
    const prefs = { up: next, down: next };
    setEnabled(next);
    saveNotifyPrefs(prefs);
    void syncPushSubscription(prefs);
  }

  const toggleRow =
    permission === "unsupported" ? (
      <p className="text-xs text-text2 px-1">{t("notify.unsupported")}</p>
    ) : permission === "denied" ? (
      <p className="text-xs text-text2 px-1">{t("notify.denied")}</p>
    ) : (
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={`${t("notify.enable")}: ${enabled ? t("notify.enabled") : t("notify.disabled")}`}
        onClick={() => void toggle()}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
          enabled ? "border-accent bg-accent/10 text-accent" : "border-border text-text2"
        }`}
      >
        <span className="inline-flex items-center gap-2">
          {enabled ? <BellRing size={16} /> : <Bell size={16} />} {t("notify.enable")}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className={`text-xs font-extrabold ${enabled ? "" : "opacity-70"}`}>
            {enabled ? t("notify.enabled") : t("notify.disabled")}
          </span>
          <span
            aria-hidden="true"
            className={`relative inline-block h-6 w-11 shrink-0 rounded-full transition-colors ${
              enabled ? "bg-accent" : "bg-border"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                enabled ? "start-[22px]" : "start-0.5"
              }`}
            />
          </span>
        </span>
      </button>
    );

  if (variant === "menu") {
    return (
      <div className="px-1 py-1">
        <div className="flex items-center gap-2.5 px-2 py-1.5 text-sm font-bold">
          {enabled ? <BellRing size={17} className="text-accent" /> : <Bell size={17} />}
          {t("menu.notifications")}
        </div>
        <div className="ps-2 pe-1 pb-1">{toggleRow}</div>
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
          enabled ? "border-accent text-accent" : "border-border hover:border-accent"
        }`}
      >
        {enabled ? <BellRing size={18} /> : <Bell size={18} />}
      </button>
      {open ? (
        <div className="absolute end-0 top-12 w-64 rounded-2xl border border-border bg-surface p-3 shadow-xl z-50">
          <div className="font-display font-extrabold text-sm mb-2">{t("notify.title")}</div>
          {toggleRow}
        </div>
      ) : null}
    </div>
  );
}
