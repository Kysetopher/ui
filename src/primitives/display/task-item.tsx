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
import { isTaskLive, taskDueText, taskRef, taskRollup, taskStatusOf, type TaskItemData } from "./task-data";
import { TaskAgentChip, TaskRunPanel } from "./task-run";
import { dragRefProps, type DragRef } from "../../lib/drag-ref";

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

export type TaskWhoProps = { assignee: string; className?: string };

/** Who a task is for: a person icon and the name ("claude", "opencode:gemini…": cut short, whole on hover). */
export function TaskWho({ assignee, className }: TaskWhoProps) {
  return (
    <span className={cn("flex min-w-0 max-w-[9rem] items-center gap-1", className)} title={`For ${assignee}`}>
      <Icon name="user" size="sm" className="shrink-0" />
      <span className="truncate">{assignee}</span>
    </span>
  );
}

export type TaskItemProps = {
  task: TaskItemData;
  /** Check it off (or back on). Async: the checkbox waits until it settles, and goes back if it rejects. A status
   * that can't be checked off (a build running or failed) opens the task instead (`onOpen`). */
  onToggle?: (task: TaskItemData, done: boolean) => void | Promise<void>;
  /** Click on the title: open it (in the planner, say). */
  onOpen?: (task: TaskItemData) => void;
  /** In a tree: the fold arrow (undefined: a leaf, given a spacer when `inTree`). */
  expanded?: boolean;
  onExpandedChange?: (open: boolean) => void;
  inTree?: boolean;
  /** One line at the row's height (a table or the Gantt): the title cut with …, no line under it. */
  dense?: boolean;
  /** Hide the bits on the right (priority, due, who). */
  bare?: boolean;
  /** A parent's leaves, when its `children` aren't in the data (default: counted from them). */
  rollup?: { done: number; total: number } | null;
  /** A parent's mark in place of the plain progress ring (e.g. one with overdue / late sections). */
  parentMark?: ReactNode;
  /** A parent shows its `status` icon instead of the ring (a roll-up worth seeing: a build, a failure). */
  parentStatus?: boolean;
  /** The date "today" is (default: now). */
  today?: Date;
  /** Before the bits on the right (e.g. a button). */
  aside?: ReactNode;
  /** It can be dragged (default true) into an input bar, a terminal, another list: it carries `task:<id> "<title>"`
   * as text and the task as JSON (lib/drag-ref). */
  draggable?: boolean;
  /** What a drag carries instead of this one task (the whole selection, say). */
  dragRefs?: () => DragRef[];
  className?: string;
};

/** One task: status checkbox, title (struck through when done), a line under it, then who, due date and priority.
 * While it is live (`run` mid-turn or waiting, or a build step) a panel opens under the title: the model and account on
 * it with its latest steps streaming in, or the build's steps and bar (TaskRunPanel). A
 * task with children shows its leaves' progress as a ring and "done/total" instead of a checkbox (it is done when they
 * all are). Same size and line height as chat text, so it sits in a reply like a line of it; `dense` fits it in a
 * fixed-height row. Optimistic: a click shows the new state at once. */
