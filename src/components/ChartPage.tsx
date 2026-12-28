"use client";

import { Header } from "./Header";
import { SiteFooter } from "./SiteFooter";
import { UsdChart } from "./UsdChart";
import { useLocale } from "@/lib/i18n/context";

export function ChartPage() {
  const { t } = useLocale();
  return (
    <>
      <Header backHref="/" />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl mb-4 px-1">
          {t("chart.title")}
        </h1>
        <UsdChart />
      </main>
      <SiteFooter />
    </>
  );
}
