"use client";

import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowUpDown, Download, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatWibDateTime } from "@/lib/analytics/utils";
import { cn } from "@/lib/utils";

export type VisitorEvent = {
  id: string;
  session_id: string | null;
  created_at: string;
  event_type: string;
  path: string;
  link_title: string | null;
  source: string;
  source_domain: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  device: string | null;
  browser: string | null;
  os: string | null;
  ip: string | null;
  is_bot: boolean;
};

function csvCell(value: unknown): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function VisitorsTable({
  events,
  showKindFilter = true,
}: {
  events: VisitorEvent[];
  showKindFilter?: boolean;
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "created_at", desc: true }]);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [kind, setKind] = useState<"all" | "people" | "bots">("all");
  const [sessionFilter, setSessionFilter] = useState("");

  const sources = useMemo(
    () => [...new Set(events.map((e) => e.source))].sort((a, b) => a.localeCompare(b)),
    [events],
  );

  const columns: ColumnDef<VisitorEvent>[] = useMemo(
    () => [
      {
        accessorKey: "created_at",
        header: "Time (WIB)",
        cell: ({ row }) => (
          <span className="text-[12px] whitespace-nowrap text-[var(--lt-text-secondary)] tabular-nums">
            {formatWibDateTime(row.original.created_at)}
          </span>
        ),
      },
      {
        accessorKey: "source",
        header: "Source",
        cell: ({ row }) => {
          const ev = row.original;
          const utmMeta = [ev.utm_medium, ev.utm_campaign].filter(Boolean).join(" / ");
          return (
            <div className="min-w-0">
              <span className="text-[13px] font-medium text-[var(--lt-text-primary)]">
                {ev.source}
              </span>
              {ev.source_domain || utmMeta ? (
                <span className="block max-w-44 truncate text-[11px] text-[var(--lt-text-secondary)]">
                  {ev.source_domain ?? utmMeta}
                </span>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "activity",
        header: "Activity",
        accessorFn: (r) => (r.event_type === "click" ? `Clicked: ${r.link_title ?? ""}` : "Viewed page"),
        cell: ({ row }) => {
          const ev = row.original;
          const isClick = ev.event_type === "click";
          return (
            <div className="flex items-center gap-2">
              <span className={cn("max-w-52 truncate text-[13px]", isClick ? "font-medium" : "text-[var(--lt-text-secondary)]")}>
                {isClick ? `Clicked: ${ev.link_title ?? "Link"}` : "Viewed page"}
              </span>
              {ev.session_id ? (
                <button
                  type="button"
                  title={`Filter session ${ev.session_id}`}
                  onClick={() => setSessionFilter(ev.session_id ?? "")}
                  className="shrink-0 rounded-full bg-[var(--lt-badge-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--lt-text-secondary)] transition hover:text-[var(--lt-text-primary)]"
                >
                  {ev.session_id.slice(0, 6)}
                </button>
              ) : null}
            </div>
          );
        },
      },
      { accessorKey: "device", header: "Device" },
      { accessorKey: "browser", header: "Browser" },
      { accessorKey: "os", header: "OS" },
      {
        accessorKey: "ip",
        header: "IP",
        cell: ({ row }) => (
          <span className="font-mono text-[12px] whitespace-nowrap text-[var(--lt-text-secondary)]">
            {row.original.ip ?? "-"}
          </span>
        ),
      },
      {
        accessorKey: "is_bot",
        header: "Type",
        cell: ({ row }) => (
          <span
            className={cn(
              "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
              row.original.is_bot
                ? "bg-destructive/12 text-destructive"
                : "bg-[var(--lt-badge-bg)] text-[var(--lt-text-primary)]",
            )}
          >
            {row.original.is_bot ? "Bot" : "Visitor"}
          </span>
        ),
      },
    ],
    [],
  );

  const filtered = useMemo(
    () =>
      events.filter((e) => {
        if (sessionFilter && e.session_id !== sessionFilter) return false;
        if (source !== "all" && e.source !== source) return false;
        if (kind === "people" && e.is_bot) return false;
        if (kind === "bots" && !e.is_bot) return false;
        if (!query.trim()) return true;
        const hay =
          `${e.source} ${e.source_domain ?? ""} ${e.utm_source ?? ""} ${e.utm_campaign ?? ""} ${e.link_title ?? ""} ${e.ip ?? ""} ${e.browser ?? ""} ${e.os ?? ""} ${e.session_id ?? ""}`.toLowerCase();
        return hay.includes(query.trim().toLowerCase());
      }),
    [events, query, source, kind, sessionFilter],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });

  function exportCsv() {
    const rows = [
      [
        "time_wib",
        "session_id",
        "source",
        "domain",
        "utm_source",
        "utm_medium",
        "utm_campaign",
        "activity",
        "device",
        "browser",
        "os",
        "ip",
        "type",
      ],
      ...filtered.map((e) => [
        formatWibDateTime(e.created_at),
        e.session_id ?? "",
        e.source,
        e.source_domain ?? "",
        e.utm_source ?? "",
        e.utm_medium ?? "",
        e.utm_campaign ?? "",
        e.event_type === "click" ? `Clicked: ${e.link_title ?? ""}` : "Viewed page",
        e.device ?? "",
        e.browser ?? "",
        e.os ?? "",
        e.ip ?? "",
        e.is_bot ? "Bot" : "Visitor",
      ]),
    ];
    const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "visitor-activity.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:min-w-[200px] sm:max-w-sm sm:flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--lt-text-secondary)]"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search source, IP, link, browser..."
            className="pl-9"
            aria-label="Search visitor activity"
          />
        </div>

        <Select value={source} onValueChange={(v) => setSource(v ?? "all")}>
          <SelectTrigger className="min-w-[136px] flex-1 sm:w-40 sm:flex-none" aria-label="Source filter">
            <SelectValue>{source === "all" ? "All sources" : source}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            {sources.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {showKindFilter ? (
          <Select value={kind} onValueChange={(v) => setKind((v ?? "all") as typeof kind)}>
            <SelectTrigger className="min-w-[116px] flex-1 sm:w-32 sm:flex-none" aria-label="Traffic type">
              <SelectValue>
                {kind === "all" ? "All" : kind === "people" ? "People" : "Bots"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="people">People</SelectItem>
              <SelectItem value="bots">Bots</SelectItem>
            </SelectContent>
          </Select>
        ) : null}

        <button
          type="button"
          className="app-control inline-flex h-11 items-center justify-center gap-2 px-4 text-[13px] font-medium text-[var(--lt-text-primary)] disabled:opacity-45"
          disabled={filtered.length === 0}
          onClick={exportCsv}
        >
          <Download className="size-4 opacity-75" aria-hidden="true" /> Export CSV
        </button>

        {sessionFilter ? (
          <button
            type="button"
            onClick={() => setSessionFilter("")}
            className="inline-flex h-11 items-center gap-1.5 rounded-[var(--lt-radius-control)] border border-[var(--lt-focus)]/40 bg-[var(--lt-focus)]/10 px-3 text-[12px] font-medium text-[var(--lt-text-primary)]"
          >
            Session {sessionFilter.slice(0, 6)}
            <X className="size-3.5" aria-hidden="true" />
          </button>
        ) : null}

        <span className="ml-auto text-[12px] text-[var(--lt-text-secondary)] tabular-nums">
          {filtered.length} events
        </span>
      </div>

      <div className="app-surface overflow-x-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="border-[var(--lt-border-subtle)] hover:bg-transparent">
                {hg.headers.map((h) => (
                  <TableHead
                    key={h.id}
                    className="text-[12px] font-medium text-[var(--lt-text-secondary)]"
                  >
                    <button
                      type="button"
                      className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap hover:text-[var(--lt-text-primary)]"
                      onClick={h.column.getToggleSortingHandler()}
                    >
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      <ArrowUpDown className="size-3.5 opacity-50" aria-hidden="true" />
                    </button>
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="border-[var(--lt-border-subtle)] hover:bg-[var(--lt-surface-card-hover)]"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="whitespace-nowrap">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="py-12 text-center text-[13px] text-[var(--lt-text-secondary)]"
                >
                  No visitor activity yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <span className="text-[var(--lt-text-secondary)] tabular-nums">
          Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            className="app-control inline-flex h-11 items-center px-4 text-[13px] font-medium text-[var(--lt-text-primary)] disabled:opacity-45"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            Previous
          </button>
          <button
            type="button"
            className="app-control inline-flex h-11 items-center px-4 text-[13px] font-medium text-[var(--lt-text-primary)] disabled:opacity-45"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
