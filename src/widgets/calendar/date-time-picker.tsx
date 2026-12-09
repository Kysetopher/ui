import { format, startOfToday } from "date-fns";
import { useState } from "react";
import { Button } from "../../primitives/action/button";
import { cn } from "../../lib/cn";
import { Icon } from "../../primitives/display/icon";
import { Popover, PopoverContent, PopoverTrigger } from "../../primitives/overlay/popover";
import { SlideSelector } from "../inputs/slide-selector";
import { Calendar } from "./date-picker";

export type DateTimePickerProps = {
  /** Controlled value; omit and use `defaultValue` for uncontrolled. */
  value?: Date;
  defaultValue?: Date;
  onChange?: (next: Date) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
};

const HOURS = [12, ...Array.from({ length: 11 }, (_, i) => i + 1)].map((h) => ({ value: String(h), label: String(h) }));
const MINUTES = Array.from({ length: 60 }, (_, m) => ({ value: String(m).padStart(2, "0"), label: String(m).padStart(2, "0") }));
const MERIDIEM = [{ value: "AM", label: "AM" }, { value: "PM", label: "PM" }];

/** Date and 12-hour time in one popover: the library Calendar beside hour / minute / AM-PM columns. Stays open while adjusting. */
export function DateTimePicker({ value, defaultValue, onChange, placeholder = "Pick a date and time", disabled, className, id }: DateTimePickerProps) {
  const [inner, setInner] = useState<Date | undefined>(defaultValue);
  const date = value ?? inner;
  const commit = (d: Date) => {
    setInner(d);
    onChange?.(d);
  };
  const pickDay = (d: Date) => {
    const next = new Date(d);
    if (date) next.setHours(date.getHours(), date.getMinutes(), 0, 0);
    commit(next);
  };
  const pickTime = (part: "hour" | "minute" | "meridiem", v: string) => {
    const next = new Date(date ?? startOfToday());
    const h = next.getHours();
    const pm = h >= 12;
    if (part === "hour") next.setHours((Number.parseInt(v, 10) % 12) + (pm ? 12 : 0));
    if (part === "minute") next.setMinutes(Number.parseInt(v, 10));
    if (part === "meridiem") {
      if (v === "PM" && !pm) next.setHours(h + 12);
      if (v === "AM" && pm) next.setHours(h - 12);
    }
    commit(next);
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button id={id} variant="default" disabled={disabled} className={cn("w-full justify-start font-normal", !date && "text-muted-foreground", className)}>
          <Icon name="calendar-clock" />
          {date ? format(date, "MMM d, yyyy  h:mm aa") : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <div className="flex">
          <div className="p-3">
            <Calendar value={date ?? null} onChange={pickDay} />
          </div>
          <div className="flex h-64 divide-x divide-border border-l border-border">
            <SlideSelector aria-label="Hour" items={HOURS} selectedValue={date ? String(date.getHours() % 12 || 12) : undefined} onSelect={(v) => pickTime("hour", v)} />
            <SlideSelector aria-label="Minute" items={MINUTES} selectedValue={date ? String(date.getMinutes()).padStart(2, "0") : undefined} onSelect={(v) => pickTime("minute", v)} />
            <SlideSelector aria-label="AM or PM" items={MERIDIEM} selectedValue={date ? (date.getHours() >= 12 ? "PM" : "AM") : undefined} onSelect={(v) => pickTime("meridiem", v)} />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
