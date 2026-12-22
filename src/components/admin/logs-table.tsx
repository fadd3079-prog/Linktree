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
import { ArrowUpDown, Download, Search } from "lucide-react";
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
import type { ClickLog } from "@/lib/types";
import { cn } from "@/lib/utils";

const columns: ColumnDef<ClickLog>[] = [
  {
    accessorKey: "timestamp",
    header: "Time (WIB)",
    cell: ({ row }) => (
      <span className="block text-[12px] whitespace-nowrap text-[var(--lt-text-secondary)] tabular-nums">
        {row.original.time_wib}
      </span>
    ),
  },
  {
    accessorKey: "title",
    header: "Link",
    cell: ({ row }) => (
      <div className="min-w-0 max-w-[240px]">
        <span className="block truncate text-[13px] font-medium text-[var(--lt-text-primary)]" title={row.original.title}>
          {row.original.title}
        </span>
        {row.original.referer ? (
          <span
            className="block truncate text-[11px] text-[var(--lt-text-secondary)]"
            title={row.original.referer}
          >
            {row.original.referer}
          </span>
        ) : null}
      </div>
    ),
  },
  {
    id: "client",
    header: "Client",
    accessorFn: (row) => `${row.browser} ${row.os} ${row.device}`,
    cell: ({ row }) => (
      <div className="min-w-0 max-w-[180px]">
        <span className="block truncate text-[12.5px] text-[var(--lt-text-primary)]">
          {row.original.browser} / {row.original.os}
        </span>
        <span className="block text-[11px] text-[var(--lt-text-secondary)]">
          {row.original.device}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "ip",
    header: "IP",
    cell: ({ row }) => (
      <span
        className="block max-w-[148px] truncate font-mono text-[12px] text-[var(--lt-text-secondary)]"
        title={row.original.ip}
      >
        {row.original.ip}
      </span>
    ),
  },
  {
    accessorKey: "is_bot",
    header: "Type",
    cell: ({ row }) => (
      <span
        className={cn(
          "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
          row.original.is_bot
            ? "bg-destructive/12 text-destructive"
            : "bg-[var(--lt-badge-bg)] text-[var(--lt-text-primary)]",
        )}
      >
        {row.original.is_bot ? "Bot" : "Visitor"}
      </span>
    ),
  },
];

function csvCell(value: unknown): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function exportCsv(rows: ClickLog[]) {
  const header = [
    "timestamp",
    "time_wib",
    "title",
    "url",
    "device",
    "browser",
    "os",
    "ip",
    "is_bot",
    "referer",
  ];
  const csv = [
    header.join(","),
    ...rows.map((row) =>
      [
        row.timestamp,
        row.time_wib,
        row.title,
        row.url,
        row.device,
        row.browser,
        row.os,
        row.ip,
        row.is_bot,
        row.referer,
      ]
        .map(csvCell)
        .join(","),
    ),
  ].join("\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "click-logs.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

export function LogsTable({ logs }: { logs: ClickLog[] }) {
  const [globalFilter, setGlobalFilter] = useState("");
  const [kind, setKind] = useState<"all" | "people" | "bots">("all");
  const [sorting, setSorting] = useState<SortingState>([{ id: "timestamp", desc: true }]);

  const data = useMemo(
    () => logs.filter((log) => kind === "all" || (kind === "bots" ? log.is_bot : !log.is_bot)),
    [logs, kind],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });

  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageRows = table.getRowModel().rows;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:min-w-[200px] sm:max-w-sm sm:flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--lt-text-secondary)]"
            aria-hidden="true"
          />
          <Input
            value={globalFilter}
            onChange={(event) => setGlobalFilter(event.target.value)}
            placeholder="Search link, IP, browser, OS..."
            className="pl-9"
            aria-label="Search logs"
          />
        </div>

        <Select value={kind} onValueChange={(value) => setKind((value ?? "all") as typeof kind)}>
          <SelectTrigger
            className="min-w-[116px] flex-1 sm:w-32 sm:flex-none"
            aria-label="Traffic type"
          >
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

        <button
          type="button"
          className="app-control inline-flex h-11 items-center justify-center gap-2 px-4 text-[13px] font-medium text-[var(--lt-text-primary)] disabled:opacity-50"
          disabled={filteredCount === 0}
          onClick={() => exportCsv(table.getFilteredRowModel().rows.map((row) => row.original))}
        >
          <Download className="size-4 opacity-75" aria-hidden="true" /> Export CSV
        </button>

        <span className="ml-auto text-[12px] text-[var(--lt-text-secondary)] tabular-nums">
          {filteredCount} rows
        </span>
      </div>

      {/* Desktop compact table — all 5 columns fit cleanly without horizontal clipping */}
      <div className="app-surface hidden overflow-hidden md:block">
        <Table className="w-full table-auto">
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="border-[var(--lt-border-subtle)] hover:bg-transparent">
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={cn(
                      "px-4 text-[12px] font-medium text-[var(--lt-text-secondary)] first:pl-5 last:pr-5",
                      header.id === "is_bot" && "w-[96px] text-right",
                    )}
                  >
                    <button
                      type="button"
                      className={cn(
                        "inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap hover:text-[var(--lt-text-primary)]",
                        header.id === "is_bot" && "ml-auto",
                      )}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <ArrowUpDown className="size-3.5 opacity-50" aria-hidden="true" />
                    </button>
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {pageRows.map((row) => (
              <TableRow
                key={row.id}
                className="border-[var(--lt-border-subtle)] hover:bg-[var(--lt-surface-card-hover)]"
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      "px-4 py-3 align-middle first:pl-5 last:pr-5",
                      cell.column.id === "is_bot" && "text-right",
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {pageRows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="py-12 text-center text-[13px] text-[var(--lt-text-secondary)]"
                >
                  No matching logs.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>

      {/* Mobile stacked rows — readable without sideways scrolling */}
      <div className="space-y-3 md:hidden">
        {pageRows.map((row) => {
          const log = row.original;
          return (
            <article key={row.id} className="app-surface-sm space-y-2 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-[13.5px] font-semibold text-[var(--lt-text-primary)]">
                    {log.title}
                  </h3>
                  <p className="mt-0.5 text-[11.5px] text-[var(--lt-text-secondary)] tabular-nums">
                    {log.time_wib}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    log.is_bot
                      ? "bg-destructive/12 text-destructive"
                      : "bg-[var(--lt-badge-bg)] text-[var(--lt-text-primary)]",
                  )}
                >
                  {log.is_bot ? "Bot" : "Visitor"}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--lt-border-subtle)] pt-2 text-[12px] text-[var(--lt-text-secondary)]">
                <span>
                  {log.device} · {log.browser} / {log.os}
                </span>
                <span className="max-w-full truncate font-mono text-[11.5px]" title={log.ip}>
                  {log.ip}
                </span>
              </div>
              {log.referer ? (
                <p className="truncate text-[11.5px] text-[var(--lt-text-secondary)]" title={log.referer}>
                  {log.referer}
                </p>
              ) : null}
            </article>
          );
        })}
        {pageRows.length === 0 ? (
          <div className="app-surface-sm py-12 text-center text-[13px] text-[var(--lt-text-secondary)]">
            No matching logs.
          </div>
        ) : null}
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
