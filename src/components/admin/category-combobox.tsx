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

export function CategoryCombobox({ id, value, categories, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const query = value.trim().toLowerCase();

  const options = useMemo(() => {
    const unique = [...new Map(categories.map((c) => [c.toLowerCase(), c])).values()];
    return unique
      .filter((c) => !query || c.toLowerCase().includes(query))
      .sort((a, b) => a.localeCompare(b));
  }, [categories, query]);

  const exactMatch = categories.some((c) => c.toLowerCase() === query);
  const showCreate = query.length > 0 && !exactMatch;

  function select(category: string) {
    onChange(category);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="relative">
        <Input
          id={id}
          value={value}
          placeholder="Type or select a category"
          autoComplete="off"
          className="h-10 rounded-[8px] pr-10"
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
              className="absolute top-1/2 right-1 size-8 -translate-y-1/2"
            />
          }
        >
          <ChevronDown className="size-4 opacity-60" />
        </PopoverTrigger>
      </div>
      <PopoverContent
        align="start"
        className="w-[var(--anchor-width)] min-w-56 p-0"
        onOpenAutoFocus={(event) => event.preventDefault()}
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
                  />
                  {category}
                </CommandItem>
              ))}
              {showCreate ? (
                <CommandItem
                  value={`__create__${value.trim()}`}
                  onSelect={() => select(value.trim())}
                >
                  <Plus className="size-4" />
                  Create “{value.trim()}”
                </CommandItem>
              ) : null}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
