"use client";

import { Badge } from "../../primitives/display/badge";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "../../primitives/overlay/command";
import { cn } from "../../lib/cn";
import { Icon } from "../../primitives/display/icon";
import type { IconName } from "../../lib/icons";

export type TagSelectOption = { value: string; label: string; icon?: IconName };

export type TagSelectProps = {
  options: TagSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  className?: string;
};

/**
 * A search box with the filtered list always visible under it (no popover to open first), for choosing
 * from a large fixed set. Chosen values show as removable badges below. `TagInput` is for typing new tags.
 */
export function TagSelect({ options, value, onChange, placeholder = "Search…", className }: TagSelectProps) {
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  const selected = options.filter((o) => value.includes(o.value));
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Command>
        <CommandInput placeholder={placeholder} />
        <CommandList>
          <CommandEmpty>No matches.</CommandEmpty>
          <CommandGroup>
            {options.map((o) => {
              const on = value.includes(o.value);
              return (
                <CommandItem key={o.value} value={o.label} onSelect={() => toggle(o.value)}>
                  <span className={cn("flex size-icon-sm shrink-0 items-center justify-center rounded-sm", on ? "bg-primary text-primary-foreground" : "bg-secondary")}>
                    {on && <Icon name="check" size="sm" />}
                  </span>
                  {o.icon && <Icon name={o.icon} className="text-muted-foreground" />}
                  {o.label}
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </Command>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((o) => (
            <Badge key={o.value} icon={o.icon} onRemove={() => toggle(o.value)} removeLabel={`Remove ${o.label}`}>
              {o.label}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
