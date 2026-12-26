"use client";

import { useEffect, useState } from "react";
import { Download, Share2, Plus, X, Bell } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { useInstall } from "./InstallProvider";

type Variant = "icon" | "pill" | "banner";

const DISMISS_KEY = "zajil:installDismissed";

export function InstallAppButton({ variant }: { variant: Variant }) {
  const { t } = useLocale();
  const { canPrompt, install } = useInstall();
  const [bannerDismissed, setBannerDismissed] = useState(true);

  useEffect(() => {
    if (variant !== "banner") return;
    setBannerDismissed(localStorage.getItem(DISMISS_KEY) === "1");
  }, [variant]);

  if (!canPrompt) return null;

  async function handleInstall() {
    await install();
  }

  function dismissBanner() {
    if (!confirm(t("install.dismissConfirm"))) return;
    localStorage.setItem(DISMISS_KEY, "1");
    setBannerDismissed(true);
  }

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handleInstall}
        aria-label={t("install.button")}
        title={t("install.button")}
        className="w-10 h-10 grid place-items-center rounded-full border border-accent/40 bg-accent/10 text-accent hover:bg-accent/20 transition active:scale-95"
      >
        <Download size={16} />
      </button>
    );
  }

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleInstall}
        className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 text-accent px-3 py-1.5 text-xs font-bold hover:bg-accent/20 transition active:scale-95"
      >
        <Download size={14} />
        {t("install.short")}
      </button>
    );
  }

  if (bannerDismissed) return null;

  return (
    <aside
      style={{ animation: "var(--animate-fade-up)" }}
      className="rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/10 to-deep/10 p-4 sm:p-5"
    >
      <div className="flex items-center gap-3 sm:gap-4 mb-3">
        <div className="w-11 h-11 sm:w-12 sm:h-12 grid place-items-center rounded-xl bg-accent/20 text-accent shrink-0">
          <Bell size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-display font-extrabold text-sm sm:text-base">{t("install.bannerTitle")}</div>
          <div className="text-xs sm:text-sm text-text2">{t("install.bannerBody")}</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleInstall}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent hover:bg-deep text-white font-bold px-4 py-2.5 text-sm transition active:scale-95"
        >
          <Download size={14} />
          {t("install.short")}
        </button>
        <button
          type="button"
          onClick={dismissBanner}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-bg text-text2 hover:border-accent hover:text-accent font-bold px-4 py-2.5 text-sm transition active:scale-95"
        >
          <X size={14} />
          {t("install.dismiss")}
        </button>
      </div>
    </aside>
  );
}

export function IosInstallSheet() {
  const { t } = useLocale();
  const { showIosSheet, dismissIosSheet } = useInstall();

  if (!showIosSheet) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={dismissIosSheet}
      className="fixed inset-0 z-50 grid place-items-end sm:place-items-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ animation: "var(--animate-scale-in)" }}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-2xl shadow-black/30 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2 mb-1">
              {t("install.iosLabel")}
            </div>
            <h3 className="font-display font-extrabold text-xl">{t("install.iosTitle")}</h3>
          </div>
          <button
            type="button"
            aria-label={t("install.close")}
            onClick={dismissIosSheet}
            className="w-9 h-9 grid place-items-center rounded-lg border border-border bg-bg hover:border-accent hover:text-accent transition active:scale-95"
          >
            <X size={16} />
          </button>
        </div>

        <ol className="space-y-3">
          <Step n={1} icon={<Share2 size={16} />} text={t("install.iosStep1")} />
          <Step n={2} icon={<Plus size={16} />} text={t("install.iosStep2")} />
          <Step n={3} icon={<Download size={16} />} text={t("install.iosStep3")} />
        </ol>

        <button
          type="button"
          onClick={dismissIosSheet}
          className="w-full rounded-xl bg-accent hover:bg-deep text-white font-bold py-3 transition active:scale-95"
        >
          {t("install.close")}
        </button>
      </div>
    </div>
  );
}

function Step({ n, icon, text }: { n: number; icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-3 p-3 rounded-xl bg-bg border border-border">
      <span className="w-7 h-7 grid place-items-center rounded-full bg-accent/15 text-accent font-bold text-xs tnum shrink-0">
        {n}
      </span>
      <span className="text-accent shrink-0">{icon}</span>
      <span className="text-sm">{text}</span>
    </li>
  );
}
