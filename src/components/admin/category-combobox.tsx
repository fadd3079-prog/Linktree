"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type Props = {
  id?: string;
  value: string;
  categories: string[];
  onChange: (value: string) => void;
};

function normalizeText(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function CategoryCombobox({ id, value, categories, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const cleaned = normalizeText(value);
  const query = cleaned.toLowerCase();

  const options = useMemo(() => {
    const unique = [
      ...new Map(
        categories
          .map((c) => normalizeText(c))
          .filter(Boolean)
          .map((c) => [c.toLowerCase(), c]),
      ).values(),
    ];
    return unique
      .filter((c) => !query || c.toLowerCase().includes(query))
      .sort((a, b) => a.localeCompare(b));
  }, [categories, query]);

  const exactMatch = categories.some(
    (c) => normalizeText(c).toLowerCase() === query,
  );
  const showCreate = query.length > 0 && !exactMatch;

  function select(category: string) {
    onChange(normalizeText(category));
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="relative">
        <Input
          id={id}
          value={value}
          placeholder="Select or type a category"
          autoComplete="off"
          aria-expanded={open}
          aria-autocomplete="list"
          className="h-11 pr-11"
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
        />
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Show categories"
              className="absolute top-1/2 right-1 size-9 -translate-y-1/2 rounded-[var(--lt-radius-control)]"
            />
          }
        >
          <ChevronDown className="size-4 opacity-60" aria-hidden="true" />
        </PopoverTrigger>
      </div>
      <PopoverContent
        align="start"
        className="w-[var(--anchor-width)] min-w-56 p-0"
      >
        <Command shouldFilter={false}>
          <CommandList>
            <CommandEmpty>No matching category.</CommandEmpty>
            <CommandGroup>
              {options.map((category) => (
                <CommandItem
                  key={category}
                  value={category}
                  onSelect={() => select(category)}
                >
                  <Check
                    className={cn(
                      "size-4",
                      category.toLowerCase() === query ? "opacity-100" : "opacity-0",
                    )}
                    aria-hidden="true"
                  />
                  {category}
                </CommandItem>
              ))}
              {showCreate ? (
                <CommandItem
                  value={`__create__${cleaned}`}
                  onSelect={() => select(cleaned)}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Create &ldquo;{cleaned}&rdquo;
                </CommandItem>
              ) : null}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
