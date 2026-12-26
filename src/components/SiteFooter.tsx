"use client";

import { ShieldAlert } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { InstallAppButton } from "./InstallAppButton";

export function SiteFooter() {
  const { t } = useLocale();
  return (
    <footer className="mt-6 sm:mt-8 border-t border-border bg-surface/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <aside className="rounded-2xl border border-border bg-bg/60 p-4 text-sm leading-7 text-text2">
          <div className="flex items-center gap-2 mb-2 text-accent font-bold">
            <ShieldAlert size={16} />
            {t("legal.title")}
          </div>
          <ul className="list-disc ps-5 space-y-1.5 marker:text-accent/70">
            <li>{t("legal.item1")}</li>
            <li>{t("legal.item2")}</li>
            <li>{t("legal.item3")}</li>
          </ul>
        </aside>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-text2">
          <span className="font-mono tracking-[0.18em] uppercase">
            © {new Date().getFullYear()} ·{" "}
            <span className="font-display font-extrabold">{t("header.brand")}</span>
          </span>
          <div className="flex items-center gap-3">
            <InstallAppButton variant="pill" />
            <span className="font-mono tracking-[0.22em] uppercase opacity-70">
              {t("hero.ticker")}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
