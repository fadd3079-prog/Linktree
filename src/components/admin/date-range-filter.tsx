"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PRESETS = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "90d", label: "90D" },
  { key: "all", label: "All" },
] as const;

export function DateRangeFilter({
  range,
  includeBots,
  startDate,
  endDate,
  basePath = "/admin",
  showBotsToggle = true,
}: {
  range: string;
  includeBots: boolean;
  startDate: string;
  endDate: string;
  basePath?: string;
  showBotsToggle?: boolean;
}) {
  const router = useRouter();
  const [showCustom, setShowCustom] = useState(range === "custom");
  const [from, setFrom] = useState(startDate);
  const [to, setTo] = useState(endDate);
  const [error, setError] = useState("");

  function navigate(params: { range: string; bots: boolean; from?: string; to?: string }) {
    const query = new URLSearchParams();
    query.set("range", params.range);
    if (params.range === "custom" && params.from && params.to) {
      query.set("from", params.from);
      query.set("to", params.to);
    }
    if (params.bots) query.set("bots", "1");
    router.push(`${basePath}?${query.toString()}`);
  }

  function applyCustom(event: React.FormEvent) {
    event.preventDefault();
    if (!from || !to) {
      setError("Select start and end dates.");
      return;
    }
    if (from > to) {
      setError("Start date must be before end date.");
      return;
    }
    setError("");
    navigate({ range: "custom", bots: includeBots, from, to });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3" role="group" aria-label="Date range">
        <div className="flex flex-wrap items-center gap-1 rounded-[var(--lt-radius-card-sm)] border border-[var(--lt-border-subtle)] bg-[var(--lt-surface-control)] p-1">
          {PRESETS.map((preset) => {
            const active = range === preset.key && !showCustom;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => {
                  setShowCustom(false);
                  setError("");
                  navigate({ range: preset.key, bots: includeBots });
                }}
                className={cn(
                  "inline-flex h-9 min-w-[44px] items-center justify-center rounded-[var(--lt-radius-control)] px-3 text-[13px] font-medium transition",
                  active
                    ? "app-btn-accent font-semibold"
                    : "text-[var(--lt-text-secondary)] hover:bg-[var(--lt-surface-control-hover)] hover:text-[var(--lt-text-primary)]",
                )}
              >
                {preset.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setShowCustom((v) => !v);
              setError("");
            }}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-1.5 rounded-[var(--lt-radius-control)] px-3 text-[13px] font-medium transition",
              range === "custom" || showCustom
                ? "app-btn-accent font-semibold"
                : "text-[var(--lt-text-secondary)] hover:bg-[var(--lt-surface-control-hover)] hover:text-[var(--lt-text-primary)]",
            )}
          >
            <CalendarDays className="size-3.5" aria-hidden="true" />
            Custom
          </button>
        </div>

        {showBotsToggle ? (
          <button
            type="button"
            onClick={() =>
              navigate({
                range,
                bots: !includeBots,
                from: range === "custom" ? from : undefined,
                to: range === "custom" ? to : undefined,
              })
            }
            aria-pressed={includeBots}
            className={cn(
              "inline-flex h-11 items-center justify-center rounded-[var(--lt-radius-control)] px-3.5 text-[13px] font-medium transition",
              includeBots
                ? "border border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                : "app-control text-[var(--lt-text-secondary)] hover:text-[var(--lt-text-primary)]",
            )}
          >
            {includeBots ? "Bots included" : "Include bots"}
          </button>
        ) : null}
      </div>

      {showCustom ? (
        <form onSubmit={applyCustom} className="app-surface-sm flex flex-wrap items-end gap-3 p-4">
          <div className="min-w-[140px] flex-1 space-y-1.5 sm:flex-none">
            <label htmlFor="range-from" className="text-[12px] font-medium text-[var(--lt-text-secondary)]">
              From (WIB)
            </label>
            <Input
              id="range-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-11 w-full sm:w-40"
            />
          </div>
          <div className="min-w-[140px] flex-1 space-y-1.5 sm:flex-none">
            <label htmlFor="range-to" className="text-[12px] font-medium text-[var(--lt-text-secondary)]">
              To (WIB)
            </label>
            <Input
              id="range-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-11 w-full sm:w-40"
            />
          </div>
          <button
            type="submit"
            className="app-btn-accent flex h-11 w-full items-center justify-center px-5 text-[13px] font-semibold sm:w-auto"
          >
            Apply
          </button>
          {error ? <p className="w-full text-[12px] text-destructive">{error}</p> : null}
        </form>
      ) : null}
    </div>
  );
}
