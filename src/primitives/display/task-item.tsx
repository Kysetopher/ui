"use client";

// The library's task: one row you can check off (TaskItem), a tree of them (TaskTree), and the status checkbox they
// and the Gantt share (TaskStatusButton). Wherever a task is shown (the planner, an agent's reply, a card) it looks
// and behaves the same: the status icon is the checkbox, the title opens it, priority / due / who sit on the right.

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./icon";
import { PriorityMark, priorityText } from "./priority";
import { ProgressRing } from "./progress-ring";
import { TaskStatusIcon, canToggle, taskStatusLabel, type TaskStatus } from "./task-status";
import { taskRollup, taskStatusOf, type TaskItemData } from "./task-data";

export type { TaskItemData };

const ICON_LINE = "flex h-[1.625em] shrink-0 items-center"; // icons sit on the first line of text, however many follow

export type TaskStatusButtonProps = {
  status: TaskStatus;
  done?: boolean;
  detail?: string | null;
  working?: boolean;
  /** The task's name, for the screen-reader label. */
  name: string;
  /** Without it the icon is shown, not pressable. */
  onClick?: () => void;
  busy?: boolean;
  className?: string;
};

/** A task's status icon as its checkbox: a checkbox when the status can be checked off (`canToggle`), otherwise a
 * plain button (during a build or after a failed one the app should open the task, not check it off). */
export function TaskStatusButton({ status, done, detail, working, name, onClick, busy, className }: TaskStatusButtonProps) {
  const label = taskStatusLabel(status, detail);
  if (!onClick)
    return (
      <span className={cn("flex shrink-0 text-muted-foreground", className)} title={label}>
        <TaskStatusIcon status={status} detail={detail} working={working} />
      </span>
    );
  const toggles = canToggle(status);
  return (
    <button
      type="button"
      {...(toggles ? { role: "checkbox", "aria-checked": !!done } : {})}
      aria-busy={busy || undefined}
      disabled={busy}
      title={toggles ? `${label} (click: ${done ? "not done" : status === "user check" ? "checked, done" : "done"})` : label}
      aria-label={toggles ? (done ? `Mark ${name} not done` : `Mark ${name} done`) : `${name}: ${label}`}
      onClick={(e) => {
        e.stopPropagation();
        if (e.detail > 1) return; // the rest of a double-click: one click checks off, a second mustn't undo it
        onClick();
      }}
      className={cn("flex shrink-0 text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none disabled:opacity-50", className)}
    >
      <TaskStatusIcon status={status} detail={detail} working={working} />
    </button>
  );
}

/** "today", "tomorrow", "yesterday", "Dec 21" (with the time when it has one). */
function dueText(due: string, today: Date): { text: string; overdue: boolean } {
  const day = due.slice(0, 10);
  const d = new Date(`${day}T00:00:00`);
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((d.getTime() - t0.getTime()) / 864e5);
  const word = days === 0 ? "today" : days === 1 ? "tomorrow" : days === -1 ? "yesterday" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const time = due.length > 10 ? ` ${due.slice(11, 16)}` : "";
  return { text: word + time, overdue: days < 0 };
}

export type TaskItemProps = {
  task: TaskItemData;
  /** Check it off (or back on). Async: the checkbox waits until it settles, and goes back if it rejects. */
  onToggle?: (task: TaskItemData, done: boolean) => void | Promise<void>;
  /** Click on the title: open it (in the planner, say). */
  onOpen?: (task: TaskItemData) => void;
  /** In a tree: the fold arrow (undefined: a leaf, given a spacer when `inTree`). */
  expanded?: boolean;
  onExpandedChange?: (open: boolean) => void;
  inTree?: boolean;
  /** Hide the bits on the right (priority, due, who). */
  bare?: boolean;
  /** The date "today" is (default: now). */
  today?: Date;
  /** Before the bits on the right (e.g. a button). */
  aside?: ReactNode;
  className?: string;
};

/** One task: status checkbox, title (struck through when done), a line under it, then priority, due date and who. A
 * task with children shows its leaves' progress as a ring instead of a checkbox (it is done when they all are). Same
 * size and line height as chat text, so it sits in a reply like a line of it. Optimistic: a click shows the new state
 * at once. */
