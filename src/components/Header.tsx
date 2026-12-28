"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  FileText,
  Info,
  Languages,
  Mail,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  TrendingUp,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { NotificationToggle } from "./NotificationToggle";
import { useLocale, toggleLocale } from "@/lib/i18n/context";
import { useSnapshot } from "./SnapshotProvider";

const TAPS_NEEDED = 5;
const TAP_WINDOW_MS = 1500;

// Pill switch styled exactly like the notifications toggle (AHMED: theme and
// language rows should be buttons like notifications).
function SwitchPill({
  on,
  onClick,
  label,
  stateText,
  ariaLabel,
  children,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  stateText: string;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
        on ? "border-accent bg-accent/10 text-accent" : "border-border text-text2"
      }`}
    >
      <span className="inline-flex items-center gap-2">
        {children} {label}
      </span>
      <span className="inline-flex items-center gap-2">
        <span className={`text-xs font-extrabold ${on ? "" : "opacity-70"}`}>{stateText}</span>
        <span
          aria-hidden="true"
          className={`relative inline-block h-6 w-11 shrink-0 rounded-full transition-colors ${
            on ? "bg-accent" : "bg-border"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
              on ? "start-[22px]" : "start-0.5"
            }`}
          />
        </span>
      </span>
    </button>
  );
}

export function Header({
  backHref,
  showCalcButton = true,
}: {
  backHref?: string;
  showCalcButton?: boolean;
}) {
  const { t, locale, setLocale } = useLocale();
  const { theme, toggleTheme, online } = useSnapshot();
  const router = useRouter();
  const taps = useRef<number[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  function handleLogoClick() {
    const now = Date.now();
    taps.current = [...taps.current, now].filter((ts) => now - ts <= TAP_WINDOW_MS);
    if (taps.current.length >= TAPS_NEEDED) {
      taps.current = [];
      router.push("/admin");
    }
  }

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const BackIcon = locale === "ar" ? ArrowRight : ArrowLeft;
  const close = () => setMenuOpen(false);

  const itemCls =
    "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-start transition hover:bg-accent/10 active:scale-[0.98]";

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-bg/70 border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {backHref ? (
            <Link
              href={backHref}
              aria-label={t("nav.back")}
              className="w-10 h-10 grid place-items-center rounded-full border border-border bg-surface hover:border-accent transition"
            >
              <BackIcon size={18} />
            </Link>
          ) : null}
          <button
            type="button"
            onClick={handleLogoClick}
            className="flex items-center gap-2 select-none active:scale-95 transition"
            aria-label={t("header.brand")}
          >
            <img src="/logo.svg" alt="" width={36} height={36} className="w-9 h-9 rounded-xl" />
            <span className="font-display font-extrabold text-xl sm:text-2xl">{t("header.brand")}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="w-10 h-10 grid place-items-center rounded-full border border-border bg-surface"
            aria-label={online ? t("header.online") : t("header.offline")}
            title={online ? t("header.online") : t("header.offline")}
          >
            {online ? <Wifi size={16} className="text-down" /> : <WifiOff size={16} className="text-up" />}
          </span>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={t("menu.open")}
              title={t("menu.open")}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className={`w-10 h-10 grid place-items-center rounded-full border bg-surface transition active:scale-90 ${
                menuOpen ? "border-accent text-accent" : "border-border hover:border-accent"
              }`}
            >
              {menuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>

            {menuOpen ? (
              <div
                role="menu"
                style={{ animation: "var(--animate-scale-in)", transformOrigin: "top" }}
                className="absolute end-0 top-12 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-surface p-2 shadow-xl z-50 max-h-[calc(100dvh-6rem)] overflow-y-auto"
              >
                <Link href="/chart" onClick={close} className={itemCls} role="menuitem">
                  <TrendingUp size={17} className="text-accent shrink-0" />
                  {t("menu.chart")}
                </Link>
                {showCalcButton ? (
                  <Link href="/calculator" onClick={close} className={itemCls} role="menuitem">
                    <Calculator size={17} className="shrink-0" />
                    {t("menu.calculator")}
                  </Link>
                ) : null}

                <div className="my-1.5 border-t border-border" />
                <NotificationToggle variant="menu" />
                <div className="my-1.5 border-t border-border" />

                <div className="px-1 py-1 space-y-2">
                  <SwitchPill
                    on={theme === "light"}
                    onClick={toggleTheme}
                    label={theme === "light" ? t("menu.light") : t("menu.dark")}
                    stateText={theme === "light" ? t("menu.day") : t("menu.night")}
                    ariaLabel={`${t("menu.theme")}: ${theme === "light" ? t("menu.day") : t("menu.night")}`}
                  >
                    {theme === "light" ? <Sun size={16} /> : <Moon size={16} />}
                  </SwitchPill>
                  <SwitchPill
                    on={locale === "en"}
                    onClick={() => setLocale(toggleLocale(locale))}
                    label={t("menu.language")}
                    stateText={locale === "en" ? "English" : "العربية"}
                    ariaLabel={`${t("menu.language")}: ${locale === "en" ? "English" : "العربية"}`}
                  >
                    <Languages size={16} />
                  </SwitchPill>
                </div>

                <div className="my-1.5 border-t border-border" />
                <Link href="/about" onClick={close} className={itemCls} role="menuitem">
                  <Info size={17} className="shrink-0" />
                  {t("footer.about")}
                </Link>
                <Link href="/contact" onClick={close} className={itemCls} role="menuitem">
                  <Mail size={17} className="shrink-0" />
                  {t("footer.contact")}
                </Link>
                <Link href="/terms" onClick={close} className={itemCls} role="menuitem">
                  <FileText size={17} className="shrink-0" />
                  {t("footer.terms")}
                </Link>
                <Link href="/privacy" onClick={close} className={itemCls} role="menuitem">
                  <ShieldCheck size={17} className="shrink-0" />
                  {t("footer.privacy")}
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
