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
import { Badge } from "@/components/ui/badge";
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

const columns: ColumnDef<ClickLog>[] = [
  {
    accessorKey: "timestamp",
    header: "Waktu (WIB)",
    cell: ({ row }) => <span className="text-xs whitespace-nowrap">{row.original.time_wib}</span>,
  },
  {
    accessorKey: "title",
    header: "Tautan",
    cell: ({ row }) => (
      <span className="block max-w-52 truncate font-medium" title={row.original.title}>
        {row.original.title}
      </span>
    ),
  },
  { accessorKey: "device", header: "Perangkat" },
  { accessorKey: "browser", header: "Browser" },
  { accessorKey: "os", header: "OS" },
  {
    accessorKey: "ip",
    header: "IP",
    cell: ({ row }) => <span className="font-mono text-xs whitespace-nowrap">{row.original.ip}</span>,
  },
  {
    accessorKey: "referer",
    header: "Referer",
    cell: ({ row }) => (
      <span
        className="block max-w-44 truncate text-xs text-muted-foreground"
        title={row.original.referer || "-"}
      >
        {row.original.referer || "-"}
      </span>
    ),
  },
  {
    accessorKey: "is_bot",
    header: "Jenis",
    cell: ({ row }) => (
      <Badge variant={row.original.is_bot ? "destructive" : "secondary"}>
        {row.original.is_bot ? "Bot" : "Manusia"}
      </Badge>
    ),
  },
];

function csvCell(value: unknown): string {
  const raw = String(value ?? "");
  // Netralkan formula injection saat dibuka di spreadsheet.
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
  const [kind, setKind] = useState<"all" | "human" | "bot">("all");
  const [sorting, setSorting] = useState<SortingState>([{ id: "timestamp", desc: true }]);

  const data = useMemo(
    () => logs.filter((log) => kind === "all" || (kind === "bot" ? log.is_bot : !log.is_bot)),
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
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={globalFilter}
            onChange={(event) => setGlobalFilter(event.target.value)}
            placeholder="Cari judul, IP, browser, OS, referer..."
            className="pl-9"
            aria-label="Cari log klik"
          />
        </div>
        <Select value={kind} onValueChange={(value) => setKind((value ?? "all") as typeof kind)}>
          <SelectTrigger className="w-36" aria-label="Filter jenis pengunjung">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua</SelectItem>
            <SelectItem value="human">Manusia</SelectItem>
            <SelectItem value="bot">Bot</SelectItem>
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          disabled={filteredCount === 0}
          onClick={() => exportCsv(table.getFilteredRowModel().rows.map((row) => row.original))}
        >
          <Download className="size-4" aria-hidden="true" /> Ekspor CSV
        </Button>
        <span className="text-sm text-muted-foreground tabular-nums">{filteredCount} baris</span>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableHead key={header.id}>
                    <button
                      type="button"
                      className="flex items-center gap-1 font-medium whitespace-nowrap"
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
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="whitespace-nowrap">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="py-10 text-center text-muted-foreground">
                  Tidak ada log klik yang cocok.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-muted-foreground tabular-nums">
          Halaman {table.getState().pagination.pageIndex + 1} dari {table.getPageCount() || 1}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            Sebelumnya
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            Berikutnya
          </Button>
        </div>
      </div>
    </div>
  );
}
