"use client";

import Link from "next/link";
import { Facebook, Instagram, ShieldAlert } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { InstallAppButton } from "./InstallAppButton";

export function SiteFooter() {
  const { t } = useLocale();
  return (
    <footer className="mt-6 sm:mt-8 border-t border-border bg-surface/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <aside className="rounded-2xl border border-border bg-bg/60 px-4 py-3.5 text-start text-[13px] leading-6 text-text2">
          <div className="flex items-center justify-start gap-2 mb-1.5 text-accent font-bold text-sm">
            <ShieldAlert size={16} />
            {t("legal.title")}
          </div>
          <ul className="list-disc list-inside space-y-1 text-start marker:text-accent/70">
            <li>{t("legal.item1")}</li>
            <li>{t("legal.item2")}</li>
            <li>{t("legal.item3")}</li>
          </ul>
        </aside>

        <nav
          aria-label="Info"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-medium"
        >
          <Link href="/privacy" className="text-accent hover:text-deep dark:hover:text-text transition">
            {t("footer.privacy")}
          </Link>
          <Link href="/terms" className="text-accent hover:text-deep dark:hover:text-text transition">
            {t("footer.terms")}
          </Link>
          <Link href="/about" className="text-accent hover:text-deep dark:hover:text-text transition">
            {t("footer.about")}
          </Link>
          <Link href="/contact" className="text-accent hover:text-deep dark:hover:text-text transition">
            {t("footer.contact")}
          </Link>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-border/60 pt-4 text-xs text-text2">
          <span className="flex items-center gap-3">
            <span className="font-mono tracking-[0.18em] uppercase">
              © {new Date().getFullYear()} ·{" "}
              <span className="font-display font-extrabold">{t("header.brand")}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <a
                href="https://www.facebook.com/zajil.post"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook — zajil.post"
                title="Facebook — zajil.post"
                className="w-8 h-8 grid place-items-center rounded-full border border-border text-text2 hover:text-text hover:border-accent transition"
              >
                <Facebook size={15} />
              </a>
              <a
                href="https://www.tiktok.com/@zajil.post"
                target="_blank"
                rel="noreferrer"
                aria-label="TikTok — zajil.post"
                title="TikTok — zajil.post"
                className="w-8 h-8 grid place-items-center rounded-full border border-border text-text2 hover:text-text hover:border-accent transition"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/zajil.post"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram — zajil.post"
                title="Instagram — zajil.post"
                className="w-8 h-8 grid place-items-center rounded-full border border-border text-text2 hover:text-text hover:border-accent transition"
              >
                <Instagram size={15} />
              </a>
            </span>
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
