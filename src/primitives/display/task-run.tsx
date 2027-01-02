"use client";

// A task while something works on it: who (the model and the account: TaskAgentChip) and what it is doing now, a
// build's steps and Nix's counts (TaskRunPanel). TaskItem shows the panel under a live task's title; the Gantt gives a
// live row a band under it and draws the same panel there, two lines high.

import { useEffect, useState, type KeyboardEvent, type MouseEvent } from "react";
import { cn } from "../../lib/cn";
import { AnimatedIcon, Icon } from "./icon";
import { isBuildActive, taskStatusLabel, type TaskStatus } from "./task-status";
import { BUILD_STEPS, TASK_RUN_BAND, buildFraction, buildStepOf, elapsedText, isRunLive, modelName, taskRunText, type TaskActivity, type TaskRun } from "./task-data";
import { dragRefProps } from "../../lib/drag-ref";
import { sessionFromRun, sessionRef } from "./session-data";
import { RefHover, useRefOpen } from "../../refs/ref-chip";

/** Seconds ticking while `on` (null when off): for elapsed times. */
function useNow(on: boolean): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return setNow(null);
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [on]);
  return now;
}

export type TaskAgentChipProps = {
  run: TaskRun;
  /** The task it is on: its session card is titled by it. */
  task?: { id: string; title?: string };
  /** The model only (the account in the tooltip): for a narrow row. */
  compact?: boolean;
  className?: string;
};

/** Who is on the task: a bot icon, the model ("Opus 5.5"), the account ("Main"). Monochrome, one line. With a session:
 *  its session card on hover (like a RefChip's), and with a RefProvider that opens refs, a click opens the session
 *  (attached while it runs), not the row it sits on. */
export function TaskAgentChip({ run, task, compact, className }: TaskAgentChipProps) {
  const model = modelName(run.model) || "Agent";
  const open = useRefOpen();
  const ref = run.session ? sessionRef(sessionFromRun(run, task)!) : null;
  const opens = !!(ref && open);
  const chip = (
    <span
      {...(ref ? dragRefProps(ref) : {})}
      {...(opens ? {
        role: "button",
        tabIndex: 0,
        onClick: (e: MouseEvent) => { e.stopPropagation(); open!(ref!); },
        onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); open!(ref!); } },
      } : {})}
      className={cn("flex min-w-0 items-center gap-1 text-xs text-muted-foreground", opens && "cursor-pointer rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring", className)}
      title={ref ? undefined : taskRunText(run)}>
      <Icon name="bot" size="sm" className="shrink-0" />
      <span className="truncate text-foreground/80">{model}</span>
      {!compact && run.account && (
        <>
          <span aria-hidden="true" className="opacity-50">·</span>
          <span className="truncate">{run.account}</span>
        </>
      )}
    </span>
  );
  return ref ? <RefHover value={ref}>{chip}</RefHover> : chip;
}

/** One step it took: a command in mono after a "$", what it said in plain text, a tool's line as given. */
function ActivityText({ a }: { a: TaskActivity }) {
  if (a.kind === "command")
    return (
      <span className="truncate font-mono text-[0.95em]" title={a.text}>
        <span className="text-muted-foreground">$ </span>
        {a.text}
      </span>
    );
  return <span className="truncate" title={a.text}>{a.text}</span>;
}

