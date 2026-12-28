import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "اتصل بنا",
  description: "تواصل مع زاجل عبر تلجرام وفيسبوك وإنستغرام وتيك توك.",
  alternates: { canonical: "/contact" },
};

export default function Page() {
  return <InfoPage slug="contact" />;
}
