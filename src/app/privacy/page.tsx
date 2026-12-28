import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "سياسة الخصوصية",
  description: "سياسة خصوصية منصة زاجل لأسعار العملات.",
  alternates: { canonical: "/privacy" },
};

export default function Page() {
  return <InfoPage slug="privacy" />;
}
