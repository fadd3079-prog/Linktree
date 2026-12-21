"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className, size = 34 }: { className?: string; size?: number }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      disabled={!mounted}
      style={{ width: size, height: size }}
      title={isDark ? "Ganti ke Tema Terang" : "Ganti ke Tema Gelap"}
      aria-label={isDark ? "Ganti ke Tema Terang" : "Ganti ke Tema Gelap"}
      className={cn(
        "inline-flex items-center justify-center rounded-[8px] border border-[var(--lt-card-border)] bg-[var(--lt-card)] text-[var(--lt-text-primary)] shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition hover:scale-[1.04] hover:border-[var(--lt-card-border-hover)] hover:bg-[var(--lt-card-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38bdf8] active:scale-[0.96] disabled:opacity-70",
        className,
      )}
    >
      {!mounted ? (
        <span className="size-4" aria-hidden="true" />
      ) : isDark ? (
        <svg
          width={size * 0.52}
          height={size * 0.52}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
      ) : (
        <svg
          width={size * 0.52}
          height={size * 0.52}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#6366f1"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  );
}
