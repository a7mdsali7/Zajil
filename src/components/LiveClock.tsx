"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Clock } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";

export function LiveClock() {
  const { locale } = useLocale();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (now == null) return null;

  const tag = locale === "ar" ? "ar-EG-u-nu-arab" : "en-US-u-nu-arab";
  const d = new Date(now);
  const time = d.toLocaleTimeString(tag, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  const date = d.toLocaleDateString(tag, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1 text-xs sm:text-sm text-text2">
      <span className="inline-flex items-center gap-1.5 font-bold">
        <CalendarDays size={14} className="opacity-70" />
        <span>{date}</span>
      </span>
      <span className="inline-flex items-center gap-1.5 font-bold tnum">
        <Clock size={14} className="opacity-70" />
        <span dir="ltr">{time}</span>
      </span>
    </div>
  );
}