export function TaskItem({ task, onToggle, onOpen, expanded, onExpandedChange, inTree, bare, today, aside, className }: TaskItemProps) {
  const [override, setOverride] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => setOverride(null), [task.done, task.status]); // the data caught up (or changed): show it
  const done = override ?? !!(task.done || task.status === "done");
  const status: TaskStatus = override === null ? taskStatusOf(task) : override ? "done" : task.status && task.status !== "done" ? task.status : "not started";
  const parent = !!task.children?.length;
  const roll = parent ? taskRollup(task) : null;
  const toggle = onToggle
    ? async () => {
        const next = status === "user check" ? true : !done;
        setOverride(next);
        setFailed(false);
        setBusy(true);
        try {
          await onToggle(task, next);
        } catch {
          setOverride(null);
          setFailed(true);
        } finally {
          setBusy(false);
        }
      }
    : undefined;
  const due = task.due ? dueText(task.due, today ?? new Date()) : null;
  return (
    <div className={cn("group/task flex min-w-0 items-start gap-2 rounded-sm text-sm leading-relaxed", className)}>
      {inTree &&
        (expanded === undefined ? (
          <span className="w-4 shrink-0" />
        ) : (
          <button
            type="button"
            className={cn(ICON_LINE, "text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none")}
            aria-label={expanded ? `Collapse ${task.title}` : `Expand ${task.title}`}
            onClick={() => onExpandedChange?.(!expanded)}
          >
            <Icon name={expanded ? "chevron-down" : "chevron-right"} size="sm" />
          </button>
        ))}
      <span className={ICON_LINE}>
        {roll ? (
          <ProgressRing
            total={roll.total}
            size={14}
            strokeWidth={2.5}
            trackColor="var(--color-border)"
            segments={[{ value: roll.done, color: "var(--color-primary)" }]}
            title={`${roll.done} of ${roll.total} done`}
          />
        ) : (
          <TaskStatusButton status={status} done={done} detail={task.statusDetail} working={task.working} name={task.title} onClick={toggle} busy={busy} />
        )}
      </span>
      {/* the bits on the right wrap under the title when the row is narrow (a chat column), never squeezing it */}
      <span className="flex min-w-0 flex-1 flex-wrap items-start gap-x-2.5">
      <span className="min-w-0 flex-1 basis-40">
        {onOpen ? (
          <button
            type="button"
            onClick={() => onOpen(task)}
            className={cn("max-w-full text-left underline-offset-2 [overflow-wrap:anywhere] hover:underline active:opacity-70 active:transition-none", parent && "font-medium", done && "text-muted-foreground line-through")}
          >
            {task.title}
          </button>
        ) : (
          <span className={cn("[overflow-wrap:anywhere]", parent && "font-medium", done && "text-muted-foreground line-through")}>{task.title}</span>
        )}
        {roll && (
          <span className="ml-2 text-xs tabular-nums text-muted-foreground" title={`${roll.done} of ${roll.total} done`}>
            {roll.done}/{roll.total}
          </span>
        )}
        {(task.detail || failed) && (
          <span className={cn("block text-xs leading-snug [overflow-wrap:anywhere]", failed ? "text-bad" : "text-muted-foreground", done && !failed && "opacity-60")}>
            {failed ? "Couldn't save that. Try again." : task.detail}
          </span>
        )}
      </span>
      {(aside || (!bare && (due || task.assignee || (task.priority ?? 0) > 0))) && (
        <span className={cn(ICON_LINE, "ml-auto gap-2.5 text-xs tabular-nums text-muted-foreground", done && "opacity-60")}>
          {aside}
          {!bare && task.assignee && (
            <span className="flex max-w-[9rem] items-center gap-1" title={`For ${task.assignee}`}>
              <Icon name="user" size="sm" className="shrink-0" />
              <span className="truncate">{task.assignee}</span>
            </span>
          )}
          {!bare && due && (
            <span className={cn(due.overdue && !done && "text-bad")} title={`Due ${task.due!.replace("T", " ")}`}>
              {due.text}
            </span>
          )}
          {!bare && (task.priority ?? 0) > 0 && (
            <span title={`Priority ${priorityText(task.priority!)}`}>
              <PriorityMark value={task.priority!} />
            </span>
          )}
        </span>
      )}
      </span>
    </div>
  );
}

export type TaskTreeProps = {
  /** Top-level tasks, each with its `children`. */
  tasks: TaskItemData[];
  onToggle?: TaskItemProps["onToggle"];
  onOpen?: TaskItemProps["onOpen"];
  /** How many levels start open (default: all). */
  openDepth?: number;
  bare?: boolean;
  today?: Date;
  className?: string;
};

/** Tasks in a hierarchy: fold arrows, a guide line down each open branch, parents with their leaves' progress. One
 * task with no children is drawn as a single line, without the tree's arrow column. */
export function TaskTree({ tasks, onToggle, onOpen, openDepth = Infinity, bare, today, className }: TaskTreeProps) {
  const tree = tasks.some((t) => t.children?.length);
  return (
    <div role={tree ? "tree" : "list"} className={cn("flex min-w-0 flex-col", className)}>
      {tasks.map((t) => (
        <TaskBranch key={t.id} task={t} depth={0} tree={tree} onToggle={onToggle} onOpen={onOpen} openDepth={openDepth} bare={bare} today={today} />
      ))}
    </div>
  );
}

function TaskBranch({ task, depth, tree, openDepth, ...rest }: { task: TaskItemData; depth: number; tree: boolean; openDepth: number } & Pick<TaskTreeProps, "onToggle" | "onOpen" | "bare" | "today">) {
  const kids = task.children ?? [];
  const [open, setOpen] = useState(depth < openDepth);
  return (
    <div role={tree ? "treeitem" : "listitem"} aria-level={tree ? depth + 1 : undefined} aria-expanded={kids.length ? open : undefined}>
      <TaskItem task={task} inTree={tree} expanded={kids.length ? open : undefined} onExpandedChange={setOpen} {...rest} />
      {kids.length > 0 && open && (
        // the guide line runs under the fold arrow, the children sit one step in
        <div role="group" className="ml-[7.5px] border-l border-border pl-[14.5px]">
          {kids.map((k) => (
            <TaskBranch key={k.id} task={k} depth={depth + 1} tree={tree} openDepth={openDepth} {...rest} />
          ))}
        </div>
      )}
    </div>
  );
}
