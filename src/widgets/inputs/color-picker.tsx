import { useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../../primitives/display/icon";
import { Popover, PopoverContent, PopoverTrigger } from "../../primitives/overlay/popover";

export type ColorOption = {
  key: string;
  label: string;
  /** Any CSS colour. */
  color: string;
};

export type ColorPickerProps = {
  /** The choices, shown as a grid of swatches. */
  colors: readonly ColorOption[];
  /** The chosen option's key, or undefined for none. */
  value: string | undefined;
  onChange: (key: string | undefined) => void;
  /** Offer a "no colour" row. Default true. */
  allowNone?: boolean;
  noneLabel?: string;
  /** Swatches per row. Default 6. */
  columns?: number;
  /** Accessible name / tooltip of the trigger. */
  label?: string;
  /** Replaces the default trigger (a swatch dot, or a palette icon when none is chosen). */
  trigger?: ReactNode;
  /** Render the popover inside its parent (set inside a dialog). */
  portal?: boolean;
  className?: string;
};

/** A swatch for a colour: softened fill with a firmer ring, so it previews how the colour looks washed over a dark surface. */
export function swatchStyle(color: string): React.CSSProperties {
  return { backgroundColor: `color-mix(in srgb, ${color} 35%, transparent)`, ["--tw-ring-color" as string]: `color-mix(in srgb, ${color} 67%, transparent)` };
}

/** Pick one colour from a palette in a small popover. Used for tile backgrounds, tags, theme accents: the palette is yours. */
export function ColorPicker({ colors, value, onChange, allowNone = true, noneLabel = "No colour", columns = 6, label = "Colour", trigger, className }: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const current = colors.find((c) => c.key === value);
  const pick = (key: string | undefined) => {
    setOpen(false);
    onChange(key);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${current?.label ?? "none"}`}
          title={label}
          className={cn("inline-flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring active:bg-pressed active:transition-none", className)}
        >
          {trigger ?? (current ? <span className="size-4 rounded-full ring-1" style={swatchStyle(current.color)} /> : <Icon name="palette" />)}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-2">
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {colors.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => pick(c.key)}
              aria-label={c.label}
              title={c.label}
              style={swatchStyle(c.color)}
              className={cn("size-6 rounded-full ring-1 outline-none transition-transform hover:scale-110 focus-visible:scale-110 active:scale-95 active:transition-none", value === c.key && "outline-2 outline-offset-2 outline-foreground")}
            />
          ))}
        </div>
        {allowNone && (
          <button type="button" onClick={() => pick(undefined)} className="mt-2 w-full rounded-md px-2 py-1 text-left text-xs text-muted-foreground hover:bg-accent hover:text-foreground active:bg-pressed active:transition-none">
            {noneLabel}
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
