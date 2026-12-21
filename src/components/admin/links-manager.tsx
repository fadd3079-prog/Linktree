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
import { CategoryCombobox } from "@/components/admin/category-combobox";
import {
  Dialog,
  DialogContent,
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
import { formatNumber } from "@/lib/analytics/utils";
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
  const category = useWatch({ control: form.control, name: "type" });

  async function onSubmit(values: LinkInput) {
    try {
      await onSave(values);
    } catch {
      toast.error("Couldn't save link");
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="title" className="text-[13px] font-medium text-[var(--lt-text-secondary)]">Title</Label>
          <Input id="title" className="h-11" {...form.register("title")} />
          {form.formState.errors.title ? (
            <p className="text-[12px] text-destructive">{form.formState.errors.title.message}</p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="badge" className="text-[13px] font-medium text-[var(--lt-text-secondary)]">Badge</Label>
          <Input
            id="badge"
            placeholder="Optional"
            className="h-11"
            {...form.register("badge")}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="url" className="text-[13px] font-medium text-[var(--lt-text-secondary)]">URL</Label>
        <Input
          id="url"
          placeholder="https://..."
          className="h-11"
          {...form.register("url")}
        />
        {form.formState.errors.url ? (
          <p className="text-[12px] text-destructive">{form.formState.errors.url.message}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="subtitle" className="text-[13px] font-medium text-[var(--lt-text-secondary)]">Subtitle</Label>
          <Input
            id="subtitle"
            placeholder="Optional"
            className="h-11"
            {...form.register("subtitle")}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="type" className="text-[13px] font-medium text-[var(--lt-text-secondary)]">Category</Label>
          <CategoryCombobox
            id="type"
            value={category}
            categories={categories}
            onChange={(value) =>
              form.setValue("type", value, { shouldDirty: true, shouldValidate: true })
            }
          />
          {form.formState.errors.type ? (
            <p className="text-[12px] text-destructive">{form.formState.errors.type.message}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Icon</Label>
        <div className="flex flex-wrap gap-2">
          {ICON_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              title={option}
              aria-label={`Select icon ${option}`}
              aria-pressed={icon === option}
              onClick={() => form.setValue("icon", option, { shouldDirty: true })}
              className={cn(
                "app-control grid size-11 place-items-center",
                icon === option && "border-[var(--lt-focus)] ring-2 ring-[var(--lt-focus)]/30",
              )}
            >
              <Image src={option} alt="" width={20} height={20} className="linktree-icon-adapt" />
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-6 pt-2">
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-[13px] font-medium select-none">
          <span>Active</span>
          <Switch checked={isOn} onCheckedChange={(v) => form.setValue("on", v)} />
        </label>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-[13px] font-medium select-none">
          <span>Featured</span>
          <Switch checked={isFeatured} onCheckedChange={(v) => form.setValue("featured", v)} />
        </label>
      </div>

      <DialogFooter>
        <button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="app-btn-accent flex h-11 min-w-[104px] items-center justify-center px-5 text-[13.5px] font-semibold"
        >
          {form.formState.isSubmitting ? "Saving..." : "Save"}
        </button>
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
      if (field === "on") {
        toast.success(value ? "Link enabled" : "Link hidden");
      } else {
        toast.success(value ? "Marked as featured" : "Removed from featured");
      }
      router.refresh();
    } catch {
      toast.error("Couldn't update link");
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "app-surface-sm flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between",
        isDragging && "z-10 opacity-95 shadow-xl ring-2 ring-[var(--lt-focus)]/40",
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          disabled={dragDisabled}
          aria-label={`Reorder ${link.title}`}
          title={dragDisabled ? "Clear filters to reorder" : "Drag to reorder"}
          className={cn(
            "flex size-11 shrink-0 touch-none items-center justify-center rounded-[var(--lt-radius-control)] text-[var(--lt-text-secondary)]",
            dragDisabled ? "opacity-30" : "cursor-grab hover:bg-[var(--lt-surface-control-hover)]",
          )}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4.5" aria-hidden="true" />
        </button>

        <span className="grid size-11 shrink-0 place-items-center rounded-[var(--lt-radius-control)] border border-[var(--lt-border-subtle)] bg-[var(--lt-surface-control)]">
          <Image src={link.icon || "/web.svg"} alt="" width={18} height={18} className="linktree-icon-adapt" />
        </span>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] text-[var(--lt-text-secondary)] tabular-nums">
              #{index + 1}
            </span>
            <span className="truncate text-[14px] font-medium text-[var(--lt-text-primary)]">
              {link.title}
            </span>
            {link.badge ? (
              <span className="rounded-full bg-[var(--lt-featured-badge-bg)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--lt-featured-badge-text)]">
                {link.badge}
              </span>
            ) : null}
            {link.featured ? (
              <span className="rounded-full bg-[var(--lt-badge-bg)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--lt-text-primary)]">
                Featured
              </span>
            ) : null}
            {!link.on ? (
              <span className="rounded-full border border-[var(--lt-border-subtle)] px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--lt-text-secondary)]">
                Hidden
              </span>
            ) : null}
          </div>
          <p className="truncate text-[12px] text-[var(--lt-text-secondary)]">
            {link.type} · {link.url} · {formatNumber(link.totalClicks)} clicks
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-[var(--lt-border-subtle)] pt-3 sm:shrink-0 sm:justify-end sm:border-t-0 sm:pt-0">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-[12.5px] font-medium text-[var(--lt-text-secondary)] select-none">
            <span>Active</span>
            <Switch checked={link.on} onCheckedChange={(v) => void toggle("on", v)} />
          </label>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-[12.5px] font-medium text-[var(--lt-text-secondary)] select-none">
            <span>Featured</span>
            <Switch checked={link.featured} onCheckedChange={(v) => void toggle("featured", v)} />
          </label>
        </div>
        <div className="flex items-center gap-2 sm:border-l sm:border-[var(--lt-border-subtle)] sm:pl-6">
          <button
            type="button"
            className="app-control flex size-11 items-center justify-center text-[var(--lt-text-secondary)] hover:text-[var(--lt-text-primary)]"
            aria-label={`Edit ${link.title}`}
            onClick={() => onEdit(link)}
          >
            <Pencil className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="app-control flex size-11 items-center justify-center text-destructive hover:border-destructive/40 hover:text-destructive"
            aria-label={`Delete ${link.title}`}
            onClick={() => onDelete(link)}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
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
    () =>
      [
        ...new Map(
          links
            .map((link) => link.type.trim().replace(/\s+/g, " "))
            .filter(Boolean)
            .map((cat) => [cat.toLowerCase(), cat]),
        ).values(),
      ].sort((a, b) => a.localeCompare(b)),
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
      toast.success("Order updated");
      router.refresh();
    } catch {
      setLinks(previous);
      toast.error("Couldn't save order");
    }
  }

  async function save(values: LinkInput, id?: string) {
    if (id) await updateLink(id, values);
    else await createLink(values);
    toast.success(id ? "Changes saved" : "Link added");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3 sm:min-w-0 sm:flex-1 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:min-w-[200px] sm:max-w-xs sm:flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--lt-text-secondary)]"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search links..."
              className="pl-9"
              aria-label="Search links"
            />
          </div>
          <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v ?? "all")}>
            <SelectTrigger
              className="w-full sm:w-56"
              aria-label="Category filter"
            >
              <SelectValue>
                {categoryFilter === "all" ? "All categories" : categoryFilter}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <button
          type="button"
          onClick={() => setCreating(true)}
          className="app-btn-accent inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 px-4 text-[13.5px] font-semibold sm:w-auto"
        >
          <Plus className="size-4" aria-hidden="true" /> Add Link
        </button>
      </div>

      <div className="flex items-center justify-between text-[12px] text-[var(--lt-text-secondary)] tabular-nums">
        <span>
          {visibleLinks.length} of {links.length} links
        </span>
      </div>

      {visibleLinks.length === 0 ? (
        <div className="app-surface py-12 text-center text-[13px] text-[var(--lt-text-secondary)]">
          {links.length === 0 ? "No links yet." : "No matching links."}
        </div>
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
            <div className="space-y-3">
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
            <DialogTitle>{editing ? "Edit Link" : "Add Link"}</DialogTitle>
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
            <AlertDialogTitle>Delete link?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.title}&rdquo; will be removed permanently.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11 rounded-[var(--lt-radius-control)]">Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="h-11 rounded-[var(--lt-radius-control)]"
              onClick={() => {
                if (!deleting) return;
                const target = deleting;
                setDeleting(null);
                startTransition(async () => {
                  try {
                    await deleteLink(target._id);
                    toast.success("Link deleted");
                    router.refresh();
                  } catch {
                    toast.error("Couldn't delete link");
                  }
                });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
