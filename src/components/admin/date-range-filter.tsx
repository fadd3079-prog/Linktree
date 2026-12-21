"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PRESETS = [
  { key: "today", label: "Hari ini" },
  { key: "7d", label: "7 hari" },
  { key: "30d", label: "30 hari" },
  { key: "90d", label: "90 hari" },
  { key: "all", label: "Semua" },
] as const;

export function DateRangeFilter({
  range,
  includeBots,
  startDate,
  endDate,
}: {
  range: string;
  includeBots: boolean;
  startDate: string;
  endDate: string;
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
    router.push(`/admin?${query.toString()}`);
  }

  function applyCustom(event: React.FormEvent) {
    event.preventDefault();
    if (!from || !to) {
      setError("Pilih tanggal awal dan akhir.");
      return;
    }
    if (from > to) {
      setError("Tanggal awal tidak boleh melebihi tanggal akhir.");
      return;
    }
    setError("");
    navigate({ range: "custom", bots: includeBots, from, to });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Rentang tanggal">
        {PRESETS.map((preset) => (
          <Button
            key={preset.key}
            type="button"
            size="sm"
            variant={range === preset.key && !showCustom ? "default" : "outline"}
            onClick={() => {
              setShowCustom(false);
              setError("");
              navigate({ range: preset.key, bots: includeBots });
            }}
          >
            {preset.label}
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          variant={range === "custom" || showCustom ? "default" : "outline"}
          onClick={() => {
            setShowCustom((v) => !v);
            setError("");
          }}
        >
          <CalendarDays className="size-3.5" aria-hidden="true" />
          Kustom
        </Button>
        <Button
          type="button"
          size="sm"
          variant={includeBots ? "default" : "outline"}
          className={cn(includeBots && "bg-amber-600 text-white hover:bg-amber-700")}
          onClick={() =>
            navigate({
              range,
              bots: !includeBots,
              from: range === "custom" ? from : undefined,
              to: range === "custom" ? to : undefined,
            })
          }
        >
          {includeBots ? "Bot termasuk" : "Sertakan bot"}
        </Button>
      </div>

      {showCustom ? (
        <form
          onSubmit={applyCustom}
          className="flex flex-wrap items-end gap-2 rounded-xl border bg-card p-3"
        >
          <div className="space-y-1">
            <label htmlFor="range-from" className="text-xs font-medium text-muted-foreground">
              Dari (WIB)
            </label>
            <Input
              id="range-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-9 w-40"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="range-to" className="text-xs font-medium text-muted-foreground">
              Sampai (WIB)
            </label>
            <Input
              id="range-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-9 w-40"
            />
          </div>
          <Button type="submit" size="sm" className="h-9">
            Terapkan
          </Button>
          {error ? <p className="w-full text-xs text-destructive">{error}</p> : null}
        </form>
      ) : null}
    </div>
  );
}
