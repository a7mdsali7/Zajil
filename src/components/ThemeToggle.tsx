"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle({ theme, onToggle }: { theme: "light" | "dark"; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="تبديل الوضع"
      aria-pressed={theme === "dark"}
      className="w-10 h-10 grid place-items-center rounded-full border border-border bg-surface hover:border-accent active:scale-90 transition overflow-hidden"
    >
      <span
        key={theme}
        style={{ animation: "var(--animate-icon-swap)" }}
        className="grid place-items-center"
      >
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </span>
    </button>
  );
}