export function TaskItem({ task, onToggle, onOpen, expanded, onExpandedChange, inTree, dense, bare, rollup, parentMark, parentStatus, today, aside, draggable = true, dragRefs, className }: TaskItemProps) {
  const [override, setOverride] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // new data for the task (the save landed, or it changed elsewhere): show that instead of the guess
  useEffect(() => setOverride(null), [task]);
  const done = override ?? !!(task.done || task.status === "done");
  const status: TaskStatus = override === null ? taskStatusOf(task) : override ? "done" : task.status && task.status !== "done" ? task.status : "not started";
  const roll = rollup !== undefined ? rollup : task.children?.length ? taskRollup(task) : null;
  const parent = !!roll;
  const toggle = onToggle
    ? async () => {
        if (!canToggle(status)) return onOpen?.(task);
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
  const due = task.due ? taskDueText(task.due, today ?? new Date()) : null;
  const titleClass = cn(parent && "font-medium", done && "text-muted-foreground line-through", dense ? "truncate" : "[overflow-wrap:anywhere]");
  const line = dense ? "flex h-full shrink-0 items-center" : ICON_LINE;
  // live (an agent on it, a build running): a panel under the title says who and what; otherwise the agent that last
  // ran it stands in for the assignee
  const live = !dense && isTaskLive({ run: task.run, status, done });
  const agent = !bare && !live && task.run ? task.run : null;
  const meta = !bare && (due || task.assignee || agent || (task.priority ?? 0) > 0);
  return (
    <div
      {...(draggable ? dragRefProps(dragRefs ?? (() => taskRef(task))) : {})}
      className={cn("group/task flex min-w-0 gap-2 text-sm", dense ? "h-full items-center" : "items-start leading-relaxed", className)}
    >
      {inTree &&
        (expanded === undefined ? (
          <span className="w-4 shrink-0" />
        ) : (
          <button
            type="button"
            className={cn(line, "w-4 justify-center text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none")}
            aria-label={expanded ? `Collapse ${task.title}` : `Expand ${task.title}`}
            onClick={() => onExpandedChange?.(!expanded)}
          >
            <Icon name={expanded ? "chevron-down" : "chevron-right"} size="sm" />
          </button>
        ))}
      <span className={line}>
        {parent && !(parentStatus && task.status) ? (
          parentMark ?? (
            <ProgressRing
              total={roll!.total}
              size={14}
              strokeWidth={2.5}
              trackColor="var(--color-border)"
              segments={[{ value: roll!.done, color: "var(--color-primary)" }]}
              title={`${roll!.done} of ${roll!.total} done`}
            />
          )
        ) : (
          <TaskStatusButton status={status} done={done} detail={task.statusDetail} working={task.working} name={task.title} onClick={parent ? undefined : toggle} busy={busy} />
        )}
      </span>
      {/* the bits on the right wrap under the title when the row is narrow (a chat column), never squeezing it */}
      <span className={cn("flex min-w-0 flex-1 gap-x-2.5", dense ? "items-center" : "flex-wrap items-start")}>
        <span className={cn("min-w-0 flex-1", dense ? "flex items-center" : "basis-40")}>
          {onOpen ? (
            <button
              type="button"
              onClick={() => onOpen(task)}
              className={cn("max-w-full text-left underline-offset-2 hover:underline active:opacity-70 active:transition-none", titleClass)}
            >
              {task.title}
            </button>
          ) : (
            <span className={titleClass}>{task.title}</span>
          )}
          {roll && (
            <span className="ml-2 shrink-0 text-xs tabular-nums text-muted-foreground" title={`${roll.done} of ${roll.total} done`}>
              {roll.done}/{roll.total}
            </span>
          )}
          {dense
            ? failed && <span className="ml-2 shrink-0 text-xs text-bad" title="Couldn't save that. Try again.">not saved</span>
            : (task.detail || failed) && (
                <span className={cn("block text-xs leading-snug [overflow-wrap:anywhere]", failed ? "text-bad" : "text-muted-foreground", done && !failed && "opacity-60")}>
                  {failed ? "Couldn't save that. Try again." : task.detail}
                </span>
              )}
          {!dense && (
            <span className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-out", live ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
              <span className="block min-h-0 overflow-hidden">
                {live && <TaskRunPanel run={task.run} status={status} statusDetail={task.statusDetail} task={task} className="mt-1 mb-0.5" />}
              </span>
            </span>
          )}
        </span>
        {(aside || meta) && (
          <span className={cn(line, "ml-auto gap-2.5 text-xs tabular-nums text-muted-foreground", done && "opacity-60")}>
            {aside}
            {agent ? <TaskAgentChip run={agent} task={task} /> : !bare && !live && task.assignee && <TaskWho assignee={task.assignee} />}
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
