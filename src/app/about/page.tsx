import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "من نحن",
  description: "زاجل — منصتكم لمتابعة أسعار صرف العملات الأجنبية مقابل الجنيه السوداني.",
  alternates: { canonical: "/about" },
};

export default function Page() {
  return <InfoPage slug="about" />;
}