/** A build's steps in a row (done ones checked, the current one turning), as the build card draws them. */
export function TaskBuildSteps({ status, className }: { status: TaskStatus; className?: string }) {
  const at = buildStepOf(status);
  const failed = status === "build failed" || status === "rolled back";
  return (
    <ol className={cn("flex min-w-0 items-center gap-x-1 overflow-hidden whitespace-nowrap text-xs text-muted-foreground", className)} aria-label="Build steps">
      {BUILD_STEPS.map((s, i) => {
        const state = at < 0 ? (failed ? "pending" : "done") : i < at ? "done" : i === at ? "running" : "pending";
        return (
          <li key={s.id} className="flex shrink-0 items-center gap-1">
            {i > 0 && <Icon name="chevron-right" size="sm" className="opacity-40" />}
            {state === "running" ? (
              <AnimatedIcon name="svg-spinners:180-ring" size="sm" />
            ) : (
              <Icon name={state === "done" ? "check" : "circle"} size="sm" className={cn(state === "pending" && "opacity-40")} />
            )}
            <span className={cn(state === "running" && "text-foreground", state === "pending" && "opacity-60")}>{s.title}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** A build as one bar in five parts, one per step: done ones full, the current one filled by Nix's counts (or
 * pulsing while they aren't known), the rest empty. */
export function TaskBuildBar({ status, fraction, className }: { status: TaskStatus; fraction?: number | null; className?: string }) {
  const at = buildStepOf(status);
  const pct = Math.round((at + (fraction ?? 0)) / BUILD_STEPS.length * 100);
  return (
    <span role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={taskStatusLabel(status)} className={cn("flex h-1 w-full min-w-0 gap-0.5", className)}>
      {BUILD_STEPS.map((s, i) => (
        <span key={s.id} className="relative h-full flex-1 overflow-hidden bg-secondary" title={s.title}>
          {i < at && <span className="absolute inset-0 bg-primary" />}
          {i === at &&
            (fraction == null ? (
              <span className="absolute inset-0 animate-pulse bg-primary/60" />
            ) : (
              <span className="absolute inset-y-0 left-0 bg-primary transition-[width] duration-500" style={{ width: `${fraction * 100}%` }} />
            ))}
        </span>
      ))}
    </span>
  );
}

export type TaskRunPanelProps = {
  run?: TaskRun | null;
  /** The task's status: a build step shows the steps and Nix's counts. */
  status?: TaskStatus;
  /** The build's detail ("34/120 built"). */
  statusDetail?: string | null;
  /** The task it is on (its agent chip's session card is titled by it). */
  task?: { id: string; title?: string };
  /** "panel" (default): under the title, as many lines as it needs (agent, its last three steps, the build).
   * "band": exactly two lines (TASK_RUN_BAND px) for a fixed-row view: the agent and its latest step, or a build's
   * steps and bar. */
  variant?: "panel" | "band";
  className?: string;
};

/** What is happening on a task now: the agent on it (model · account · how long) and its latest steps, newest last
 * and brightest, each new one sliding in; or a build's steps with a bar of Nix's counts. Monochrome; a run waiting on
 * you says so in the warning tone. */
export function TaskRunPanel({ run, status, statusDetail, task, variant = "panel", className }: TaskRunPanelProps) {
  const building = isBuildActive(status);
  const live = isRunLive(run);
  const since = run?.since ? Date.parse(run.since) : NaN;
  const now = useNow((live || building) && !Number.isNaN(since));
  const fraction = building ? buildFraction(statusDetail) : null;
  const steps = (run?.activity ?? []).filter((a) => a.text?.trim());
  const band = variant === "band";

  const header = run && (
    <span className="flex min-w-0 items-center gap-2">
      <TaskAgentChip run={run} task={task} className="min-w-0 shrink" />
      {now !== null && <span className="shrink-0 tabular-nums">{elapsedText(now - since)}</span>}
      {run.state === "waiting" && (
        <span className="flex shrink-0 items-center gap-1 text-warn">
          <Icon name="message-square" size="sm" />
          {run.waitingFor === "approval" ? "waiting for your OK" : "waiting for you"}
        </span>
      )}
      {run.state === "idle" && <span className="shrink-0 opacity-60">idle</span>}
    </span>
  );

  const build = building && (
    <span className="flex min-w-0 items-center gap-2">
      <TaskBuildSteps status={status!} className="min-w-0 flex-1" />
      {statusDetail && <span className="shrink-0 truncate tabular-nums">{statusDetail}</span>}
    </span>
  );
  const bar = building && <TaskBuildBar status={status!} fraction={fraction} />;

  // a step's line: the newest bright with a spinner while it works, older ones fading
  const stepLine = (a: TaskActivity, i: number, of: number) => {
    const newest = i === of - 1;
    return (
      <span
        key={`${a.at ?? ""}|${a.text}`}
        className={cn(
          "flex h-5 min-w-0 items-center gap-1.5",
          newest ? "animate-[ui-slide-up_0.3s_ease-out] text-foreground" : of - i === 2 ? "opacity-70" : "opacity-45",
        )}
      >
        <span className="flex w-3.5 shrink-0 justify-center">
          {newest && run?.state === "working" ? <AnimatedIcon name="svg-spinners:180-ring" size="sm" className="text-muted-foreground" /> : <span className="h-1 w-1 rounded-full bg-current opacity-50" />}
        </span>
        <ActivityText a={a} />
      </span>
    );
  };

  if (band) {
    // two lines, always: the agent and its latest step, or the build's step and its bar (the agent then rides in
    // the row by the title). Narrow-proof: nothing in a row that can't be cut short.
    const last = steps.at(-1);
    const at = buildStepOf(status);
    return (
      <div className={cn("flex min-w-0 flex-col justify-center text-xs leading-5 text-muted-foreground", className)} style={{ height: TASK_RUN_BAND }} aria-live="polite">
        {building ? (
          <>
            <span className="flex h-5 min-w-0 items-center gap-1.5">
              <AnimatedIcon name="svg-spinners:180-ring" size="sm" className="shrink-0" />
              <span className="truncate text-foreground">{taskStatusLabel(status!)}</span>
              <span className="shrink-0 opacity-60">{at + 1}/{BUILD_STEPS.length}</span>
              {statusDetail && <span className="ml-auto shrink-0 truncate pl-2 tabular-nums">{statusDetail}</span>}
            </span>
            <span className="flex h-3 items-center">{bar}</span>
          </>
        ) : (
          <>
            <span className="flex h-5 min-w-0 items-center gap-2">
              {run && <TaskAgentChip run={run} task={task} className="min-w-0 shrink" />}
              {now !== null && <span className="ml-auto shrink-0 tabular-nums">{elapsedText(now - since)}</span>}
            </span>
            {run?.state === "waiting" ? (
              <span className="flex h-5 min-w-0 items-center gap-1.5" title={last?.text ?? "Its turn ended: it waits for your reply"}>
                <Icon name="message-square" size="sm" className="shrink-0 text-warn" />
                <span className="truncate">{last?.text ?? "Waiting for your reply"}</span>
              </span>
            ) : last ? (
              stepLine(last, 0, 1)
            ) : (
              <span className="h-5 opacity-60">Starting…</span>
            )}
          </>
        )}
      </div>
    );
  }

  const shown = steps.slice(-3);
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5 border-l border-border py-0.5 pl-2.5 text-xs leading-5 text-muted-foreground", className)} aria-live="polite">
      {header}
      {live && shown.length > 0 && <span className="flex min-w-0 flex-col">{shown.map((a, i) => stepLine(a, i, shown.length))}</span>}
      {live && shown.length === 0 && run?.state === "working" && <span className="opacity-60">Starting…</span>}
      {building && (
        <>
          {build}
          <span className="flex h-3 max-w-80 items-center">{bar}</span>
        </>
      )}
    </div>
  );
}
