import type { Metadata } from "next";
import { ChartPage } from "@/components/ChartPage";

export const metadata: Metadata = {
  title: "حركة الدولار",
  description:
    "زاجل — حركة سعر الدولار الأمريكي مقابل الجنيه السوداني في السوق الموازي: آخر ٧ و٣٠ و٩٠ يوماً وسنة.",
  alternates: { canonical: "/chart" },
};

export default function Page() {
  return <ChartPage />;
}
