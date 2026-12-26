"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Header } from "./Header";
import { SiteFooter } from "./SiteFooter";
import type { Currency } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { orderedEnabledCurrencies } from "@/lib/currencies";
import { useLocale } from "@/lib/i18n/context";
import { useSnapshot } from "./SnapshotProvider";

function sdgPer(code: string, bkUsd: number, currencies: Currency[]): number {
  if (code === "SDG") return 1;
  const c = currencies.find((x) => x.code === code);
  return bkUsd * (c?.rateToUsd ?? 0);
}

export function CalculatorPage() {
  const { t, locale } = useLocale();
  const { ready, snapshot } = useSnapshot();
  const { bkUsd } = snapshot;

  const SDG: Currency = useMemo(
    () => ({
      code: "SDG",
      name: "Sudanese Pound",
      nameAr: t("calc.sdgName"),
      flag: "🇸🇩",
      rateToUsd: 0,
    }),
    [t],
  );
  const enabled = useMemo(() => orderedEnabledCurrencies(snapshot), [snapshot]);
  const all = useMemo(() => [SDG, ...enabled], [SDG, enabled]);
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("SDG");
  const [amount, setAmount] = useState("1");

  const result = useMemo(() => {
    const a = Number(amount);
    if (!Number.isFinite(a)) return 0;
    const sdgFrom = sdgPer(from, bkUsd, enabled);
    const sdgTo = sdgPer(to, bkUsd, enabled);
    if (sdgTo === 0) return 0;
    return (a * sdgFrom) / sdgTo;
  }, [amount, from, to, bkUsd, enabled]);

  function swap() {
    setFrom(to);
    setTo(from);
  }

  const enabledCodes = useMemo(() => new Set(enabled.map((c) => c.code)), [enabled]);
  const quickRefs = ["USD", "EUR", "SAR", "AED", "EGP"].filter((c) => enabledCodes.has(c));

  return (
    <>
      <Header backHref="/" showCalcButton={false} />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <header
          style={{ animation: "var(--animate-fade-up)" }}
          className="mb-6 sm:mb-8"
        >
          <div className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2 mb-1.5">
            {t("calc.quickRef")} · 01
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight leading-[0.95]">
            {t("calc.title")}
          </h1>
          <p className="mt-2 text-text2 text-sm sm:text-base max-w-md">{t("calc.subtitle")}</p>
        </header>

        <section
          style={{ animation: "var(--animate-scale-in)" }}
          className="relative rounded-3xl border border-border bg-surface p-5 sm:p-7 shadow-xl shadow-black/5 dark:shadow-black/30"
        >
          <Row
            label={t("calc.from")}
            value={amount}
            onValue={setAmount}
            code={from}
            onCode={setFrom}
            options={all}
            locale={locale}
          />
          <div className="flex justify-center my-3">
            <button
              type="button"
              onClick={swap}
              aria-label={t("calc.swap")}
              className="w-11 h-11 grid place-items-center rounded-full border border-border bg-bg hover:border-accent hover:text-accent transition active:scale-95"
            >
              <ArrowLeftRight size={16} />
            </button>
          </div>
          <Row
            label={t("calc.to")}
            value={formatPrice(result, locale)}
            readOnly
            code={to}
            onCode={setTo}
            options={all}
            locale={locale}
            highlight
          />
        </section>

        {ready ? (
          <section
            style={{ animation: "var(--animate-fade-up)", animationDelay: "0.12s", opacity: 0 }}
            className="mt-8 sm:mt-10"
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2">
                {t("calc.quickRef")}
              </span>
              <span className="flex-1 h-px bg-border" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {quickRefs.map((code) => {
                const value = sdgPer(code, bkUsd, enabled);
                const c = enabled.find((x) => x.code === code);
                return (
                  <div
                    key={code}
                    className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-xl border border-border bg-bg"
                  >
                    <span className="flex items-center gap-2 text-sm">
                      <span className="text-lg">{c?.flag}</span>
                      <span className="font-mono text-xs tracking-wider uppercase text-text2">
                        {t("calc.oneOf", { code })}
                      </span>
                    </span>
                    <span className="font-display font-extrabold tnum text-lg">
                      <span className="num">{formatPrice(value, locale)}</span>
                      <span className="text-text2 font-body font-normal text-xs ms-1.5">
                        {t("hero.unit")}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}

function Row({
  label,
  value,
  onValue,
  readOnly = false,
  code,
  onCode,
  options,
  locale,
  highlight = false,
}: {
  label: string;
  value: string;
  onValue?: (v: string) => void;
  readOnly?: boolean;
  code: string;
  onCode: (v: string) => void;
  options: Currency[];
  locale: "ar" | "en";
  highlight?: boolean;
}) {
  return (
    <div
      className={
        "rounded-2xl p-4 sm:p-5 " +
        (highlight
          ? "bg-gradient-to-br from-accent/10 to-deep/10 border border-accent/30"
          : "bg-bg border border-border")
      }
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-text2">{label}</span>
        <select
          value={code}
          onChange={(e) => onCode(e.target.value)}
          className="bg-transparent text-sm font-bold outline-none cursor-pointer"
        >
          {options.map((c) => (
            <option key={c.code} value={c.code}>
              {c.flag} {c.code} — {locale === "ar" ? c.nameAr : c.name}
            </option>
          ))}
        </select>
      </div>
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onValue?.(e.target.value.replace(/[^\d.]/g, ""))}
        readOnly={readOnly}
        dir="ltr"
        className="w-full bg-transparent font-display font-extrabold text-4xl sm:text-5xl tracking-tight tnum outline-none text-start"
      />
    </div>
  );
}
