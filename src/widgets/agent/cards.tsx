"use client";

// The agent cards: one component per kind (types.ts), and <AgentCards> to draw a reply's list. Most are lines of chat
// text (same size and line height as the reply, wrapping when long); only a table, chart or diff is a box. Built from
// the library's own parts (Button, StatusDot, Table, DiffView, ProgressBar, the charts), so they follow the theme.
// Nothing happens until the owner presses a button: every press goes to `onAction`, and an async `onAction` shows the
// button busy until it settles (and failed if it rejects).

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import type { IconName } from "../../lib/icons";
import { Button } from "../../primitives/action/button";
import { AnimatedIcon, Icon } from "../../primitives/display/icon";
import { ProgressBar } from "../../primitives/display/progress-bar";
import { StatusDot } from "../../primitives/display/status-dot";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../primitives/display/table";
import { AreaChart } from "../../charts/area-chart";
import { BarChart } from "../../charts/bar-chart";
import { DiffView } from "../chat/diff";
import { TaskItem, TaskStatusButton, TaskTree } from "../../primitives/display/task-item";
import { EventItem } from "../../primitives/display/event-item";
import { UsageRing } from "../../primitives/display/model-chip";
import { modelFromSurface, modelRef } from "../../primitives/display/model-data";
import { dragRefProps } from "../../lib/drag-ref";
import { RefChip } from "../../refs/ref-chip";
import { videoContents, videoRef, videoRenderText } from "../../primitives/display/video-data";
import { repoLastText, repoRef, repoStateText, repoTone } from "../../primitives/display/repo-data";
import { windowRef, type WindowData } from "../../primitives/display/window-data";
import { jobRef, jobStatusText, jobWaiting, jobWhenText } from "../../primitives/display/job-data";
import { eventDate, eventDayKey, eventDayText, eventWhen } from "../../primitives/display/event-data";
import { OutlineItem, OutlineList } from "../../primitives/display/outline";
import { taskRollup, type TaskItemData } from "../../primitives/display/task-data";
import { isLine } from "./lines";
import type {
  ActionCard, AgendaCard, AgentCard, AgentCardAction, AgentTier, ApprovalCard, BrowserCard, BuildCard, DrivesCard, EventCard, FileChip, FilesCard, GenerationsCard, HealthCheck, ServiceCard, ChecksCard, ThemeCard, ThemeSwatch, MediaCard, QuoteCard, UsageCard, HandoffCard, SessionsCard, MessagesCard, VideosCard, ReposCard, WindowsCard, JobsCard, HistoryCard, PartitionLayout, SourcesCard, UpdatesCard, ChartCard, DiffCard, DoneCard, ProgressCard, QuestionCard, ResultCard,
  ListCard, ListEntry, ShowMeCard, StatusCard, TableCard, TasksCard,
} from "./types";

export type OnAgentAction = (action: AgentCardAction) => void | Promise<void>;
type CardProps<C> = { card: C; onAction?: OnAgentAction; className?: string };

const FACT_TONE = { neutral: "", good: "text-good", warn: "text-warn", bad: "text-bad", info: "text-info" } as const;
const TIER_LABEL: Record<AgentTier, string> = { read: "read", show: "show", do: "change", apply: "needs your OK", pay: "costs money: needs your OK" };

/** The frame every card shares: icon, title, things on the right, then the body and a footer of buttons. */
function Frame({ icon, iconClass, title, aside, children, footer, className, muted }: {
  icon: IconName; iconClass?: string; title: ReactNode; aside?: ReactNode; children?: ReactNode; footer?: ReactNode; className?: string; muted?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 rounded-md border border-border bg-card p-3 text-sm", muted && "opacity-70", className)}>
      <div className="flex min-w-0 items-center gap-2">
        <Icon name={icon} size="sm" className={cn("shrink-0 text-muted-foreground", iconClass)} />
        <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
        {aside}
      </div>
      {children}
      {footer && <div className="flex flex-wrap items-center justify-end gap-2">{footer}</div>}
    </div>
  );
}

/** A line in the chat: same size and line height as the reply's text, no box. Icon, what it is, quiet facts on the right;
 *  `below` (unfolded output) sits indented under it. Most results are lines; only things that ask or need room are cards. */
function Line({ icon, iconClass, children, aside, below, onToggle, open, title, muted, wrap, className }: {
  icon: IconName; iconClass?: string; children: ReactNode; aside?: ReactNode; below?: ReactNode;
  onToggle?: () => void; open?: boolean; title?: string; muted?: boolean;
  /** Text runs on over as many lines as it needs (otherwise one line, cut with … and whole on hover). */
  wrap?: boolean; className?: string;
}) {
  const body = cn("min-w-0 flex-1 text-left", wrap ? "whitespace-pre-wrap [overflow-wrap:anywhere]" : "truncate");
  const oneLine = "flex h-[1.625em] shrink-0 items-center"; // icon and aside sit on the first line, however many follow
  return (
    <div className={cn("min-w-0 text-sm leading-relaxed", muted && "opacity-70", className)}>
      <div className="flex min-w-0 items-start gap-2">
        <span className={oneLine}><Icon name={icon} size="sm" className={cn("text-muted-foreground", iconClass)} /></span>
        {onToggle
          ? <button type="button" className={cn(body, "hover:text-foreground")} title={title} aria-expanded={open} onClick={onToggle}>{children}</button>
          : <span className={body} title={title}>{children}</span>}
        {aside && <span className={cn(oneLine, "gap-2 text-xs tabular-nums text-muted-foreground")}>{aside}</span>}
      </div>
      {below && <div className="py-1 pl-6">{below}</div>}
    </div>
  );
}

/** A small text button that fits in a line. */
function LineButton({ variant = "ghost", ...props }: { icon?: IconName; children: ReactNode; title?: string; variant?: "ghost" | "primary" | "danger"; onClick?: () => void | Promise<void> }) {
  return <Button variant={variant} className="h-[1.625em] gap-1 px-1.5 text-xs pointer-coarse:h-8" {...props} />;
}

const took = (ms?: number) => (ms === undefined ? null : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

/** Preformatted output, scrolling past a height, with a copy button. */
function Output({ text, tone, maxLines = 14 }: { text: string; tone?: "bad"; maxLines?: number }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1200);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <div className="group relative">
      <pre
        className={cn("overflow-auto rounded-sm bg-secondary px-2 py-1.5 font-mono text-xs leading-relaxed", tone === "bad" && "text-bad")}
        style={{ maxHeight: `${maxLines * 1.625}em` }}
      >
        {text || " "}
      </pre>
      <Button
        variant="ghost" size="icon" aria-label={copied ? "Copied" : "Copy"} icon={copied ? "check" : "copy"}
        className="absolute right-1 top-1 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}
      />
    </div>
  );
}

function useNow(active: boolean) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** An action waiting for the owner, as one line: the command, then time left, tier, Deny and Approve. The reason and
 *  the exact plan sit unfolded under it while it waits (click the line to fold); once answered it is one line saying how. */
