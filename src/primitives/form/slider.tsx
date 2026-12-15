"use client";

import * as RadixSlider from "@radix-ui/react-slider";
import { cn } from "../../lib/cn";

export type SliderProps = {
  value: number;
  /** Fires while dragging. */
  onChange?: (v: number) => void;
  /** Fires when the drag ends (or a key is pressed): apply the value here. */
  onCommit?: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible name. */
  label: string;
  disabled?: boolean;
  className?: string;
};

/** A horizontal slider (volume, scale ...). Flat track, square thumb. */
export function Slider({ value, onChange, onCommit, min = 0, max = 100, step = 1, label, disabled, className }: SliderProps) {
  return (
    <RadixSlider.Root
      value={[value]}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onValueChange={([v]) => onChange?.(v)}
      onValueCommit={([v]) => onCommit?.(v)}
      className={cn("relative flex h-5 pointer-coarse:h-8 w-full touch-none select-none items-center", disabled && "cursor-not-allowed opacity-30", className)}
    >
      <RadixSlider.Track className="relative h-1 grow bg-secondary">
        <RadixSlider.Range className="absolute h-full bg-primary" />
      </RadixSlider.Track>
      <RadixSlider.Thumb
        aria-label={label}
        className="block size-3 bg-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      />
    </RadixSlider.Root>
  );
}

export type RangeSliderProps = Omit<SliderProps, "value" | "onChange" | "onCommit" | "label"> & {
  value: [number, number];
  onChange?: (v: [number, number]) => void;
  onCommit?: (v: [number, number]) => void;
  /** Accessible names for the two thumbs. */
  labels?: [string, string];
};

/** Two thumbs on one track: a from-to range (price, size, year ...). */
export function RangeSlider({ value, onChange, onCommit, min = 0, max = 100, step = 1, labels = ["Minimum", "Maximum"], disabled, className }: RangeSliderProps) {
  return (
    <RadixSlider.Root
      value={value}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      minStepsBetweenThumbs={0}
      onValueChange={(v) => onChange?.([v[0], v[1]])}
      onValueCommit={(v) => onCommit?.([v[0], v[1]])}
      className={cn("relative flex h-5 pointer-coarse:h-8 w-full touch-none select-none items-center", disabled && "cursor-not-allowed opacity-30", className)}
    >
      <RadixSlider.Track className="relative h-1 grow bg-secondary">
        <RadixSlider.Range className="absolute h-full bg-primary" />
      </RadixSlider.Track>
      {labels.map((l) => (
        <RadixSlider.Thumb key={l} aria-label={l} className="block size-3 bg-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
      ))}
    </RadixSlider.Root>
  );
}
