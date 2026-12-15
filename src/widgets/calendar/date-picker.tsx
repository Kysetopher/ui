"use client";

import { addMonths, format, isAfter, isBefore, isSameDay, isSameMonth, isToday, startOfDay } from "date-fns";
import { useState } from "react";
import { cn } from "../../lib/cn";
import { Button } from "../../primitives/action/button";
import { buttonClass } from "../../primitives/action/button-class";
import { Icon } from "../../primitives/display/icon";
import { Popover, PopoverContent, PopoverTrigger } from "../../primitives/overlay/popover";
import type { WeekStartsOn } from "./types";
import { getMonthGridDays, getWeekdayLabels } from "./utils";

export type DateRange = { from: Date; to?: Date };

type CommonProps = {
  /** Month shown first (defaults to the selected date, else today). */
  defaultMonth?: Date;
  weekStartsOn?: WeekStartsOn;
  /** Days that cannot be picked. */
  disabled?: (date: Date) => boolean;
  min?: Date;
  max?: Date;
  className?: string;
};

export type CalendarProps =
  | (CommonProps & { mode?: "single"; value?: Date | null; onChange?: (value: Date) => void })
  | (CommonProps & { mode: "range"; value?: DateRange | null; onChange?: (value: DateRange) => void });

/** A compact month grid for picking one date or a range. Not the full event calendar: see `CalendarView`. */
export function Calendar(props: CalendarProps) {
  const { weekStartsOn = 0, disabled, min, max, className } = props;
  const range = props.mode === "range" ? props.value ?? null : null;
  const single = props.mode === "range" ? null : props.value ?? null;
  const [month, setMonth] = useState(() => props.defaultMonth ?? single ?? range?.from ?? new Date());
  const days = getMonthGridDays(month, weekStartsOn);

  const isDisabled = (d: Date) =>
    !!disabled?.(d) || (!!min && isBefore(d, startOfDay(min))) || (!!max && isAfter(d, max));

  const pick = (d: Date) => {
    if (props.mode === "range") {
      const cur = props.value;
      if (!cur || cur.to || isBefore(d, cur.from)) props.onChange?.({ from: d });
      else props.onChange?.({ from: cur.from, to: d });
    } else props.onChange?.(d);
  };

  const selected = (d: Date) => (single ? isSameDay(d, single) : !!range && (isSameDay(d, range.from) || (!!range.to && isSameDay(d, range.to))));
  const inRange = (d: Date) => !!range?.to && isAfter(d, range.from) && isBefore(d, range.to);

  return (
    <div className={cn("w-64 select-none", className)}>
      <div className="mb-2 flex items-center justify-between">
        <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}>
          <Icon name="chevron-left" />
        </Button>
        <span className="text-sm font-medium">{format(month, "MMMM yyyy")}</span>
        <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}>
          <Icon name="chevron-right" />
        </Button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-muted-foreground">
        {getWeekdayLabels(weekStartsOn, "EEEEE").map((l, i) => (
          <span key={i} className="py-1">{l}</span>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((d) => (
          <button
            key={d.toISOString()}
            type="button"
            disabled={isDisabled(d)}
            onClick={() => pick(d)}
            aria-pressed={selected(d)}
            className={cn(
              "h-8 pointer-coarse:h-10 text-sm outline-none hover:bg-accent disabled:pointer-events-none disabled:opacity-30 active:bg-pressed active:transition-none",
              !isSameMonth(d, month) && "text-muted-foreground/50",
              isToday(d) && "font-semibold underline underline-offset-4",
              inRange(d) && "bg-primary/10",
              selected(d) && "bg-primary text-primary-foreground hover:bg-primary active:opacity-80 active:transition-none",
            )}
          >
            {format(d, "d")}
          </button>
        ))}
      </div>
    </div>
  );
}

export type DatePickerProps = Omit<CommonProps, "className"> & {
  value?: Date | null;
  onChange?: (value: Date | null) => void;
  placeholder?: string;
  /** date-fns pattern for the trigger text. */
  displayFormat?: string;
  clearable?: boolean;
  disabledInput?: boolean;
  className?: string;
};

/** A button that opens a `Calendar` in a popover and shows the chosen date. */
export function DatePicker({ value, onChange, placeholder = "Pick a date", displayFormat = "PP", clearable, disabledInput, className, ...cal }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabledInput}
        className={cn(buttonClass(), "w-48 justify-between font-normal", !value && "text-muted-foreground", className)}
      >
        <span className="flex items-center gap-2">
          <Icon name="calendar" />
          {value ? format(value, displayFormat) : placeholder}
        </span>
        {clearable && value && (
          <span
            role="button"
            aria-label="Clear date"
            onClick={(e) => { e.stopPropagation(); onChange?.(null); }}
            className="text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none"
          >
            <Icon name="x" />
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent>
        <Calendar {...cal} value={value} onChange={(d) => { onChange?.(d); setOpen(false); }} />
      </PopoverContent>
    </Popover>
  );
}

export type DateRangePickerProps = Omit<DatePickerProps, "value" | "onChange" | "clearable"> & {
  value?: DateRange | null;
  onChange?: (value: DateRange | null) => void;
};

/** Like `DatePicker`, for a from–to range; closes once both ends are chosen. */
export function DateRangePicker({ value, onChange, placeholder = "Pick a range", displayFormat = "PP", disabledInput, className, ...cal }: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const text = value ? `${format(value.from, displayFormat)}${value.to ? ` – ${format(value.to, displayFormat)}` : " –"}` : placeholder;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger disabled={disabledInput} className={cn(buttonClass(), "w-64 justify-start font-normal", !value && "text-muted-foreground", className)}>
        <Icon name="calendar" />
        {text}
      </PopoverTrigger>
      <PopoverContent>
        <Calendar
          {...cal}
          mode="range"
          value={value}
          onChange={(r) => { onChange?.(r); if (r.to) setOpen(false); }}
        />
      </PopoverContent>
    </Popover>
  );
}
