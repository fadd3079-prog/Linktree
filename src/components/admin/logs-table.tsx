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
import { Button } from "@/components/ui/button";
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
      <span className="text-[12px] whitespace-nowrap text-[var(--lt-text-secondary)] tabular-nums">
        {row.original.time_wib}
      </span>
    ),
  },
  {
    accessorKey: "title",
    header: "Link",
    cell: ({ row }) => (
      <span className="block max-w-52 truncate text-[13px] font-medium" title={row.original.title}>
        {row.original.title}
      </span>
    ),
  },
  { accessorKey: "device", header: "Device" },
  { accessorKey: "browser", header: "Browser" },
  { accessorKey: "os", header: "OS" },
  {
    accessorKey: "ip",
    header: "IP",
    cell: ({ row }) => (
      <span className="font-mono text-[12px] whitespace-nowrap text-[var(--lt-text-secondary)]">
        {row.original.ip}
      </span>
    ),
  },
  {
    accessorKey: "referer",
    header: "Referrer",
    cell: ({ row }) => (
      <span
        className="block max-w-44 truncate text-[12px] text-[var(--lt-text-secondary)]"
        title={row.original.referer || "-"}
      >
        {row.original.referer || "-"}
      </span>
    ),
  },
  {
    accessorKey: "is_bot",
    header: "Type",
    cell: ({ row }) => (
      <span
        className={cn(
          "inline-flex rounded-[6px] px-2 py-0.5 text-[11px] font-semibold",
          row.original.is_bot
            ? "bg-destructive/15 text-destructive"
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--lt-text-secondary)]"
            aria-hidden="true"
          />
          <Input
            value={globalFilter}
            onChange={(event) => setGlobalFilter(event.target.value)}
            placeholder="Search link, IP, browser, OS..."
            className="h-11 rounded-[8px] border-[var(--lt-card-border)] bg-[var(--lt-surface-elevated)] pl-9"
            aria-label="Search logs"
          />
        </div>

        <Select value={kind} onValueChange={(value) => setKind((value ?? "all") as typeof kind)}>
          <SelectTrigger
            className="h-11 w-32 rounded-[8px] border-[var(--lt-card-border)] bg-[var(--lt-surface-elevated)]"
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

        <Button
          type="button"
          variant="outline"
          className="h-11 rounded-[8px] border-[var(--lt-card-border)] bg-[var(--lt-surface-elevated)] px-4 text-[13px] font-medium hover:bg-[var(--lt-card-hover)]"
          disabled={filteredCount === 0}
          onClick={() => exportCsv(table.getFilteredRowModel().rows.map((row) => row.original))}
        >
          <Download className="size-4" aria-hidden="true" /> Export CSV
        </Button>

        <span className="ml-auto text-[12px] text-[var(--lt-text-secondary)] tabular-nums">
          {filteredCount} rows
        </span>
      </div>

      <div className="app-surface overflow-x-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="border-[var(--lt-card-border)] hover:bg-transparent">
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="text-[12px] font-medium text-[var(--lt-text-secondary)]"
                  >
                    <button
                      type="button"
                      className="flex min-h-[36px] items-center gap-1 whitespace-nowrap hover:text-[var(--lt-text-primary)]"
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
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className="border-[var(--lt-card-border)] hover:bg-[var(--lt-card-hover)]"
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="whitespace-nowrap">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {table.getRowModel().rows.length === 0 ? (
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

      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <span className="text-[var(--lt-text-secondary)] tabular-nums">
          Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-[8px] border-[var(--lt-card-border)] bg-[var(--lt-surface-elevated)] px-3.5 text-[13px]"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-[8px] border-[var(--lt-card-border)] bg-[var(--lt-surface-elevated)] px-3.5 text-[13px]"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