export function ApprovalCardView({ card: c, onAction, className }: CardProps<ApprovalCard>) {
  const waiting = c.state === "waiting";
  const now = useNow(waiting && !!c.expiresAt);
  const left = c.expiresAt && now !== null ? Date.parse(c.expiresAt) - now : null;
  const [open, setOpen] = useState(waiting);
  useEffect(() => { if (!waiting) setOpen(false); }, [waiting]);
  const answer: Record<Exclude<ApprovalCard["state"], "waiting">, { icon: IconName; text: string; className: string }> = {
    approved: { icon: "circle-check", text: "Approved", className: "text-good" },
    denied: { icon: "x-circle", text: "Denied", className: "text-bad" },
    expired: { icon: "timer-off", text: "Not answered in time: denied", className: "" },
  };
  const done = c.state === "waiting" ? null : answer[c.state];
  const command = [c.tool, ...(c.args ?? []).map((a) => (/[\s"'\\$]/.test(a) || a === "" ? JSON.stringify(a) : a))].join(" ");
  const about = [c.touches?.length ? `touches: ${c.touches.join(", ")}` : "", c.by ? `asked by ${c.by}` : ""].filter(Boolean).join(" · ");
  return (
    <Line
      className={className}
      icon={waiting ? "shield-alert" : done!.icon}
      iconClass={waiting ? "text-foreground" : done!.className}
      onToggle={() => setOpen(!open)}
      open={open}
      title={[command, about].filter(Boolean).join("\n")}
      aside={waiting ? <>
        {left !== null && <span className={cn(left < 60_000 && "text-warn")} title="Denied when this runs out">{mmss(left)}</span>}
        <span className={cn(c.tier === "pay" ? "text-bad" : "text-warn")}>{TIER_LABEL[c.tier]}</span>
        <LineButton onClick={() => onAction?.({ type: "deny", id: c.id })}>Deny</LineButton>
        <LineButton variant={c.tier === "pay" ? "danger" : "primary"} icon="check" onClick={() => onAction?.({ type: "approve", id: c.id })}>Approve</LineButton>
      </> : (
        <span className={done!.className}>{done!.text}{c.answeredVia && c.state !== "expired" ? ` (${c.answeredVia})` : ""}</span>
      )}
      below={open ? (
        <div className="flex flex-col gap-1">
          {c.reason && <p className="text-muted-foreground">{c.reason}</p>}
          {c.layout && (
            <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span>now</span><PartitionBar layout={c.layout.before} />
              <span>after</span><PartitionBar layout={c.layout.after} />
              {c.layout.before.label && <span className="col-start-2">{c.layout.before.label}</span>}
            </div>
          )}
          {c.plan && <Output text={c.plan} maxLines={16} />}
          {about && <p className="text-xs text-muted-foreground">{about}</p>}
        </div>
      ) : undefined}
    >
      <span className="font-mono text-xs">{command}</span>
    </Line>
  );
}

/** What a tool returned, as one line: the command, then (quiet, on the right) line count, time and ok/failed. Click it to
 *  unfold the output under it; short output starts unfolded. */
export function ResultCardView({ card: c, className }: CardProps<ResultCard>) {
  const lines = c.output.trim() ? c.output.trimEnd().split("\n").length : 0;
  const [open, setOpen] = useState(lines > 0 && lines <= 14);
  const command = `${c.tool}${c.args?.length ? " " + c.args.join(" ") : ""}`;
  return (
    <Line
      className={className}
      icon={open ? "chevron-down" : "chevron-right"}
      onToggle={lines ? () => setOpen(!open) : undefined}
      open={open}
      title={command}
      aside={<>
        {c.localOnly && <span title="Stays on this machine: never sent to a cloud model"><Icon name="lock" size="sm" /></span>}
        {!open && lines > 0 && <span>{lines} {lines === 1 ? "line" : "lines"}</span>}
        {took(c.ms) && <span>{took(c.ms)}</span>}
        <span className={c.ok ? "text-good" : "text-bad"}>{c.ok ? "ok" : c.exit !== undefined ? `failed (${c.exit})` : "failed"}</span>
      </>}
      below={open ? <Output text={c.output} tone={c.ok ? undefined : "bad"} /> : undefined}
    >
      <span className="font-mono text-xs">{command}</span>
    </Line>
  );
}

/** A change that was made, as one line, with Undo when it can be undone. */
export function DoneCardView({ card: c, onAction, className }: CardProps<DoneCard>) {
  return (
    <Line
      className={className}
      muted={c.undone}
      icon={c.undone ? "rotate-ccw" : "circle-check"}
      iconClass={c.undone ? undefined : "text-good"}
      wrap
      aside={c.undone ? <span>undone</span>
        : c.undo && c.auditId ? <LineButton icon="rotate-ccw" title={`Runs: ${c.undo}`} onClick={() => onAction?.({ type: "undo", id: c.id, auditId: c.auditId! })}>Undo</LineButton>
        : c.undo === null ? <span>can't be undone</span> : null}
    >
      <span className={cn(c.undone && "line-through")}>{c.summary}</span>
    </Line>
  );
}

/** A common action shown as what it does. While it runs it looks like a command running (a spinner and the command in
 *  mono); when it's done the command folds away: the line says what was done ("Created a task") and what it made slides
 *  in under it (`card`, e.g. the new task, still checkable), with Undo. The command and its output are one click away
 *  ("command" on the right). Failed, the line says so and the output shows. The change animates only when the card was
 *  seen running; one loaded already done is drawn as it is. */
export function ActionCardView({ card: c, onAction, className }: CardProps<ActionCard>) {
  const command = `${c.tool}${c.args?.length ? " " + c.args.join(" ") : ""}`;
  const running = c.state === "running";
  const failed = c.state === "failed";
  const [since, setSince] = useState(() => Date.now());
  useEffect(() => void (running && setSince(Date.now())), [running]);
  const now = useNow(running);
  const [peek, setPeek] = useState(false);
  const output = c.output?.trim() ? c.output : "";
  const showOutput = failed || peek;
  const label = running ? c.label : failed ? c.failedLabel ?? `${c.label}: failed` : c.doneLabel ?? c.label;
  const fade = "col-start-1 row-start-1 transition-[opacity,transform] duration-300 ease-out";
  const shown = (on: boolean) => (on ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0");
  const oneLine = "flex h-[1.625em] shrink-0 items-center";
  return (
    <div className={cn("min-w-0 text-sm leading-relaxed", c.undone && "opacity-70", className)} aria-busy={running} aria-live="polite">
      <div className="flex min-w-0 items-start gap-2">
        <span className={cn(oneLine, "grid")}>
          <span className={cn(fade, "flex", shown(running), !running && "scale-50")}>
            <AnimatedIcon name="svg-spinners:180-ring" size="sm" className="text-muted-foreground" />
          </span>
          <span className={cn(fade, "flex", shown(!running), running && "scale-50")}>
            <Icon
              name={failed ? "circle-x" : c.undone ? "rotate-ccw" : "circle-check"}
              size="sm"
              className={failed ? "text-bad" : c.undone ? "text-muted-foreground" : "text-good"}
            />
          </span>
        </span>
        <span className="grid min-w-0 flex-1">
          <span className={cn(fade, "truncate", shown(running), !running && "-translate-y-1")} title={command} aria-hidden={!running}>
            <span className="font-mono text-xs">{command}</span>
          </span>
          <span className={cn(fade, "truncate", shown(!running), running && "translate-y-1", c.undone && "line-through")} aria-hidden={running}>
            {running ? c.doneLabel ?? c.label : label}
          </span>
        </span>
        <span className={cn(oneLine, "gap-2 text-xs tabular-nums text-muted-foreground")}>
          {running && now !== null && <span>{mmss(now - since)}</span>}
          {failed && took(c.ms) && <span>{took(c.ms)}</span>}
          {c.state === "done" && (
            <button
              type="button"
              className={cn("flex h-[1.625em] items-center hover:text-foreground", peek && "text-foreground")}
              aria-expanded={peek}
              aria-label={peek ? "Hide the command" : "Show the command"}
              title={`${peek ? "Hide" : "Show"} the command: ${command}${took(c.ms) ? ` (${took(c.ms)})` : ""}`}
              onClick={() => setPeek(!peek)}
            >
              <Icon name="terminal" size="sm" />
            </button>
          )}
          {failed && <span className="text-bad">{c.exit !== undefined ? `failed (${c.exit})` : "failed"}</span>}
          {c.state === "done" && (c.undone ? <span>undone</span>
            : c.undo && c.auditId ? <LineButton icon="rotate-ccw" title={`Runs: ${c.undo}`} onClick={() => onAction?.({ type: "undo", id: c.id, auditId: c.auditId! })}>Undo</LineButton>
            : null)}
        </span>
      </div>
      {running && c.progress !== undefined && (
        <div className="flex min-w-0 items-center gap-2 pl-6 text-xs tabular-nums text-muted-foreground">
          <ProgressBar thin className="min-w-16 max-w-40 flex-1" value={c.progress} max={1} />
          <span className="min-w-0 truncate">{c.detail ?? `${Math.round(c.progress * 100)}%`}</span>
        </div>
      )}
      {showOutput && (
        <div className="flex flex-col gap-1 py-1 pl-6">
          {!failed && <span className="block"><CommandLine command={command} /></span>}
          {failed && <span className="block truncate font-mono text-xs text-muted-foreground" title={command}>{command}</span>}
          {output && <Output text={output} tone={failed ? "bad" : undefined} />}
        </div>
      )}
      {c.card && (
        <div className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-out", c.state === "done" && !c.undone ? "grid-rows-[1fr] opacity-100" : c.state === "done" ? "grid-rows-[1fr] opacity-70" : "grid-rows-[0fr] opacity-0")}>
          <div className="min-h-0 overflow-hidden pl-6">
            {c.state === "done" && <AgentCardView card={c.card} onAction={onAction} className={!isLine(c.card) ? "my-1" : undefined} />}
          </div>
        </div>
      )}
    </div>
  );
}

/** A system build, live. Queued: its place in the line. Running: a spinner and what it does, the steps in a row under
 *  it (done ones checked, the current one turning) and a bar with Nix's counts while it builds. Finished: the steps fold
 *  away and the line says what came of it ("Switched to generation 391"); under it what was restarted, apps that still
 *  run old code (Restart apps), a log out it needs, and the tasks it was for. Roll back goes back to the generation
 *  before. Failed: what went wrong and whether it rolled back. The buttons are answers (`restart-apps`, `rollback`). */
export function BuildCardView({ card: c, onAction, className }: CardProps<BuildCard>) {
  const live = c.state === "queued" || c.state === "running";
  const failed = c.state === "failed";
  const started = c.startedAt ? Date.parse(c.startedAt) : null;
  const now = useNow(live && started !== null);
  const [peek, setPeek] = useState(false);
  const ms = started !== null ? (c.finishedAt ? Date.parse(c.finishedAt) : now ?? started) - started : null;
  const label = live ? c.label : c.doneLabel ?? c.label;
  const step = c.steps.find((t) => t.status === "running");
  const fade = "col-start-1 row-start-1 transition-[opacity,transform] duration-300 ease-out";
  const shown = (on: boolean) => (on ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0");
  const oneLine = "flex h-[1.625em] shrink-0 items-center";
  const answer = (value: string) => onAction?.({ type: "answer", id: c.id, value });
  const fold = (open: boolean) => cn("grid transition-[grid-template-rows,opacity] duration-300 ease-out", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0");
  return (
    <div {...dragRefProps({ kind: "build", id: c.job, title: label, data: { job: c.job, label: c.label, state: c.state, detail: c.detail, progress: c.progress, doneLabel: c.doneLabel, generation: c.generation, startedAt: c.startedAt, finishedAt: c.finishedAt } })} className={cn("min-w-0 text-sm leading-relaxed", className)} aria-busy={live} aria-live="polite">
      <div className="flex min-w-0 items-start gap-2">
        <span className={cn(oneLine, "grid")}>
          <span className={cn(fade, "flex", shown(live), !live && "scale-50")}>
            <AnimatedIcon name="svg-spinners:180-ring" size="sm" className="text-muted-foreground" />
          </span>
          <span className={cn(fade, "flex", shown(!live), live && "scale-50")}>
            <Icon name={failed ? "circle-x" : "circle-check"} size="sm" className={failed ? "text-bad" : "text-good"} />
          </span>
        </span>
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <span className={cn(failed && "text-bad")}>{label}</span>
          {c.state === "queued" && <span className="ml-2 text-xs text-muted-foreground">{c.position && c.position > 1 ? `queued, ${c.position - 1} ahead` : "queued"}</span>}
          {c.state === "running" && step && <span className="ml-2 text-xs text-muted-foreground">{step.title.toLowerCase()}{c.detail ? `: ${c.detail}` : ""}</span>}
        </span>
        <span className={cn(oneLine, "gap-2 text-xs tabular-nums text-muted-foreground")}>
          {ms !== null && ms >= 0 && <span>{live ? mmss(ms) : took(ms)}</span>}
          {!live && (
            <button
              type="button"
              className={cn("flex h-[1.625em] items-center hover:text-foreground", peek && "text-foreground")}
              aria-expanded={peek}
              aria-label={peek ? "Hide the steps" : "Show the steps"}
              title={`${peek ? "Hide" : "Show"} the steps and the build service's result (job ${c.job})`}
              onClick={() => setPeek(!peek)}
            >
              <Icon name="terminal" size="sm" />
            </button>
          )}
          {c.state === "done" && c.canRollBack && c.before !== undefined && (
            <LineButton icon="rotate-ccw" title={`Switch back to generation ${c.before} (asks for your OK)`} onClick={() => answer("rollback")}>Roll back</LineButton>
          )}
        </span>
      </div>
      <div className={fold(live || peek)}>
        <div className="min-h-0 overflow-hidden pl-6">
          <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5 py-0.5 text-xs text-muted-foreground" aria-label="Steps">
            {c.steps.map((t, i) => (
              <li key={t.id} className="flex items-center gap-1">
                {i > 0 && <Icon name="chevron-right" size="sm" className="opacity-50" />}
                {t.status === "running" && live ? <AnimatedIcon name="svg-spinners:180-ring" size="sm" />
                  : <Icon name={t.status === "done" ? "check" : t.status === "failed" ? "x" : "circle"} size="sm" className={cn(t.status === "failed" && "text-bad", t.status === "pending" && "opacity-40")} />}
                <span className={cn(t.status === "running" && "text-foreground", t.status === "pending" && "opacity-60", t.status === "failed" && "text-bad")}>{t.title}</span>
              </li>
            ))}
          </ol>
          {c.state === "running" && typeof c.progress === "number" && (
            <ProgressBar thin className="my-1 max-w-80" value={c.progress} max={1} />
          )}
          {peek && c.result && <Output text={c.result} tone={failed ? "bad" : undefined} maxLines={10} />}
        </div>
      </div>
      {!live && (
        <div className="flex flex-col pl-6 text-xs leading-relaxed text-muted-foreground">
          {failed && c.result && !peek && <span className="text-bad [overflow-wrap:anywhere]">{c.result.length > 400 ? c.result.slice(0, 400) + "…" : c.result}</span>}
          {!!c.restarted?.length && <span>Restarted {c.restarted.join(", ")}</span>}
          {!!c.apps?.length && (
            <span className="flex flex-wrap items-center gap-x-2">
              {c.appsRestarted ? `Restarted ${c.apps.join(", ")}` : `${c.apps.join(", ")} ${c.apps.length === 1 ? "runs" : "run"} the old version until restarted`}
              {!c.appsRestarted && <LineButton icon="refresh-cw" onClick={() => answer("restart-apps")}>Restart {c.apps.length === 1 ? c.apps[0] : "apps"}</LineButton>}
            </span>
          )}
          {c.needs && (
            <span className="text-warn">{c.needs === "log out" ? "Log out to finish: Hyprland or a plugin changed" : "Restart the computer to finish: the kernel or a driver changed"}</span>
          )}
        </div>
      )}
      {!!c.tasks?.length && (
        <div className="pl-6">
          <TaskTree tasks={c.tasks} onOpen={onAction ? (t) => onAction({ type: "open", id: c.id, app: "planner", target: t.id }) : undefined} />
        </div>
      )}
    </div>
  );
}

/** Calendar events in the reply (what was added or changed): each with its date tile, time, place, repeat and
 *  reminder; the title opens it in the calendar. */
export function EventCardView({ card: c, onAction, className }: CardProps<EventCard>) {
  const onOpen = onAction ? (e: { id: string }) => onAction({ type: "open", id: c.id, app: c.app ?? "planner", target: e.id }) : undefined;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      {c.title && <Line icon="calendar-days"><span className="font-medium">{c.title}</span></Line>}
      {c.events.map((e) => <EventItem key={e.id} event={e} onOpen={onOpen} className={cn(c.title && "pl-6")} />)}
    </div>
  );
}

/** What's on: each day that has something, under its name (Today, Tomorrow, Mon Dec 21), its events by time with
 *  the place, and task deadlines among them, checkable like anywhere else. Nothing on: says so. */
export function AgendaCardView({ card: c, onAction, className }: CardProps<AgendaCard>) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const app = c.app ?? "planner";
  const open = (id: string) => onAction?.({ type: "open", id: c.id, app, target: id });
  const byDay = new Map<string, AgendaCard["entries"]>();
  for (const e of [...c.entries].sort((a, b) => Number(!(a.allDay ?? false)) - Number(!(b.allDay ?? false)) || eventDate(a.start).getTime() - eventDate(b.start).getTime())) {
    const k = eventDayKey(eventDate(e.start));
    byDay.set(k, [...(byDay.get(k) ?? []), e]);
  }
  const days = [...byDay.keys()].sort();
  const first = eventDate(c.from);
  const last = new Date(first.getFullYear(), first.getMonth(), first.getDate() + c.days - 1);
  const span = c.days === 1 ? eventDayText(first) : `${eventDayText(first)} – ${eventDayText(last)}`;
  const check = async (id: string, done: boolean) => {
    if (!onAction) return;
    setChecked((m) => ({ ...m, [id]: done }));
    setBusy(id);
    try {
      await onAction({ type: "check", id: c.id, taskId: id, done });
    } catch {
      setChecked(({ [id]: _gone, ...m }) => m);
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className={cn("min-w-0", className)}>
      <Line icon="calendar-days" aside={<span>{c.entries.length ? `${c.entries.length} ${c.entries.length === 1 ? "thing" : "things"}` : null}</span>}>
        <span className="font-medium">{c.title ?? span}</span>
        {c.title && <span className="ml-2 text-xs text-muted-foreground">{span}</span>}
      </Line>
      {!days.length && <p className="pl-6 text-sm text-muted-foreground">Nothing on.</p>}
      <div className="flex flex-col gap-1.5 pl-6">
        {days.map((k) => (
          <section key={k} className="min-w-0">
            {(c.days > 1 || days.length > 1) && <h4 className="text-xs font-medium text-muted-foreground">{eventDayText(eventDate(k))}</h4>}
            <ul className="flex flex-col">
              {byDay.get(k)!.map((e) => {
                const task = e.kind === "due" || e.kind === "task";
                const done = checked[e.id] ?? !!e.done;
                const w = eventWhen(e);
                return (
                  <li key={`${e.id}-${e.start}`} className="flex min-w-0 items-start gap-2 text-sm leading-relaxed">
                    <span className={cn("flex h-[1.625em] w-[5.5rem] shrink-0 items-center text-xs tabular-nums text-muted-foreground", w.over && !task && "opacity-60")}>
                      {e.kind === "due" ? "due" + (e.allDay || /^\d{4}-\d{2}-\d{2}$/.test(e.start) ? "" : " " + w.range.replace("due ", "")) : w.range}
                    </span>
                    <span className="flex h-[1.625em] w-4 shrink-0 items-center">
                      {task && <TaskStatusButton status={done ? "done" : "not started"} done={done} name={e.title} busy={busy === e.id} onClick={onAction ? () => void check(e.id, !done) : undefined} />}
                    </span>
                    <span className={cn("min-w-0 flex-1 [overflow-wrap:anywhere]", (done || e.removed) && "text-muted-foreground line-through", w.over && !task && "text-muted-foreground")}>
                      {onAction ? <button type="button" className="text-left hover:underline" title="Open in the planner" onClick={() => open(e.id)}>{e.title}</button> : e.title}
                      {e.location && <span className="ml-2 inline-flex items-center gap-1 text-xs text-muted-foreground"><Icon name="map-pin" size="sm" />{e.location}</span>}
                      {e.repeat && <span className="ml-2 inline-flex items-center text-muted-foreground" title={e.repeat}><Icon name="repeat" size="sm" /></span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** A size in bytes as a short number with its unit, as disk tools print it (1.4T, 500M, 12K). */
const sizeText = (n: number) => {
  const u = ["B", "K", "M", "G", "T", "P"];
  let i = 0;
  let v = n;
  while (v >= 1000 && i < u.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)}${u[i]}`;
};

/** A disk's partitions as one bar: each its share of the disk, with its name and filesystem when there's room
 *  (all of it on hover); free space is the bar's background. Erased parts are struck, new ones stand out. */
function PartitionBar({ layout: l, focus }: { layout: PartitionLayout; focus?: (i: number) => boolean }) {
  const total = Math.max(l.size, l.parts.reduce((a, p) => a + p.size, 0), 1);
  return (
    <div className="flex h-6 w-full min-w-0 overflow-hidden rounded-sm border border-border bg-secondary/40" role="img"
      aria-label={`${l.label ?? "Disk"}: ${l.parts.map((p) => `${p.name ?? "partition"} ${sizeText(p.size)}${p.fs ? ` ${p.fs}` : ""}`).join(", ") || "no partitions"}`}>
      {l.parts.map((p, i) => (
        <div
          key={i}
          title={`${p.name ?? "partition"} · ${sizeText(p.size)}${p.fs ? ` · ${p.fs}` : ""}${p.erased ? " · erased" : ""}`}
          style={{ flexBasis: `${(p.size / total) * 100}%` }}
          className={cn(
            "flex min-w-[3px] shrink-0 items-center gap-1 overflow-hidden whitespace-nowrap border-r border-border px-1 text-[0.6875rem] leading-none last:border-r-0",
            p.isNew ? "bg-accent text-foreground" : "bg-card text-muted-foreground",
            p.erased && "line-through opacity-60",
            focus?.(i) && "bg-accent text-foreground",
          )}
        >
          <span className="truncate">{p.name}</span>
          {p.fs && <span className="truncate opacity-70">{p.fs}</span>}
        </div>
      ))}
    </div>
  );
}

/** The drives. Each: its model, size and how it's attached; health (when known); the system disk marked off limits.
 *  A partition bar, then a line per partition: label (or name), filesystem, size, how full, and where it's mounted,
 *  which opens in Files. */
export function DrivesCardView({ card: c, onAction, className }: CardProps<DrivesCard>) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 text-sm leading-relaxed", className)}>
      {c.drives.map((d) => (
        <div key={d.path} className="min-w-0">
          <Line
            icon={d.tran === "usb" || d.removable ? "usb" : "hard-drive"}
            iconClass={d.health === "bad" ? "text-bad" : d.health === "warn" ? "text-warn" : undefined}
            aside={<span className="tabular-nums">{sizeText(d.size)}</span>}
            title={`${d.path}${d.model ? ` · ${d.model}` : ""}`}
          >
            <span className="font-medium">{d.model ?? d.name}</span>
          </Line>
          <div className="flex min-w-0 flex-col gap-1 pl-6">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
              <span className="font-mono">{d.path}</span>
              {d.system && <span className="flex items-center gap-0.5" title="The disk the system runs from: never partitioned or formatted"><Icon name="lock" size="sm" />system disk</span>}
              {d.health && (
                <span className={cn(d.health === "bad" ? "text-bad" : d.health === "warn" ? "text-warn" : undefined)}>
                  {d.health === "good" ? "Healthy" : d.health === "warn" ? "Needs a look" : "Failing"}{d.healthNote && ` · ${d.healthNote}`}
                </span>
              )}
            </div>
            {d.parts.length > 0 && (
              <PartitionBar
                layout={{ size: d.size, parts: d.parts.map((p) => ({ name: p.label ?? p.name, size: p.size, fs: p.fstype })) }}
                focus={(i) => d.parts[i].path === c.focus}
              />
            )}
            {d.parts.map((p) => {
              const mount = p.mounts.find((m) => m !== "/nix/store") ?? p.mounts[0];
              const full = p.used !== undefined && p.size ? p.used / p.size : null;
              return (
                <div key={p.path} className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2", p.path === c.focus && "font-medium")}>
                  <span className="min-w-0 truncate" title={p.path}>
                    {p.label ?? p.name}
                    <span className="ml-2 text-xs text-muted-foreground">{p.fstype ?? "no filesystem"}</span>
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {p.used !== undefined ? `${sizeText(p.used)} of ` : ""}{sizeText(p.size)}
                  </span>
                  <span className="col-span-2 flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                    {full !== null && <ProgressBar thin className="w-20 shrink-0" value={full} max={1} />}
                    {mount ? (
                      <button
                        type="button"
                        className="min-w-0 truncate text-left font-mono hover:text-foreground hover:underline"
                        title={`Open ${mount} in Files${p.mounts.length > 1 ? ` (also at ${p.mounts.filter((m) => m !== mount).join(", ")})` : ""}`}
                        disabled={!onAction}
                        onClick={() => void onAction?.({ type: "open", id: c.id, app: "browse", target: mount })}
                      >
                        {mount}
                      </button>
                    ) : <span>not mounted</span>}
                  </span>
                </div>
              );
            })}
            {!d.parts.length && <div className="text-xs text-muted-foreground">No partitions</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

const EXT_ICON: [RegExp, IconName][] = [
  [/\.(png|jpe?g|gif|webp|svg|avif|heic|bmp)$/i, "image"],
  [/\.(mp3|flac|ogg|wav|m4a|opus)$/i, "music"],
  [/\.(mp4|mov|mkv|webm|avi|m4v)$/i, "film"],
  [/\.(zip|tar|gz|tgz|xz|zst|7z|rar|iso)$/i, "archive"],
  [/\.(ts|tsx|js|py|rs|nix|sh|c|cpp|go|java|lua|json|toml|ya?ml)$/i, "file-code"],
  [/\.(txt|md|pdf|docx?|odt|rtf|csv)$/i, "file-text"],
];
const fileIcon = (f: FileChip): IconName => (f.kind === "folder" ? "folder" : EXT_ICON.find(([re]) => re.test(f.path))?.[1] ?? "file");
const baseName = (p: string) => p.replace(/\/+$/, "").split("/").pop() || p;
const folderOf = (p: string) => p.replace(/\/+$/, "").split("/").slice(0, -1).join("/") || "/";
/** A path as people read it: the home folder as ~. */
const tilde = (p: string) => p.replace(/^\/home\/[^/]+(?=\/|$)/, "~");

/** Files an action touched, as chips: its icon, name and size, the folder it's in (and where it came from, for a
 *  rename or move), Open and Show in folder. A trashed one is struck through, with no buttons (Undo brings it back).
 *  Six show; the rest one click away. */
export function FilesCardView({ card: c, onAction, className }: CardProps<FilesCard>) {
  const [all, setAll] = useState(false);
  const shown = all ? c.files : c.files.slice(0, 6);
  const open = (app: string, target: string) => void onAction?.({ type: "open", id: c.id, app, target });
  const search = c.query !== undefined || c.searched !== undefined;
  const total = c.total ?? c.files.length;
  const what = [c.query ? `“${c.query}”` : null, c.searched ? (c.searched === "folder" ? "folders" : `${c.searched}s`) : null].filter(Boolean).join(", ");
  if (search && !c.files.length) return <Line icon="search" muted className={className}>Nothing found{what ? ` for ${what}` : ""}.</Line>;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1 text-sm leading-relaxed", className)}>
      {search && (
        <Line icon="search" aside={<span>{total > c.files.length ? `newest ${c.files.length} of ${total}` : total}</span>}>
          <span className="font-medium">Found{what ? ` for ${what}` : ""}</span>
        </Line>
      )}
      {shown.map((f) => {
        const name = baseName(f.path);
        const was = f.from && baseName(f.from) !== name ? baseName(f.from) : null;
        const moved = f.from && folderOf(f.from) !== folderOf(f.path) ? tilde(folderOf(f.from)) : null;
        return (
          <div key={f.path} {...dragRefProps({ kind: "file", id: f.path, title: name, data: f })} className="group flex min-w-0 items-center gap-2 rounded-sm border border-border bg-card px-2 py-1">
            <Icon name={fileIcon(f)} size="sm" className="shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1">
              <span className={cn("block truncate", f.trashed && "text-muted-foreground line-through")} title={f.path}>{name}</span>
              <span className="block truncate text-xs text-muted-foreground" title={f.from ? `from ${f.from}` : folderOf(f.path)}>
                {f.trashed ? `was in ${tilde(folderOf(f.path))} · in the trash` : tilde(folderOf(f.path))}
                {was && ` · was ${was}`}
                {moved && !f.trashed && ` · from ${moved}`}
              </span>
            </span>
            {f.size !== undefined && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{sizeText(f.size)}</span>}
            {f.mtime && <span className="shrink-0 text-xs tabular-nums text-muted-foreground" title={new Date(f.mtime).toLocaleString()}>{ago(f.mtime) === "just now" ? "just now" : `${ago(f.mtime)} ago`}</span>}
            {!f.trashed && onAction && (
              <span className="flex shrink-0 items-center gap-0.5">
                {f.kind !== "folder" && <LineButton icon="external-link" title={`Open ${name}`} onClick={() => open("file", f.path)}><span className="sr-only">Open</span></LineButton>}
                <LineButton icon="folder-open" title={f.kind === "folder" ? `Open ${name} in Files` : `Show it in Files (${tilde(folderOf(f.path))})`} onClick={() => open("browse", f.kind === "folder" ? f.path : folderOf(f.path))}>
                  <span className="sr-only">{f.kind === "folder" ? "Open in Files" : "Show in Files"}</span>
                </LineButton>
              </span>
            )}
          </div>
        );
      })}
      {c.files.length > 6 && (
        <button type="button" className="self-start text-xs text-muted-foreground hover:text-foreground" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `${c.files.length - 6} more`}
        </button>
      )}
    </div>
  );
}

/** How long ago, in a few words ("5 min", "3 h", "2 days"). */
const ago = (iso: string, now = Date.now()) => {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  return s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)} min` : s < 86400 ? `${Math.floor(s / 3600)} h` : `${Math.floor(s / 86400)} day${s < 172800 ? "" : "s"}`;
};

const SERVICE_STATE: Record<ServiceCard["state"], { tone: "good" | "bad" | "neutral" | "info" | "warn"; text: string }> = {
  running: { tone: "good", text: "running" },
  failed: { tone: "bad", text: "failed" },
  stopped: { tone: "neutral", text: "stopped" },
  starting: { tone: "info", text: "starting" },
  stopping: { tone: "warn", text: "stopping" },
};

/** A background service: its name and state, since when, what it is, its last log lines (errors marked), and Restart
 *  (Start when it isn't running), which the agent runs through agentd. */
export function ServiceCardView({ card: c, onAction, className }: CardProps<ServiceCard>) {
  const [busy, answer] = useAnswer(c.id, onAction);
  const st = SERVICE_STATE[c.state];
  const verb = c.state === "running" || c.state === "starting" ? "restart" : "start";
  const facts = [
    c.since && `since ${timeOf(new Date(c.since))} (${ago(c.since)})`,
    c.memory !== undefined && sizeText(c.memory),
    c.scope && (c.scope === "user" ? "your service" : "system service"),
  ].filter(Boolean).join(" · ");
  const logs = c.logs?.slice(-8) ?? [];
  return (
    <div {...dragRefProps({ kind: "service", id: c.name, title: c.name, data: { name: c.name, scope: c.scope, description: c.description, state: c.state, since: c.since, pid: c.pid, memory: c.memory } })} className={cn("min-w-0 text-sm leading-relaxed", className)}>
      <Line
        icon="server"
        iconClass={c.state === "failed" ? "text-bad" : undefined}
        title={[c.name, c.description, st.text].filter(Boolean).join(" · ")}
        aside={
          <>
            <span className="flex items-center gap-1.5 text-foreground"><StatusDot tone={st.tone} label={st.text} pulse={c.state === "starting" || c.state === "stopping"} />{st.text}</span>
            {c.pressed ? <span>{c.pressed === "restart" ? "restarting" : "starting"}</span> : c.canRestart && (
              <LineButton icon={busy ? undefined : verb === "restart" ? "rotate-cw" : "play"} title={`${verb === "restart" ? "Restart" : "Start"} ${c.name}`} onClick={answer && (() => answer(verb))}>
                {busy && <AnimatedIcon name="svg-spinners:180-ring" size="sm" />}{verb === "restart" ? "Restart" : "Start"}
              </LineButton>
            )}
          </>
        }
      >
        <span className="font-medium">{c.name}</span>
      </Line>
      {(facts || c.description || logs.length > 0) && (
        <div className="flex min-w-0 flex-col gap-1 pl-6">
          {(c.description || facts) && (
            <span className="text-xs tabular-nums text-muted-foreground">
              {c.description && <span className="text-foreground/80">{c.description}</span>}
              {c.description && facts && " · "}{facts}
            </span>
          )}
          {logs.length > 0 && (
            <pre className="overflow-x-auto rounded-sm bg-secondary px-2 py-1.5 font-mono text-xs leading-relaxed">
              {logs.map((l, i) => (
                <div key={i} className={cn("whitespace-pre-wrap [overflow-wrap:anywhere]", l.level === "error" ? "text-bad" : l.level === "warn" ? "text-warn" : undefined)}>
                  {l.at && <span className="text-muted-foreground">{new Date(l.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })} </span>}
                  {l.text}
                </div>
              ))}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

const CHECK_ICON: Record<HealthCheck["state"], { name: IconName; className: string; label: string }> = {
  pass: { name: "check", className: "text-good", label: "passed" },
  warn: { name: "triangle-alert", className: "text-warn", label: "needs a look" },
  fail: { name: "x", className: "text-bad", label: "failed" },
};

function CheckLine({ check: k, unfold }: { check: HealthCheck; unfold?: boolean }) {
  const [open, setOpen] = useState(!!unfold);
  const i = CHECK_ICON[k.state];
  return (
    <Line
      icon={i.name}
      iconClass={i.className}
      wrap
      title={`${k.label}: ${i.label}`}
      onToggle={k.hint ? () => setOpen(!open) : undefined}
      open={open}
      below={open && k.hint ? <span className="font-mono text-xs text-muted-foreground">→ {k.hint}</span> : undefined}
    >
      {k.label}
      {k.detail && <span className="ml-2 text-muted-foreground">{k.detail}</span>}
    </Line>
  );
}

/** Health checks: a line saying how it went, the problems (each with what to do, unfolded), then the passes, folded
 *  under their count when there are problems, grouped under their headings. */
export function ChecksCardView({ card: c, className }: CardProps<ChecksCard>) {
  const fails = c.checks.filter((k) => k.state === "fail");
  const warns = c.checks.filter((k) => k.state === "warn");
  const passes = c.checks.filter((k) => k.state === "pass");
  const [open, setOpen] = useState(false);
  const groups = [...new Set(passes.map((k) => k.group ?? ""))];
  const sum = [fails.length && `${fails.length} failed`, warns.length && `${warns.length} to look at`, `${passes.length} passed`].filter(Boolean).join(" · ");
  const head = fails.length ? CHECK_ICON.fail : warns.length ? CHECK_ICON.warn : { name: "circle-check" as IconName, className: "text-good" };
  return (
    <div className={cn("min-w-0 text-sm leading-relaxed", className)}>
      <Line icon={head.name} iconClass={head.className} aside={c.checkedAt && <span>{timeOf(new Date(c.checkedAt))}</span>}>
        <span className="font-medium">{c.title ?? "Health check"}</span>
        <span className="ml-2 text-muted-foreground">{fails.length + warns.length ? sum : `all ${passes.length} passed`}</span>
      </Line>
      <div className="pl-6">
        {[...fails, ...warns].map((k, i) => <CheckLine key={`p${i}`} check={k} unfold />)}
        {passes.length > 0 && (
          <button type="button" className="text-xs text-muted-foreground hover:text-foreground" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Hide the passes" : fails.length + warns.length ? `Show the ${passes.length} that passed` : `Show all ${passes.length}`}
          </button>
        )}
        {open && groups.map((g) => (
          <div key={g}>
            {g && <div className="text-xs text-muted-foreground">{g}</div>}
            {passes.filter((k) => (k.group ?? "") === g).map((k, i) => <CheckLine key={i} check={k} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A theme in its own colours: its background, a surface strip, "Aa" in its text colour, its accent, its status dots. */
function Swatch({ theme: t, className }: { theme: ThemeSwatch; className?: string }) {
  const [bg, surface = bg, text = "currentColor", accent = text, ...status] = t.colors;
  return (
    <span className={cn("inline-flex h-9 w-16 shrink-0 flex-col overflow-hidden rounded-sm border border-border", className)} style={{ background: bg }} aria-hidden>
      <span className="flex flex-1 items-center gap-1 px-1.5" style={{ color: text }}>
        <span className="text-xs font-medium leading-none">Aa</span>
        <span className="h-1.5 w-3 rounded-full" style={{ background: accent }} />
      </span>
      <span className="flex h-2.5 items-center gap-0.5 px-1.5" style={{ background: surface }}>
        {status.slice(0, 4).map((c, i) => <span key={i} className="size-1 rounded-full" style={{ background: c }} />)}
      </span>
    </span>
  );
}

/** Themes: a change as old → new swatches, or every theme as a swatch to pick (the current one marked). */
export function ThemeCardView({ card: c, onAction, className }: CardProps<ThemeCard>) {
  const [busy, answer] = useAnswer(c.id, onAction);
  const by = (n?: string) => c.themes.find((t) => t.name === n);
  const before = by(c.before);
  const now = by(c.current);
  if (before || (now && c.themes.length <= 2 && !c.canPick)) {
    return (
      <div className={cn("flex min-w-0 flex-wrap items-center gap-2 text-sm leading-relaxed", className)}>
        {before && <span className="flex items-center gap-2 text-muted-foreground"><Swatch theme={before} className="opacity-70" />{before.name}</span>}
        {before && now && <Icon name="arrow-right" size="sm" className="text-muted-foreground" />}
        {now && <span className="flex items-center gap-2 font-medium"><Swatch theme={now} />{now.name}</span>}
      </div>
    );
  }
  const pickable = !!c.canPick && !!answer && !c.picking;
  return (
    <div className={cn("flex min-w-0 flex-wrap gap-1 text-sm", className)}>
      {c.themes.map((t) => {
        const current = t.name === c.current;
        const going = c.picking === t.name || busy === `theme:${t.name}`;
        return (
          <button
            key={t.name}
            type="button"
            disabled={!pickable || current}
            aria-pressed={current}
            title={current ? `${t.name} (the theme now)` : `Switch to ${t.name}`}
            className={cn("flex w-[4.75rem] min-w-0 flex-col items-start gap-1 rounded-sm p-1 text-left", pickable && !current && "hover:bg-secondary",
              current && "ring-1 ring-foreground")}
            onClick={() => answer && void answer(`theme:${t.name}`)}
          >
            <Swatch theme={t} className="w-full" />
            <span className="flex w-full min-w-0 items-center gap-1 text-xs">
              <span className={cn("truncate", !current && "text-muted-foreground")}>{t.name}</span>
              {going && <AnimatedIcon name="svg-spinners:180-ring" size="sm" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** A screenshot or recording: its thumbnail, what it is, Copy / Open / Show in folder. While recording, a timer and Stop. */
export function MediaCardView({ card: c, onAction, className }: CardProps<MediaCard>) {
  const [busy, answer] = useAnswer(c.id, onAction);
  const recording = c.state === "recording";
  const now = useNow(recording && !!c.startedAt);
  const open = (app: string, target: string) => void onAction?.({ type: "open", id: c.id, app, target });
  if (recording) {
    const ms = c.startedAt && now !== null ? now - Date.parse(c.startedAt) : null;
    return (
      <Line
        className={className}
        icon="video"
        aside={
          <>
            {ms !== null && <span className="tabular-nums text-foreground">{mmss(ms)}</span>}
            {c.stopping ? <span>stopping</span> : c.canStop && (
              <LineButton icon={busy ? undefined : "square"} title="Stop recording and keep the video" onClick={answer && (() => answer("stop"))}>
                {busy && <AnimatedIcon name="svg-spinners:180-ring" size="sm" />}Stop
              </LineButton>
            )}
          </>
        }
      >
        <span className="inline-flex items-center gap-2"><StatusDot tone="bad" pulse label="recording" />Recording{c.of && <span className="text-muted-foreground">{c.of}</span>}</span>
      </Line>
    );
  }
  const name = c.path ? baseName(c.path) : c.media === "image" ? "Screenshot" : "Recording";
  const facts = [
    c.width && c.height ? `${c.width}×${c.height}` : null,
    c.seconds !== undefined ? mmss(c.seconds * 1000) : null,
    c.size !== undefined ? sizeText(c.size) : null,
    c.of ?? null,
  ].filter(Boolean).join(" · ");
  return (
    <div {...(c.path ? dragRefProps({ kind: "media", id: c.path, title: name, data: { path: c.path, media: c.media, thumb: c.thumb, width: c.width, height: c.height, size: c.size, seconds: c.seconds, of: c.of } }) : {})} className={cn("flex min-w-0 max-w-sm flex-col gap-2 rounded-sm border border-border bg-card p-2 text-sm", className)}>
      {c.thumb && (
        <button type="button" className="relative self-start" title={`Open ${name}`} disabled={!c.path || !onAction} onClick={() => c.path && open("file", c.path)}>
          <img src={c.thumb} alt={name} className="max-h-40 max-w-full rounded-sm border border-border object-contain" />
          {c.media === "video" && <Icon name="play" size="sm" className="absolute inset-0 m-auto text-foreground drop-shadow" />}
        </button>
      )}
      <div className="flex min-w-0 items-center gap-2">
      <Icon name={c.media === "video" ? "film" : "image"} size="sm" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1">
        <span className="block truncate" title={c.path}>{name}</span>
        {facts && <span className="block truncate text-xs tabular-nums text-muted-foreground">{facts}</span>}
        {c.path && <span className="block truncate text-xs text-muted-foreground">{tilde(folderOf(c.path))}</span>}
      </span>
      {c.path && onAction && (
        <span className="flex shrink-0 items-center gap-0.5">
          {c.media === "image" && <LineButton icon="copy" title="Copy the picture" onClick={() => onAction({ type: "open", id: c.id, app: "copy", target: c.path! })}><span className="sr-only">Copy</span></LineButton>}
          <LineButton icon="external-link" title={`Open ${name}`} onClick={() => open("file", c.path!)}><span className="sr-only">Open</span></LineButton>
          <LineButton icon="folder-open" title={`Show it in Files (${tilde(folderOf(c.path))})`} onClick={() => open("browse", folderOf(c.path!))}><span className="sr-only">Show in Files</span></LineButton>
        </span>
      )}
      </div>
    </div>
  );
}

const QUOTE_FROM: Record<NonNullable<QuoteCard["source"]>, { icon: IconName; text: string }> = {
  screen: { icon: "scan-text", text: "Read off the screen" },
  window: { icon: "scan-text", text: "Read off the focused window" },
  region: { icon: "scan-text", text: "Read off a part of the screen" },
  image: { icon: "scan-text", text: "Read from a picture" },
  mic: { icon: "mic", text: "Heard" },
};

/** Text read off the screen or heard: quoted as it came, with Copy. */
export function QuoteCardView({ card: c, className }: CardProps<QuoteCard>) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1200);
    return () => clearTimeout(t);
  }, [copied]);
  const from = QUOTE_FROM[c.source ?? "screen"];
  return (
    <div className={cn("min-w-0 text-sm leading-relaxed", className)}>
      <Line
        icon={from.icon}
        title={c.from}
        aside={<LineButton icon={copied ? "check" : "copy"} title="Copy the text" onClick={() => navigator.clipboard.writeText(c.text).then(() => setCopied(true))}>{copied ? "Copied" : "Copy"}</LineButton>}
      >
        <span className="text-muted-foreground">{from.text}{c.from && <span className="ml-1 font-mono text-xs">{tilde(c.from)}</span>}</span>
      </Line>
      <blockquote className="ml-6 max-h-[13em] overflow-auto whitespace-pre-wrap border-l-2 border-border pl-3 [overflow-wrap:anywhere]">
        {c.text.trim() || <span className="text-muted-foreground">(nothing)</span>}
      </blockquote>
    </div>
  );
}

const USAGE_KIND_ORDER = ["claude", "free cloud", "local"];
const surfaceName = (u: { surface: string; kind?: string; account?: string | null }) => {
  const [, a, b] = u.surface.split(":");
  if (u.surface.startsWith("claude:")) return `Claude ${b ?? ""}`.trim() + (a ? ` · ${a === "cli" ? "CLI" : a}` : "");
  if (u.surface === "local") return "Local model";
  return u.surface.split(":").slice(1).join(":").replace(/^[^/]+\//, "") || u.surface;
};

/** What every model and account has left: a line each with a ring per window (or what's been used, when the limit isn't
 *  known), grouped by kind. With a pick: which one the task goes to, and why not the others (folded). */
export function UsageCardView({ card: c, className }: CardProps<UsageCard>) {
  const [why, setWhy] = useState(false);
  const kinds = [...new Set(c.surfaces.map((u) => u.kind))].sort((a, b) => (USAGE_KIND_ORDER.indexOf(a) + 1 || 9) - (USAGE_KIND_ORDER.indexOf(b) + 1 || 9));
  const picked = c.pick?.surface ?? null;
  const others = c.pick?.considered?.filter((k) => k.surface !== picked) ?? [];
  return (
    <div className={cn("min-w-0 text-sm leading-relaxed", className)}>
      {c.pick && (
        <Line icon={picked ? "arrow-right" : "clock"} wrap aside={c.pick.tokens ? <span>≈{Math.round(c.pick.tokens / 1000)}k tokens</span> : undefined}>
          {picked ? <><span className="font-medium">{surfaceName({ surface: picked })}</span><span className="ml-2 text-muted-foreground">{c.pick.why}</span></>
            : <span>None has room: <span className="text-muted-foreground">{c.pick.why}</span></span>}
          {c.task?.title && <span className="block text-xs text-muted-foreground">for {c.task.title}</span>}
        </Line>
      )}
      {kinds.map((k) => (
        <div key={k} className="mt-1">
          <div className="pl-6 text-xs text-muted-foreground">{k === "claude" ? "Claude accounts" : k === "free cloud" ? "Free cloud models" : k === "local" ? "On this machine" : k}</div>
          {c.surfaces.filter((u) => u.kind === k).map((u) => {
            const rings = u.windows.filter((w) => typeof w.pct === "number");
            const counts = u.windows.filter((w) => typeof w.pct !== "number" && w.used !== undefined);
            return (
              <div key={u.surface} {...dragRefProps(modelRef(modelFromSurface(u)))} className={cn("flex min-w-0 items-center gap-2 pl-6", (u.stale || !u.available) && "text-muted-foreground", u.surface === picked && "font-medium")} title={[u.surface, u.note].filter(Boolean).join(" · ")}>
                <span className="min-w-0 flex-1 truncate">{surfaceName(u)}</span>
                {!u.available && <span className="shrink-0 text-xs text-warn">{u.until ? `free at ${timeOf(new Date(u.until))}` : "no room"}</span>}
                {counts.map((w) => <span key={w.window} className="shrink-0 text-xs tabular-nums text-muted-foreground">{w.used} {w.unit ?? ""} {w.window === "day" ? "today" : `this ${w.window}`}</span>)}
                {rings.length > 0 && <span className="flex shrink-0 items-end gap-1.5">{rings.map((w) => <UsageRing key={w.window} w={w} />)}</span>}
                {!rings.length && !counts.length && u.available && <span className="shrink-0 text-xs text-muted-foreground">always there</span>}
              </div>
            );
          })}
        </div>
      ))}
      {others.length > 0 && (
        <>
          <button type="button" className="pl-6 text-xs text-muted-foreground hover:text-foreground" aria-expanded={why} onClick={() => setWhy(!why)}>
            {why ? "Hide why not the others" : `Why not the other ${others.length}`}
          </button>
          {why && others.map((k) => (
            <div key={k.surface} className="flex min-w-0 gap-2 pl-6 text-xs text-muted-foreground">
              <span className="shrink-0">{surfaceName({ surface: k.surface })}</span><span className="min-w-0 truncate">{k.why}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

const HOW: Record<string, string> = {
  thread: "typed into its Claude thread",
  desktop: "marked for that desktop app, with a notification",
  agent: "a conversation here",
  job: "a coding job here",
  none: "not delivered",
};

/** The conversations going on now: a session chip a row (state, title, model; hover: latest steps; click: open), the
 *  account and how long ago, and the task it is on as a chip. */
export function SessionsCardView({ card: c, onAction, className }: CardProps<SessionsCard>) {
  const [busy, answer] = useAnswer(c.id, onAction);
  const [open, setOpen] = useState<string | null>(null);
  const ago = (iso?: string | null) => {
    const s = iso ? (Date.now() - new Date(iso).getTime()) / 1000 : NaN;
    return Number.isNaN(s) ? "" : s < 90 ? `${Math.max(0, Math.round(s))}s` : s < 5400 ? `${Math.round(s / 60)}m` : `${Math.round(s / 3600)}h`;
  };
  if (!c.sessions.length) return <Line icon="message-square" muted>No agent sessions are active.</Line>;
  return (
    <div className={cn("min-w-0", className)}>
      <Line icon="message-square" aside={<span>{c.sessions.length}</span>}><span className="font-medium">Agent sessions</span></Line>
      <ul className="pl-6">
        {c.sessions.map((s) => (
          <li key={s.id} className="min-w-0 text-sm leading-relaxed">
            <div className="flex min-w-0 items-center gap-2">
              <RefChip value={{ kind: "session", id: s.id, title: s.title ?? undefined, data: s }} />
              <span className="shrink-0 text-xs text-muted-foreground">{[s.account, ago(s.lastAt)].filter(Boolean).join(" · ")}</span>
              {s.task && <RefChip value={{ kind: "task", id: s.task }} />}
              {!!s.waiting && (c.messages?.length
                ? <button type="button" className="shrink-0 text-xs text-muted-foreground hover:text-foreground hover:underline" title="Messages not delivered yet: show them" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)}>{s.waiting} waiting</button>
                : <span className="shrink-0 text-xs text-muted-foreground" title="Messages not delivered yet (message ls)">{s.waiting} waiting</span>)}
            </div>
            {open === s.id && !!s.messageIds?.length && (
              <div className="pl-4"><MessageRows messages={(c.messages ?? []).filter((m) => s.messageIds!.includes(m.id))} busy={busy} answer={answer} /></div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Message rows: a chip each, its state and why it waits; Cancel on a waiting one (asks for your OK). `busy` / `answer`
 *  are the card's own (useAnswer): the answer is `cancel:ID`. */
function MessageRows({ messages, busy, answer }: { messages: MessagesCard["messages"]; busy: string | null; answer?: (value: string) => Promise<void> }) {
  return (
    <ul>
      {messages.map((m) => {
        const waiting = m.state === "held" || m.state === "queued";
        return (
          <li key={m.id} className="group flex min-w-0 items-center gap-2 text-sm leading-relaxed">
            <RefChip value={{ kind: "message", id: m.id, title: m.text, data: m }} />
            {m.state === "cancelled" ? <span className="shrink-0 text-xs text-muted-foreground">cancelled</span>
              : <span className="min-w-0 truncate text-xs text-muted-foreground" title={m.note}>{[m.state, m.note].filter(Boolean).join(" · ")}</span>}
            {waiting && answer && (
              <span className={cn("ml-auto flex shrink-0 items-center", busy !== `cancel:${m.id}` && "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100")}>
                <LineButton icon={busy === `cancel:${m.id}` ? undefined : "x"} title="Cancel this message (asks for your OK)" onClick={() => answer(`cancel:${m.id}`)}>
                  {busy === `cancel:${m.id}` && <AnimatedIcon name="svg-spinners:180-ring" size="sm" />}Cancel
                </LineButton>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The messages waiting: a message chip each, where it goes, why it waits; Cancel on a waiting one (asks for your OK). */
export function MessagesCardView({ card: c, onAction, className }: CardProps<MessagesCard>) {
  const [busy, answer] = useAnswer(c.id, onAction);
  if (!c.messages.length) return <Line icon="send" muted>No messages are waiting.</Line>;
  return (
    <div className={cn("min-w-0", className)}>
      <Line icon="send" aside={<span>{c.messages.length}</span>}><span className="font-medium">Messages</span></Line>
      <div className="pl-6"><MessageRows messages={c.messages} busy={busy} answer={answer} /></div>
    </div>
  );
}

/** Studio's projects: a video chip a row (format and render dot; hover: song, clips, notes; click: open it in Studio),
 *  then the song and how many clips. */
export function VideosCardView({ card: c, className }: CardProps<VideosCard>) {
  if (!c.videos.length) return <Line icon="film" muted>Studio has no projects.</Line>;
  return (
    <div className={cn("min-w-0", className)}>
      <Line icon="film" aside={<span>{c.videos.length}</span>}><span className="font-medium">Studio projects</span></Line>
      <ul className="pl-6">
        {c.videos.map((v) => (
          <li key={v.id} className="flex min-w-0 items-center gap-2 text-sm leading-relaxed">
            <RefChip value={videoRef(v)} />
            <span className="min-w-0 truncate text-xs text-muted-foreground">{videoContents(v)}</span>
            {v.render && <span className={cn("shrink-0 text-xs", v.render.stale ? "text-warn" : v.render.status === "failed" ? "text-bad" : "text-muted-foreground")}>{videoRenderText(v.render)}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The git checkouts: a repo chip a row (a dot when something isn't committed or pushed; hover: branch, last commit,
 *  size; click: open its folder), then what isn't committed or pushed and the last commit. Newest commit first. */
export function ReposCardView({ card: c, className }: CardProps<ReposCard>) {
  if (!c.repos.length) return <Line icon="folder-git" muted>No git checkouts found.</Line>;
  return (
    <div className={cn("min-w-0", className)}>
      <Line icon="folder-git" aside={<span>{c.repos.length}</span>}><span className="font-medium">Repos</span></Line>
      <ul className="pl-6">
        {c.repos.map((r) => (
          <li key={r.id} className="flex min-w-0 items-center gap-2 text-sm leading-relaxed">
            <RefChip value={repoRef(r)} />
            <span className={cn("shrink-0 text-xs", repoTone(r) === "warn" ? "text-warn" : "text-muted-foreground")}>{repoStateText(r)}</span>
            <span className="min-w-0 truncate text-xs text-muted-foreground">{repoLastText(r)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Leads and applications in the job search: a header with how many matched, a summary's counts under it, then a job
 *  chip a row (company — title; hover for fit and pay, click for the posting) with its status, fit, when, and what waits. */
export function JobsCardView({ card: c, className }: CardProps<JobsCard>) {
  const title = c.title ?? "Jobs";
  const count = c.matched !== undefined && c.matched > c.jobs.length ? `${c.jobs.length} of ${c.matched}` : String(c.matched ?? c.jobs.length);
  if (!c.jobs.length && !c.counts?.length) return <Line icon="briefcase" muted>No leads match.</Line>;
  return (
    <div className={cn("min-w-0", className)}>
      <Line icon="briefcase" aside={c.jobs.length ? <span>{count}</span> : undefined}><span className="font-medium">{title}</span></Line>
      {c.counts?.length ? (
        <div className="flex flex-wrap gap-x-3 pl-6 text-xs text-muted-foreground">
          {c.counts.map((n) => <span key={n.label}><span className="tabular-nums text-foreground">{n.n}</span> {n.label}</span>)}
        </div>
      ) : null}
      {c.cached && <Line icon="clock" muted>The Job Search app isn't running: as of {new Date(c.cached).toLocaleString()}</Line>}
      <ul className="pl-6">
        {c.jobs.map((j) => (
          <li key={j.id} className="min-w-0 text-sm leading-relaxed">
            <div className="flex min-w-0 items-center gap-2">
              <RefChip value={jobRef(j)} />
              <span className="shrink-0 text-xs text-muted-foreground">{[jobStatusText(j), j.fit !== undefined ? `fit ${j.fit}` : null, jobWhenText(j)].filter(Boolean).join(" · ")}</span>
            </div>
            {jobWaiting(j) && <div className="truncate pl-1 text-xs text-muted-foreground" title={j.nextAction}>Next: {j.nextAction}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What ran through the gate, newest first: why (the caller's sentence) with the call under it, how long ago and who; an
 *  Undo on each row that can be undone (it runs through the gate again), "undone" once it has been. */
export function HistoryCardView({ card: c, onAction, className }: CardProps<HistoryCard>) {
  const title = c.changes ? "Recent changes" : "Recent actions";
  if (!c.entries.length) return <Line icon="history" muted>{c.changes ? "Nothing changed through the gate yet." : "Nothing ran through the gate yet."}</Line>;
  const who = (by: string) => (by.startsWith("owner") ? "you" : by === "agent:local" ? null : by.replace(/^agent:/, ""));
  return (
    <div className={cn("min-w-0", className)}>
      <Line icon="history" aside={<span>{c.entries.length}</span>}><span className="font-medium">{title}</span></Line>
      <ul className="pl-6">
        {c.entries.map((e) => {
          const bad = e.status === "failed";
          const held = e.status === "refused" || e.status === "denied";
          return (
            <li key={e.id} className="flex min-w-0 items-start gap-2 text-sm leading-relaxed">
              <Icon name={bad ? "circle-x" : held ? "ban" : e.undoneBy ? "rotate-ccw" : "circle-check"} size="sm"
                className={cn("mt-[0.3em] shrink-0", bad ? "text-bad" : held || e.undoneBy ? "text-muted-foreground" : "text-good")} />
              <div className="min-w-0 flex-1">
                <div className={cn("truncate", e.undoneBy && "line-through text-muted-foreground")} title={e.why || e.action}>{e.why || e.action}</div>
                <div className="truncate font-mono text-xs text-muted-foreground" title={e.action}>
                  {e.undoes ? `undo of ${e.undoes}: ` : ""}{e.action}
                </div>
              </div>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground" title={new Date(e.t).toLocaleString()}>
                {[who(e.by), ago(e.t) === "just now" ? "just now" : `${ago(e.t)} ago`, bad || held ? e.status : null].filter(Boolean).join(" · ")}
              </span>
              <span className="shrink-0">
                {e.undoneBy ? <span className="text-xs text-muted-foreground">undone</span>
                  : e.undo && e.status === "ok" ? <LineButton icon="rotate-ccw" title={`Runs: ${e.undo}`} onClick={() => onAction?.({ type: "undo", id: c.id, auditId: e.id })}>Undo</LineButton>
                  : null}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The open windows, by workspace (in the order last used; hidden workspaces last): a window chip a row (app, title;
 *  click: bring it to the front), then its tab strip and whether it has the keyboard. */
export function WindowsCardView({ card: c, className }: CardProps<WindowsCard>) {
  if (!c.windows.length) return <Line icon="app-window" muted>No windows open.</Line>;
  const groups = new Map<string, WindowData[]>();
  for (const w of [...c.windows].sort((a, b) => Number(a.workspace?.startsWith("special:") ?? false) - Number(b.workspace?.startsWith("special:") ?? false))) {
    const k = w.workspace ?? "";
    groups.set(k, [...(groups.get(k) ?? []), w]);
  }
  return (
    <div className={cn("min-w-0", className)}>
      <Line icon="app-window" aside={<span>{c.windows.length}</span>}><span className="font-medium">Windows</span></Line>
      {[...groups].map(([ws, rows]) => (
        <div key={ws} className="pl-6">
          <div className="text-xs text-muted-foreground">{ws.startsWith("special:") ? `Hidden: ${ws.slice(8)}` : ws ? `Workspace ${ws}` : "No workspace"}</div>
          <ul>
            {rows.map((w) => (
              <li key={w.address} className="flex min-w-0 items-center gap-2 text-sm leading-relaxed">
                <RefChip value={windowRef(w)} />
                {w.tabs && w.tabs > 1 ? <span className="shrink-0 text-xs text-muted-foreground">tab of {w.tabs}</span> : null}
                {w.focused && <span className="shrink-0 text-xs text-muted-foreground">focused</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** A task handed to a model or account: the task (opens in the planner), where it went and how, its conversation. */
export function HandoffCardView({ card: c, onAction, className }: CardProps<HandoffCard>) {
  const open = (app: string, target: string) => void onAction?.({ type: "open", id: c.id, app, target });
  return (
    <div className={cn("min-w-0 text-sm leading-relaxed", className)}>
      <Line icon="send" wrap aside={c.tokens ? <span>≈{Math.round(c.tokens / 1000)}k tokens</span> : undefined}>
        <button type="button" className="text-left hover:underline" title="Open it in the planner" disabled={!onAction} onClick={() => open("planner", c.task.id)}>
          {c.task.title ?? c.task.id.slice(0, 8)}
        </button>
      </Line>
      <div className="pl-6 text-xs text-muted-foreground">
        {c.surface ? (
          <>
            {c.wouldGo ? "would go to " : "to "}<span className="text-foreground">{surfaceName({ surface: c.surface })}</span>
            {c.how && HOW[c.how] && ` · ${HOW[c.how]}`}
            {c.why && ` · ${c.why}`}
          </>
        ) : <>waits: {c.why}</>}
        {c.conversation && onAction && (
          <button type="button" className="ml-2 underline hover:text-foreground" onClick={() => open("assistant", c.conversation!)}>open the conversation</button>
        )}
      </div>
    </div>
  );
}

/** An answer button's pending state: busy while the agent works on it; a refusal leaves the card as it was. */
function useAnswer(id: string, onAction?: OnAgentAction) {
  const [busy, setBusy] = useState<string | null>(null);
  const answer = onAction ? async (value: string) => {
    setBusy(value);
    try {
      await onAction({ type: "answer", id, value });
    } catch {
      /* the window says why */
    } finally {
      setBusy(null);
    }
  } : undefined;
  return [busy, answer] as const;
}

/** What's newer than what runs. The OS release leads: what runs → what's out, its note, and Upgrade (asks for your
 *  OK; the build then follows as a card of its own). The rest are lines grouped as system-updates groups them. */
export function UpdatesCardView({ card: c, onAction, className }: CardProps<UpdatesCard>) {
  const [busy, answer] = useAnswer(c.id, onAction);
  const os = c.entries.filter((e) => e.kind === "release");
  const rest = c.entries.filter((e) => e.kind !== "release");
  const groups = [...new Set(rest.map((e) => e.group))];
  const checked = c.checkedAt ? new Date(c.checkedAt) : null;
  if (!c.entries.length) {
    return <Line icon="circle-check" iconClass="text-good" className={className} aside={checked && <span>checked {timeOf(checked)}</span>}>Everything is up to date</Line>;
  }
  return (
    <div className={cn("min-w-0 text-sm leading-relaxed", className)}>
      {os.map((e) => (
        <Line
          key={e.name}
          icon="download"
          wrap
          aside={c.upgrade === "offered" ? (
            <LineButton variant="primary" icon={busy ? undefined : "download"} title="Build the new release and switch to it (asks for your OK)" onClick={answer && (() => answer("upgrade"))}>
              {busy ? <AnimatedIcon name="svg-spinners:180-ring" size="sm" /> : null}Upgrade
            </LineButton>
          ) : c.upgrade === "started" ? <span>upgrade asked for</span> : undefined}
          below={<span className="text-xs text-muted-foreground"><span className="font-mono">{e.installed} → {e.available}</span>{e.note && ` · ${e.note}`}</span>}
        >
          <span className="font-medium">{e.name}</span>
        </Line>
      ))}
      {groups.map((g) => (
        <div key={g} className="mt-1">
          <div className="pl-6 text-xs text-muted-foreground">{g}</div>
          {rest.filter((e) => e.group === g).map((e) => (
            <div key={e.name} className="flex min-w-0 items-baseline gap-2 pl-6" title={`${e.name}: ${e.installed} → ${e.available}`}>
              <span className="shrink-0">{e.name.split(": ")[0]}</span>
              <span className="min-w-0 truncate text-xs text-muted-foreground">{e.note ?? <span className="font-mono">{e.installed} → {e.available}</span>}</span>
            </div>
          ))}
        </div>
      ))}
      {checked && <div className="pl-6 text-xs text-muted-foreground">checked {timeOf(checked)}</div>}
    </div>
  );
}

const timeOf = (d: Date) => {
  const today = new Date();
  const same = d.toDateString() === today.toDateString();
  return same ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString([], { month: "short", day: "numeric" });
};

/** The kept system versions, newest first: number, date, the NixOS version where it changes, the tasks each was
 *  built for (they open in the planner) and Roll back on the others (asks for your OK; the rollback follows as a
 *  build card). The newest eight show; the rest one click away. */
export function GenerationsCardView({ card: c, onAction, className }: CardProps<GenerationsCard>) {
  const [busy, answer] = useAnswer(c.id, onAction);
  const [all, setAll] = useState(false);
  const shown = all ? c.generations : c.generations.slice(0, 8);
  const current = c.generations.find((g) => g.current);
  return (
    <div className={cn("min-w-0 text-sm leading-relaxed", className)}>
      <Line icon="layers" aside={<span>{c.generations.length} kept</span>}>
        System versions{current && <span className="ml-2 text-xs text-muted-foreground">on {current.number}</span>}
      </Line>
      <ol className="pl-6">
        {shown.map((g, i) => {
          const prev = shown[i + 1];
          const newOs = !prev || prev.version !== g.version || g.current;
          return (
            <li key={g.number} className={cn("group flex min-w-0 items-start gap-2", !g.current && "text-muted-foreground")}>
              <span className={cn("w-9 shrink-0 font-mono text-xs leading-[1.625rem] tabular-nums", g.current && "text-foreground")}>{g.number}</span>
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                  <span className="text-xs tabular-nums">{g.date}</span>
                  {g.current && <span className="text-xs font-medium text-foreground">current</span>}
                  {g.booted && !g.current && <span className="text-xs">booted</span>}
                  {newOs && <span className="font-mono text-xs" title={`NixOS ${g.version}`}>NixOS {g.version.split(".").slice(0, 3).join(".")}</span>}
                </span>
                {g.tasks?.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={cn("block max-w-full truncate text-left hover:text-foreground hover:underline", g.current && "text-foreground")}
                    title={`Open “${t.title}” in the planner`}
                    disabled={!onAction}
                    onClick={() => void onAction?.({ type: "open", id: c.id, app: "planner", target: t.id })}
                  >
                    {t.title}
                  </button>
                ))}
              </span>
              <span className={cn("flex h-[1.625em] shrink-0 items-center", busy !== `rollback:${g.number}` && c.rollingBackTo !== g.number && "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100")}>
                {c.rollingBackTo === g.number ? <span className="text-xs">rolling back</span>
                  : !g.current && c.canRollBack && c.rollingBackTo == null && (
                  <LineButton icon={busy === `rollback:${g.number}` ? undefined : "rotate-ccw"} title={`Switch back to generation ${g.number} (asks for your OK)`} onClick={answer && (() => answer(`rollback:${g.number}`))}>
                    {busy === `rollback:${g.number}` && <AnimatedIcon name="svg-spinners:180-ring" size="sm" />}Roll back
                  </LineButton>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      {c.generations.length > 8 && (
        <button type="button" className="pl-6 text-xs text-muted-foreground hover:text-foreground" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${c.generations.length}`}
        </button>
      )}
    </div>
  );
}

/** A web address's site, as a chip shows it ("anthropic.com", "support.claude.com"). */
const siteOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** A link that opens through the app when it can (`open` with app "url"), else as a link. */
function WebLink({ url, onAction, cardId, className, title, children }: { url: string; onAction?: OnAgentAction; cardId: string; className?: string; title?: string; children: ReactNode }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={title ?? url}
      className={className}
      onClick={onAction ? (e) => {
        e.preventDefault();
        void onAction({ type: "open", id: cardId, app: "url", target: url });
      } : undefined}
    >
      {children}
    </a>
  );
}

/** The pages a web search answered from: numbered chips (the site; its title and address on hover) that open the
 *  page, in the order the answer cites them; the search's own answer folded under them. */
export function SourcesCardView({ card: c, onAction, className }: CardProps<SourcesCard>) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("min-w-0 text-sm leading-relaxed", className)}>
      {c.query && (
        <Line icon="search" aside={<span>{c.sources.length} {c.sources.length === 1 ? "source" : "sources"}</span>}>
          <span className="text-muted-foreground">{c.query}</span>
        </Line>
      )}
      <ol className={cn("flex flex-wrap gap-1 py-0.5", c.query && "pl-6")} aria-label="Sources">
        {c.sources.map((x, i) => (
          <li key={x.url} className="min-w-0 max-w-full">
            <WebLink
              url={x.url}
              onAction={onAction}
              cardId={c.id}
              title={`${x.title}\n${x.url}`}
              className="flex min-w-0 items-center gap-1.5 rounded-sm border border-border bg-card px-1.5 text-xs leading-[1.625rem] text-muted-foreground hover:bg-accent hover:text-foreground active:opacity-70 active:transition-none"
            >
              <span className="tabular-nums opacity-70">{i + 1}</span>
              <span className="truncate">{siteOf(x.url)}</span>
            </WebLink>
          </li>
        ))}
      </ol>
      {c.answer && (
        <div className={cn(c.query && "pl-6")}>
          <button type="button" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground" aria-expanded={open} title={c.by ? `Answered by ${c.by}` : undefined} onClick={() => setOpen(!open)}>
            <Icon name={open ? "chevron-down" : "chevron-right"} size="sm" />
            The search's answer
          </button>
          {open && <div className="mt-1 max-h-80 overflow-auto whitespace-pre-wrap rounded-sm bg-secondary px-2 py-1.5 text-xs leading-relaxed [overflow-wrap:anywhere]">{c.answer}</div>}
        </div>
      )}
    </div>
  );
}

/** A browser task as one trail. Running: a spinner, "Browsing <site>", and its steps one per line under it (the
 *  current one turning). Done: "Browsed <site>" with the page it ended on, the steps folded (click to see them).
 *  A step that failed says why. */
export function BrowserCardView({ card: c, onAction, className }: CardProps<BrowserCard>) {
  const running = c.state === "running";
  const [peek, setPeek] = useState(false);
  const open = running || peek || c.state === "failed";
  const site = c.url ? siteOf(c.url) : null;
  const failed = c.steps.filter((t) => !t.ok).length;
  const oneLine = "flex h-[1.625em] shrink-0 items-center";
  return (
    <div className={cn("min-w-0 text-sm leading-relaxed", className)} aria-busy={running}>
      <div className="flex min-w-0 items-start gap-2">
        <span className={oneLine}>
          {running ? <AnimatedIcon name="svg-spinners:180-ring" size="sm" className="text-muted-foreground" />
            : <Icon name="globe" size="sm" className={c.state === "failed" ? "text-bad" : "text-muted-foreground"} />}
        </span>
        <button type="button" className="flex min-w-0 flex-1 flex-col text-left hover:text-foreground" aria-expanded={open} disabled={running} onClick={() => setPeek(!peek)}>
          <span className="truncate">
            {running ? "Browsing" : c.state === "failed" ? "Browsing stopped" : "Browsed"}
            {site && <span className="font-medium"> {site}</span>}
          </span>
          {c.title && !running && <span className="truncate text-xs text-muted-foreground" title={c.title}>{c.title}</span>}
        </button>
        <span className={cn(oneLine, "gap-2 text-xs tabular-nums text-muted-foreground")}>
          {failed > 0 && <span className="text-bad">{failed} failed</span>}
          <span>{c.steps.length} {c.steps.length === 1 ? "step" : "steps"}</span>
          {c.url && !running && (
            <WebLink url={c.url} onAction={onAction} cardId={c.id} title={`Open ${c.url}`} className="flex h-[1.625em] items-center hover:text-foreground">
              <Icon name="external-link" size="sm" />
            </WebLink>
          )}
          {!running && <Icon name={open ? "chevron-down" : "chevron-right"} size="sm" />}
        </span>
      </div>
      <div className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-out", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
        <ol className="min-h-0 overflow-hidden pl-6">
          {c.steps.map((t) => (
            <li key={t.id} className="flex min-w-0 items-start gap-2 text-sm leading-relaxed">
              <span className={oneLine}>
                {t.running ? <AnimatedIcon name="svg-spinners:180-ring" size="sm" className="text-muted-foreground" />
                  : <Icon name={t.ok ? "check" : "x"} size="sm" className={t.ok ? "text-muted-foreground" : "text-bad"} />}
              </span>
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <span className={cn(!t.ok && "text-bad")}>{t.text}</span>
                {t.detail && <span className={cn("ml-2 text-xs", t.ok ? "text-muted-foreground" : "text-bad")}>{t.detail}</span>}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** Rows from a read. */
export function TableCardView({ card: c, className }: CardProps<TableCard>) {
  const total = c.total ?? c.rows.length;
  const show = (v: TableCard["rows"][number][string]) => (v === null || v === undefined ? "—" : typeof v === "boolean" ? (v ? "yes" : "no") : String(v));
  return (
    <Frame className={className} icon="table" title={c.title ?? "Results"} aside={<span className="text-xs tabular-nums text-muted-foreground">{total === c.rows.length ? total : `${c.rows.length} of ${total}`}</span>}>
      <div className="max-h-80 overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>{c.columns.map((k) => <TableHead key={k.key} className={cn(k.align === "right" && "text-right")}>{k.label}</TableHead>)}</TableRow>
          </TableHeader>
          <TableBody>
            {c.rows.map((r, i) => (
              <TableRow key={i}>
                {c.columns.map((k) => <TableCell key={k.key} className={cn(k.align === "right" && "text-right tabular-nums", k.mono && "font-mono text-xs")}>{show(r[k.key])}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Frame>
  );
}

/** One thing's state, as one line: dot, name, state, then its facts in a row (all of them on hover). */
export function StatusCardView({ card: c, className }: CardProps<StatusCard>) {
  const tone = c.tone ?? "neutral";
  const facts = c.facts ?? [];
  return (
    <Line
      className={className}
      icon="activity"
      title={[c.title, c.subtitle, c.state, ...facts.map((f) => `${f.label}: ${f.value}`)].filter(Boolean).join(" · ")}
      aside={<span className="flex items-center gap-1.5 text-foreground"><StatusDot tone={tone} label={c.state} />{c.state}</span>}
    >
      <span className="font-medium">{c.title}</span>
      {c.subtitle && <span className="ml-2 text-muted-foreground">{c.subtitle}</span>}
      {facts.map((f) => (
        <span key={f.label} className="ml-3 text-xs">
          <span className="text-muted-foreground">{f.label} </span>
          <span className={cn("tabular-nums", f.tone && FACT_TONE[f.tone])}>{f.value}</span>
        </span>
      ))}
    </Line>
  );
}

/** Before and after. */
export function DiffCardView({ card: c, className }: CardProps<DiffCard>) {
  return <DiffView className={className} path={c.path} before={c.before} after={c.after} />;
}

/** The agent needs the owner to pick or say something: the question as text, each choice a line to click, or a line to
 *  type in (Enter sends, Shift+Enter a new line). Answered, it is the question and the answer under it. */
export function QuestionCardView({ card: c, onAction, className }: CardProps<QuestionCard>) {
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const answer = c.answer ?? sent;
  const send = async (value: string) => {
    if (!value.trim() || answer || sending) return;
    setSending(value);
    try {
      await onAction?.({ type: "answer", id: c.id, value });
      setSent(value);
    } finally {
      setSending(null);
    }
  };
  const label = (v: string) => c.choices?.find((k) => k.id === v)?.label ?? v;
  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <Line icon="help-circle" iconClass="text-foreground" wrap>{c.question}</Line>
      {answer ? (
        <Line icon="check" iconClass="text-good" wrap><span className="text-foreground">{label(answer)}</span></Line>
      ) : <>
        {c.choices?.map((k, i) => (
          <Line
            key={k.id}
            icon={sending === k.id ? "loader-circle" : "chevron-right"}
            iconClass={sending === k.id ? "animate-spin" : undefined}
            wrap
            onToggle={() => void send(k.id)}
            aside={c.choices!.length > 1 ? <span>{i + 1}</span> : undefined}
            className="rounded-sm hover:bg-accent/50"
          >
            {k.label}
            {k.detail && <span className="ml-2 text-xs text-muted-foreground">{k.detail}</span>}
          </Line>
        ))}
        {c.input && (
          <Line icon={sending ? "loader-circle" : "pencil"} iconClass={sending ? "animate-spin" : undefined} wrap>
            <textarea
              rows={1}
              value={text}
              aria-label={c.question}
              placeholder={c.input.placeholder ?? "Your answer (Enter sends)"}
              className="block w-full resize-none bg-transparent leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
              onChange={(e) => {
                setText(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = `${e.target.scrollHeight}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(text); }
              }}
            />
          </Line>
        )}
      </>}
    </div>
  );
}

const STATE_ICON: Record<ProgressCard["state"], { name: IconName; className: string }> = {
  running: { name: "loader-circle", className: "animate-spin text-foreground" },
  done: { name: "circle-check", className: "text-good" },
  failed: { name: "x-circle", className: "text-bad" },
  cancelled: { name: "circle-slash", className: "text-muted-foreground" },
};
const STEP_ICON: Record<NonNullable<ProgressCard["steps"]>[number]["status"], { name: IconName; className: string }> = {
  pending: { name: "circle", className: "text-muted-foreground" },
  running: { name: "loader-circle", className: "animate-spin text-foreground" },
  done: { name: "circle-check", className: "text-good" },
  failed: { name: "x-circle", className: "text-bad" },
  skipped: { name: "minus", className: "text-muted-foreground" },
};

/** Something long running, as lines: its title (with a bar when measured), then each step indented under it. */
export function ProgressCardView({ card: c, onAction, className }: CardProps<ProgressCard>) {
  const cancel = c.state === "running" && c.cancellable ? <LineButton icon="x" onClick={() => onAction?.({ type: "cancel", id: c.id })}>Cancel</LineButton> : null;
  if (c.steps?.length) {
    const finished = c.steps.filter((t) => t.status === "done" || t.status === "skipped").length;
    return (
      <div className={cn("flex min-w-0 flex-col", className)}>
        <Line icon={STATE_ICON[c.state].name} iconClass={STATE_ICON[c.state].className} wrap aside={<><span>{finished}/{c.steps.length}</span>{cancel}</>}>
          <span className="font-medium">{c.title}</span>
          {c.detail && <span className={cn("ml-2 text-xs", c.state === "failed" ? "text-bad" : "text-muted-foreground")}>{c.detail}</span>}
        </Line>
        {c.steps.map((t) => (
          <Line key={t.id} className="pl-6" icon={STEP_ICON[t.status].name} iconClass={STEP_ICON[t.status].className} muted={t.status === "skipped"} wrap>
            <span className={cn(t.status === "pending" && "text-muted-foreground")}>{t.title}</span>
            {t.detail && <span className={cn("ml-2 text-xs", t.status === "failed" ? "text-bad" : "text-muted-foreground")}>{t.detail}</span>}
          </Line>
        ))}
      </div>
    );
  }
  const icon = STATE_ICON;
  const pct = c.value !== undefined && c.max ? Math.round((100 * c.value) / c.max) : null;
  return (
    <Line
      className={className}
      icon={icon[c.state].name}
      iconClass={icon[c.state].className}
      wrap
      aside={<>
        {pct !== null && c.state === "running" && <ProgressBar thin className="w-24" value={c.value!} max={c.max!} />}
        {pct !== null && <span>{pct}%</span>}
        {cancel && <LineButton icon="x" onClick={() => onAction?.({ type: "cancel", id: c.id })}>Cancel</LineButton>}
      </>}
    >
      {c.title}
      {c.detail && <span className={cn("ml-2 text-xs", c.state === "failed" ? "text-bad" : "text-muted-foreground")}>{c.detail}</span>}
    </Line>
  );
}

/** Open the right app at the right place, as one line. */
export function ShowMeCardView({ card: c, onAction, className }: CardProps<ShowMeCard>) {
  return (
    <Line
      className={className}
      icon="compass"
      wrap
      aside={<LineButton icon="external-link" onClick={() => onAction?.({ type: "open", id: c.id, app: c.app, target: c.target })}>Open</LineButton>}
    >
      {c.label}
      {c.description && <span className="ml-2 text-xs text-muted-foreground">{c.description}</span>}
    </Line>
  );
}

/** An ISO time; a bare date ("2026-12-18") is that day here, not midnight UTC (which is the day before west of it). */
const when = (iso: string) => {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return d ? new Date(+d[1], +d[2] - 1, +d[3]) : new Date(iso);
};

/** Numbers over time (line) or across categories (bar). */
export function ChartCardView({ card: c, className }: CardProps<ChartCard>) {
  const bars = c.series[0]?.data.map((p) => ({ category: String(p.x), value: p.y })) ?? [];
  return (
    <Frame className={className} icon="bar-chart-3" title={c.title}>
      {c.chart === "line"
        ? <AreaChart height={180} variant="line" yLabel={c.yLabel} series={c.series.map((s) => ({ id: s.id, label: s.label, data: s.data.map((p) => ({ x: typeof p.x === "string" ? when(p.x) : p.x, y: p.y })) }))} />
        : <BarChart horizontal height={Math.max(96, bars.length * 28 + 32)} data={bars} categoryKey="category" valueKey="value" />}
    </Frame>
  );
}

/** Tasks to check off in the reply: a lone task is one line; with a title or a hierarchy, a title line (with how many
 *  are done) over the tree. A check sends `{type: "check", taskId, done}`; the title opens the task in its app. */
export function TasksCardView({ card: c, onAction, className }: CardProps<TasksCard>) {
  const onToggle = onAction && !c.readOnly ? (t: TaskItemData, done: boolean) => onAction({ type: "check", id: c.id, taskId: t.id, done }) : undefined;
  const onOpen = onAction ? (t: TaskItemData) => onAction({ type: "open", id: c.id, app: c.app ?? "planner", target: t.id }) : undefined;
  if (!c.title && c.tasks.length === 1 && !c.tasks[0].children?.length)
    return <TaskItem className={className} task={c.tasks[0]} onToggle={onToggle} onOpen={onOpen} />;
  const roll = c.tasks.map(taskRollup).reduce((a, b) => ({ done: a.done + b.done, total: a.total + b.total }), { done: 0, total: 0 });
  return (
    <div className={cn("min-w-0", className)}>
      {c.title && (
        <Line icon="list-checks" aside={<span title={`${roll.done} of ${roll.total} done`}>{roll.done}/{roll.total}</span>}>
          <span className="font-medium">{c.title}</span>
        </Line>
      )}
      <TaskTree className={cn(c.title && "pl-6")} tasks={c.tasks} onToggle={onToggle} onOpen={onOpen} />
    </div>
  );
}

/** A line of an agent's text: `code` and **bold**, nothing else (the rest is plain). */
function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("`") && part.endsWith("`") && part.length > 1 ? (
          <code key={i} className="rounded-sm bg-secondary px-1 py-0.5 font-mono text-[0.85em]">{part.slice(1, -1)}</code>
        ) : part.startsWith("**") && part.endsWith("**") && part.length > 3 ? (
          <strong key={i} className="font-medium">{part.slice(2, -2)}</strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** A command to copy: mono, on the secondary surface, with a copy button that says when it has copied. */
export function CommandLine({ command, className }: { command: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1 rounded-sm bg-secondary pl-1.5 align-top font-mono text-[0.85em]", className)}>
      <span className="min-w-0 [overflow-wrap:anywhere]">{command}</span>
      <button
        type="button"
        aria-label={copied ? "Copied" : `Copy ${command}`}
        title={copied ? "Copied" : "Copy"}
        className="flex h-[1.625em] w-6 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none"
        onClick={() => navigator.clipboard.writeText(command).then(() => (setCopied(true), setTimeout(() => setCopied(false), 1500)))}
      >
        <Icon name={copied ? "check" : "copy"} size="sm" />
      </button>
    </span>
  );
}

/** Information as a list, drawn like the task tree (OutlineList): bullets or numbers, nested items under fold arrows
 *  on guide lines. An item is text, a command to copy, or a whole card (its buttons work as anywhere else). */
export function ListCardView({ card: c, onAction, className }: CardProps<ListCard>) {
  const draw = (items: ListEntry[], ordered: boolean | undefined) => (
    <OutlineList ordered={ordered}>
      {items.map((e, i) => (
        <OutlineItem key={i} aside={e.aside} sub={e.children?.length ? draw(e.children, e.ordered ?? ordered) : undefined}>
          {e.text && <Inline text={e.text} />}
          {e.command && <span className={cn("block", e.text && "mt-0.5")}><CommandLine command={e.command} /></span>}
          {e.detail && <span className="block text-xs leading-snug text-muted-foreground"><Inline text={e.detail} /></span>}
          {e.card && <AgentCardView card={e.card} onAction={onAction} className={cn((e.text || e.command) && "mt-1", !isLine(e.card) && "my-1")} />}
        </OutlineItem>
      ))}
    </OutlineList>
  );
  return (
    <div className={cn("min-w-0", className)}>
      {c.title && (
        <Line icon="list">
          <span className="font-medium">{c.title}</span>
        </Line>
      )}
      <div className={cn(c.title && "pl-6")}>{draw(c.items, c.ordered)}</div>
    </div>
  );
}

/** One card, whatever its kind. */
export function AgentCardView({ card, onAction, className }: CardProps<AgentCard>) {
  switch (card.kind) {
    case "approval": return <ApprovalCardView card={card} onAction={onAction} className={className} />;
    case "result": return <ResultCardView card={card} className={className} />;
    case "done": return <DoneCardView card={card} onAction={onAction} className={className} />;
    case "files": return <FilesCardView card={card} onAction={onAction} className={className} />;
    case "service": return <ServiceCardView card={card} onAction={onAction} className={className} />;
    case "checks": return <ChecksCardView card={card} className={className} />;
    case "theme": return <ThemeCardView card={card} onAction={onAction} className={className} />;
    case "media": return <MediaCardView card={card} onAction={onAction} className={className} />;
    case "quote": return <QuoteCardView card={card} className={className} />;
    case "usage": return <UsageCardView card={card} className={className} />;
    case "sessions": return <SessionsCardView card={card} onAction={onAction} className={className} />;
    case "messages": return <MessagesCardView card={card} onAction={onAction} className={className} />;
    case "videos": return <VideosCardView card={card} className={className} />;
    case "repos": return <ReposCardView card={card} className={className} />;
    case "windows": return <WindowsCardView card={card} className={className} />;
    case "jobs": return <JobsCardView card={card} className={className} />;
    case "history": return <HistoryCardView card={card} onAction={onAction} className={className} />;
    case "handoff": return <HandoffCardView card={card} onAction={onAction} className={className} />;
    case "drives": return <DrivesCardView card={card} onAction={onAction} className={className} />;
    case "updates": return <UpdatesCardView card={card} onAction={onAction} className={className} />;
    case "generations": return <GenerationsCardView card={card} onAction={onAction} className={className} />;
    case "sources": return <SourcesCardView card={card} onAction={onAction} className={className} />;
    case "browser": return <BrowserCardView card={card} onAction={onAction} className={className} />;
    case "event": return <EventCardView card={card} onAction={onAction} className={className} />;
    case "agenda": return <AgendaCardView card={card} onAction={onAction} className={className} />;
    case "build": return <BuildCardView card={card} onAction={onAction} className={className} />;
    case "action": return <ActionCardView card={card} onAction={onAction} className={className} />;
    case "table": return <TableCardView card={card} className={className} />;
    case "status": return <StatusCardView card={card} className={className} />;
    case "diff": return <DiffCardView card={card} className={className} />;
    case "question": return <QuestionCardView card={card} onAction={onAction} className={className} />;
    case "progress": return <ProgressCardView card={card} onAction={onAction} className={className} />;
    case "show": return <ShowMeCardView card={card} onAction={onAction} className={className} />;
    case "chart": return <ChartCardView card={card} className={className} />;
    case "tasks": return <TasksCardView card={card} onAction={onAction} className={className} />;
    case "list": return <ListCardView card={card} onAction={onAction} className={className} />;
  }
}

export type AgentCardsProps = {
  /** The cards of one reply, in order (check JSON from elsewhere with parseCards first). */
  cards: AgentCard[];
  /** What the owner pressed. Async: the button stays busy until it settles. */
  onAction?: OnAgentAction;
  className?: string;
};

/** A reply's cards in order: lines run together at the text's line height; cards get a little room around them. */
export function AgentCards({ cards, onAction, className }: AgentCardsProps) {
  if (!cards.length) return null;
  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      {cards.map((c, i) => (
        <AgentCardView key={c.id} card={c} onAction={onAction} className={cn(!isLine(c) && "my-1.5", i === 0 && "mt-0", i === cards.length - 1 && "mb-0")} />
      ))}
    </div>
  );
}
