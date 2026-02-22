"use client";

import { useState, useMemo } from "react";
import type { CategoryGroup } from "@/lib/categories";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Check, ChevronsUpDown } from "lucide-react";

interface Props {
  categories: CategoryGroup[];
  value: string;
  onChange: (value: string) => void;
}

export function CategorySelect({ categories, value, onChange }: Props) {
  const [open, setOpen] = useState(false);

  const selectedCategory = useMemo(() => {
    for (const group of categories) {
      const cat = group.categories.find((c) => c.id === value);
      if (cat) return cat;
    }
    return null;
  }, [categories, value]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          {selectedCategory
            ? `${selectedCategory.name} (${selectedCategory.groupName})`
            : "Select a category..."}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <CommandInput placeholder="Search categories..." />
          <CommandList>
            <CommandEmpty>No category found.</CommandEmpty>
            {categories.map((group) => (
              <CommandGroup key={group.name} heading={group.name}>
                {group.categories.map((cat) => (
                  <CommandItem
                    key={cat.id}
                    value={`${cat.name} ${group.name}`}
                    onSelect={() => {
                      onChange(cat.id);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === cat.id ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {cat.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
