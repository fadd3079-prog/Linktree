"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { zodResolver } from "@hookform/resolvers/zod";
import { GripVertical, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  createLink,
  deleteLink,
  reorderLinks,
  toggleLink,
  updateLink,
} from "@/features/links/actions";
import { linkSchema, type LinkInput } from "@/features/links/schema";
import { formatNumberId } from "@/lib/analytics/utils";
import { ICON_OPTIONS, type LinkRow } from "@/lib/types";
import { cn } from "@/lib/utils";

const EMPTY: LinkInput = {
  title: "",
  subtitle: "",
  badge: "",
  url: "",
  type: "Core Services & Portfolio",
  icon: "/web.svg",
  featured: false,
  on: true,
};

function LinkForm({
  initial,
  categories,
  onSave,
}: {
  initial: LinkInput;
  categories: string[];
  onSave: (values: LinkInput) => Promise<void>;
}) {
  const form = useForm<LinkInput>({
    resolver: zodResolver(linkSchema),
    defaultValues: initial,
  });
  const icon = useWatch({ control: form.control, name: "icon" });
  const isOn = useWatch({ control: form.control, name: "on" });
  const isFeatured = useWatch({ control: form.control, name: "featured" });

  async function onSubmit(values: LinkInput) {
    try {
      await onSave(values);
    } catch {
      toast.error("Tautan gagal disimpan.");
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="title">Judul</Label>
          <Input id="title" {...form.register("title")} />
          {form.formState.errors.title ? (
            <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
          ) : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="badge">Badge</Label>
          <Input id="badge" placeholder="Opsional, mis. v1.3.0" {...form.register("badge")} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="url">URL</Label>
        <Input id="url" placeholder="https://..." {...form.register("url")} />
        {form.formState.errors.url ? (
          <p className="text-xs text-destructive">{form.formState.errors.url.message}</p>
        ) : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="subtitle">Subjudul</Label>
        <Input id="subtitle" placeholder="Opsional" {...form.register("subtitle")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="type">Kategori</Label>
        <Input id="type" list="link-categories" {...form.register("type")} />
        <datalist id="link-categories">
          {categories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
        <p className="text-xs text-muted-foreground">
          Kategori &ldquo;social&rdquo; tampil sebagai ikon di bawah profil.
        </p>
      </div>
      <div className="space-y-2">
        <Label>Ikon (aset SVG di /public)</Label>
        <div className="flex flex-wrap gap-2">
          {ICON_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              title={option}
              aria-label={`Pilih ikon ${option}`}
              aria-pressed={icon === option}
              onClick={() => form.setValue("icon", option, { shouldDirty: true })}
              className={cn(
                "grid size-11 place-items-center rounded-xl border bg-card transition hover:bg-accent",
                icon === option && "border-primary ring-2 ring-primary/30",
              )}
            >
              <Image src={option} alt="" width={22} height={22} className="dark:invert" />
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-6 pt-1">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={isOn} onCheckedChange={(v) => form.setValue("on", v)} /> Aktif
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={isFeatured} onCheckedChange={(v) => form.setValue("featured", v)} /> Featured
        </label>
      </div>
      <DialogFooter>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Menyimpan..." : "Simpan"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function SortableRow({
  link,
  index,
  dragDisabled,
  onEdit,
  onDelete,
}: {
  link: LinkRow;
  index: number;
  dragDisabled: boolean;
  onEdit: (link: LinkRow) => void;
  onDelete: (link: LinkRow) => void;
}) {
  const router = useRouter();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: link._id,
    disabled: dragDisabled,
  });

  async function toggle(field: "on" | "featured", value: boolean) {
    try {
      await toggleLink(link._id, field, value);
      toast.success("Tautan diperbarui.");
      router.refresh();
    } catch {
      toast.error("Gagal memperbarui tautan.");
    }
  }

  return (
    <Card
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(isDragging && "z-10 opacity-85 shadow-lg")}
    >
      <CardContent className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            disabled={dragDisabled}
            aria-label={`Geser ${link.title}`}
            title={dragDisabled ? "Reset filter untuk mengubah urutan" : "Seret untuk mengubah urutan"}
            className={cn(
              "touch-none rounded p-1 text-muted-foreground",
              dragDisabled ? "opacity-30" : "cursor-grab hover:bg-muted",
            )}
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-5" aria-hidden="true" />
          </button>
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted">
            <Image src={link.icon || "/web.svg"} alt="" width={20} height={20} className="dark:invert" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-mono text-muted-foreground">#{index + 1}</span>
              <span className="truncate font-medium">{link.title}</span>
              {link.badge ? <Badge>{link.badge}</Badge> : null}
              {link.featured ? <Badge variant="secondary">Featured</Badge> : null}
              {!link.on ? <Badge variant="outline">Nonaktif</Badge> : null}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {link.type} · {link.url} · {formatNumberId(link.totalClicks)} klik
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t pt-2 sm:justify-end sm:border-t-0 sm:pt-0">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs">
              Aktif
              <Switch checked={link.on} onCheckedChange={(v) => void toggle("on", v)} />
            </label>
            <label className="flex items-center gap-2 text-xs">
              Featured
              <Switch checked={link.featured} onCheckedChange={(v) => void toggle("featured", v)} />
            </label>
          </div>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Edit ${link.title}`}
              onClick={() => onEdit(link)}
            >
              <Pencil className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Hapus ${link.title}`}
              onClick={() => onDelete(link)}
            >
              <Trash2 className="size-4 text-destructive" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function LinksManager({ initialLinks }: { initialLinks: LinkRow[] }) {
  const router = useRouter();
  const [links, setLinks] = useState(initialLinks);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editing, setEditing] = useState<LinkRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<LinkRow | null>(null);
  const [, startTransition] = useTransition();

  const categories = useMemo(
    () => [...new Set(links.map((link) => link.type))],
    [links],
  );

  const isFiltered = search.trim().length > 0 || categoryFilter !== "all";

  const visibleLinks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return links.filter((link) => {
      if (categoryFilter !== "all" && link.type !== categoryFilter) return false;
      if (!q) return true;
      return (
        link.title.toLowerCase().includes(q) ||
        link.url.toLowerCase().includes(q) ||
        link.type.toLowerCase().includes(q) ||
        link.badge.toLowerCase().includes(q)
      );
    });
  }, [links, search, categoryFilter]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const [lastInitial, setLastInitial] = useState(initialLinks);
  if (initialLinks !== lastInitial) {
    setLastInitial(initialLinks);
    setLinks(initialLinks);
  }

  async function onDragEnd(event: DragEndEvent) {
    if (isFiltered) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = links.findIndex((l) => l._id === active.id);
    const newIndex = links.findIndex((l) => l._id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const previous = links;
    const next = arrayMove(links, oldIndex, newIndex);
    setLinks(next);
    try {
      await reorderLinks(next.map((l) => l._id));
      toast.success("Urutan tautan tersimpan.");
      router.refresh();
    } catch {
      setLinks(previous);
      toast.error("Urutan gagal disimpan.");
    }
  }

  async function save(values: LinkInput, id?: string) {
    if (id) await updateLink(id, values);
    else await createLink(values);
    toast.success(id ? "Tautan diperbarui." : "Tautan ditambahkan.");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, URL, atau badge..."
              className="pl-9"
              aria-label="Cari tautan"
            />
          </div>
          <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v ?? "all")}>
            <SelectTrigger className="w-full sm:w-56" aria-label="Filter kategori">
              <SelectValue placeholder="Semua kategori" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua kategori</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button type="button" onClick={() => setCreating(true)}>
          <Plus className="size-4" aria-hidden="true" /> Tambah Tautan
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Menampilkan {visibleLinks.length} dari {links.length} tautan.{" "}
        {isFiltered
          ? "Kosongkan pencarian dan filter untuk menyeret urutan tautan."
          : "Seret ikon grip untuk mengubah urutan tampilan halaman publik."}
      </p>

      {visibleLinks.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {links.length === 0
              ? "Belum ada tautan di database."
              : "Tidak ada tautan yang cocok dengan filter."}
          </CardContent>
        </Card>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={(e) => void onDragEnd(e)}
        >
          <SortableContext
            items={visibleLinks.map((l) => l._id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2">
              {visibleLinks.map((link) => {
                const realIndex = links.findIndex((l) => l._id === link._id);
                return (
                  <SortableRow
                    key={link._id}
                    link={link}
                    index={realIndex}
                    dragDisabled={isFiltered}
                    onEdit={setEditing}
                    onDelete={setDeleting}
                  />
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <Dialog
        open={creating || editing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCreating(false);
            setEditing(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Tautan" : "Tambah Tautan"}</DialogTitle>
            <DialogDescription>
              Perubahan langsung tersimpan ke Supabase dan halaman publik diperbarui.
            </DialogDescription>
          </DialogHeader>
          {(creating || editing) && (
            <LinkForm
              key={editing?._id ?? "new"}
              initial={
                editing
                  ? {
                      title: editing.title,
                      subtitle: editing.subtitle,
                      badge: editing.badge,
                      url: editing.url,
                      type: editing.type,
                      icon: editing.icon,
                      featured: editing.featured,
                      on: editing.on,
                    }
                  : EMPTY
              }
              categories={categories}
              onSave={async (values) => {
                await save(values, editing?._id);
                setCreating(false);
                setEditing(null);
                router.refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus tautan ini?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.title}&rdquo; akan dihapus permanen dari database. Log klik lama tetap tersimpan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!deleting) return;
                const target = deleting;
                setDeleting(null);
                startTransition(async () => {
                  try {
                    await deleteLink(target._id);
                    toast.success("Tautan dihapus.");
                    router.refresh();
                  } catch {
                    toast.error("Tautan gagal dihapus.");
                  }
                });
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
