"use client";

import { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalculatorIcon, Wifi, WifiOff } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageToggle } from "./LanguageToggle";
import { NotificationToggle } from "./NotificationToggle";
import { useLocale } from "@/lib/i18n/context";
import { useSnapshot } from "./SnapshotProvider";

const TAPS_NEEDED = 5;
const TAP_WINDOW_MS = 1500;

export function Header({
  backHref,
  showCalcButton = true,
}: {
  backHref?: string;
  showCalcButton?: boolean;
}) {
  const { t, locale } = useLocale();
  const { theme, toggleTheme, online } = useSnapshot();
  const router = useRouter();
  const taps = useRef<number[]>([]);

  function handleLogoClick() {
    const now = Date.now();
    taps.current = [...taps.current, now].filter((ts) => now - ts <= TAP_WINDOW_MS);
    if (taps.current.length >= TAPS_NEEDED) {
      taps.current = [];
      router.push("/admin");
    }
  }

  const BackIcon = locale === "ar" ? ArrowRight : ArrowLeft;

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
          {showCalcButton ? (
            <Link
              href="/calculator"
              aria-label={t("header.calculator")}
              className="w-10 h-10 grid place-items-center rounded-full border border-border bg-surface hover:border-accent transition"
            >
              <CalculatorIcon size={18} />
            </Link>
          ) : null}
          <NotificationToggle />
          <LanguageToggle />
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </div>
    </header>
  );
}
