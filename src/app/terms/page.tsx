import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "الشروط والأحكام",
  description: "الشروط والأحكام لاستخدام منصة زاجل لأسعار العملات.",
  alternates: { canonical: "/terms" },
};

export default function Page() {
  return <InfoPage slug="terms" />;
}
