import { format } from "date-fns";
import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn";
import type { GanttScale } from "./time-scale";

export type GanttTimeHeaderProps = HTMLAttributes<HTMLDivElement> & {
  scale: GanttScale;
  isNonWorking: (d: Date) => boolean;
  /** Where day names stick when zoomed in to hours: the width of anything pinned over the left of the scroller
   * (the task list). */
  stickyLeft?: number;
};

const HOUR_STEPS = [1, 2, 3, 6, 12];

/** The dates above the timeline. Zoomed in to hours: the day, and hour ticks below; one cell per day when there's
 * room; zoomed out, months on top and Monday dates below. Spread `useGanttZoom().headerHandlers` on it to drag-zoom. */
export function GanttTimeHeader({ scale, isNonWorking, stickyLeft = 0, className, style, ...props }: GanttTimeHeaderProps) {
  const { days, dayWidth: w } = scale;
  const dayList = Array.from({ length: days }, (_, i) => scale.day(i));
  const monthStarts = dayList.flatMap((d, i) => (i === 0 || d.getDate() === 1 ? [i] : []));
  const label = "absolute text-[10px] leading-tight text-muted-foreground";

  return (
    <div
      className={cn("relative h-full shrink-0 cursor-ew-resize touch-none select-none overflow-clip", className)}
      style={{ width: scale.width, ...style }}
      title="Drag to zoom · double-click to fit"
      {...props}
    >
      {w >= 160 ? (
        // zoomed in to hours: the day on top, hour ticks below
        dayList.map((d, i) => {
          const step = HOUR_STEPS.find((h) => (h * w) / 24 >= 36) ?? 12;
          return (
            <div key={i} className={cn("absolute top-0 h-full border-l border-border", isNonWorking(d) && "bg-muted/40")} style={{ left: i * w, width: w }}>
              <div className={cn(label, "sticky top-0 w-max whitespace-nowrap pl-1 pt-0.5 font-medium")} style={{ left: stickyLeft }}>{format(d, "EEE d MMMM")}</div>
              {Array.from({ length: 24 / step }, (_, k) => k * step).map((h) => (
                <div key={h} className={cn(label, "bottom-0 h-1/2 border-l border-border/50 pl-0.5")} style={{ left: (h * w) / 24 }}>
                  {h === 0 ? "" : `${h}`.padStart(2, "0")}
                </div>
              ))}
            </div>
          );
        })
      ) : w >= 22 ? (
        dayList.map((d, i) => (
          <div key={i} className={cn(label, "top-0 h-full border-r border-border/50 pt-1 text-center", isNonWorking(d) && "bg-muted/40")} style={{ left: i * w, width: w }}>
            {d.getDate() === 1 || i === 0 ? format(d, w >= 60 ? "MMMM" : "MMM") : format(d, w >= 48 ? "EEE" : "EEEEE")}
            <br />
            {format(d, w >= 60 ? "EEE d" : "d")}
          </div>
        ))
      ) : (
        <>
          {w >= 6 && dayList.map((d, i) => (isNonWorking(d) ? <div key={`n${i}`} className="absolute top-0 h-full bg-muted/40" style={{ left: i * w, width: w }} /> : null))}
          {monthStarts.map((i, k) => {
            const room = ((monthStarts[k + 1] ?? days) - i) * w;
            return (
              <div key={`m${i}`} className={cn(label, "top-0 h-full border-l border-border pl-1 pt-0.5")} style={{ left: i * w }}>
                {room >= 28 ? format(dayList[i], room >= 60 ? "MMM yyyy" : "MMM") : ""}
              </div>
            );
          })}
          {w * 7 >= 18 &&
            dayList.map((d, i) => (d.getDay() === 1 ? (
              <div key={`d${i}`} className={cn(label, "bottom-0 h-1/2 border-l border-border/50 pl-0.5")} style={{ left: i * w }}>
                {format(d, "d")}
              </div>
            ) : null))}
        </>
      )}
    </div>
  );
}
