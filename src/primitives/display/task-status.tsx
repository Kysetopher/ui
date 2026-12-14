import type { AnimatedIconName, IconName } from "../../lib/icons";
import { AnimatedIcon, Icon } from "./icon";

/**
 * A task's progress status: the work itself, then the steps of a system build of its changes (set by the build
 * service, sysbuild) and their results. One icon shows it; while a status is active the animated icon takes its place.
 */
export type TaskStatus =
  | "not started"
  | "in progress"
  | "paused"
  | "testing"
  | "queued"
  | "checking"
  | "building"
  | "fixing hashes"
  | "switching"
  | "restarting"
  | "verifying"
  | "rolling back"
  | "built"
  | "build failed"
  | "rolled back"
  | "user check"
  | "done";

type Look = { icon: IconName; animated?: AnimatedIconName; label: string };

const LOOKS: Record<TaskStatus, Look> = {
  "not started": { icon: "circle", label: "Not started" },
  // animated only while someone (an agent) is working on it right now: see `working`
  "in progress": { icon: "circle-play", animated: "svg-spinners:3-dots-bounce", label: "In progress" },
  paused: { icon: "circle-pause", label: "Paused" },
  // an agent is testing the work (always animated: it's happening now)
  testing: { icon: "circle-dashed", animated: "svg-spinners:dot-revolve", label: "Testing" },
  queued: { icon: "circle-dashed", label: "Build queued" },
  checking: { icon: "circle-dashed", animated: "svg-spinners:pulse-rings-2", label: "Checking before the build" },
  building: { icon: "circle-dashed", animated: "svg-spinners:bars-scale", label: "Building" },
  "fixing hashes": { icon: "circle-dashed", animated: "svg-spinners:wind-toy", label: "Fixing a dependency hash" },
  switching: { icon: "circle-dashed", animated: "svg-spinners:180-ring", label: "Switching to the new system" },
  restarting: { icon: "circle-dashed", animated: "svg-spinners:ring-resize", label: "Restarting what changed" },
  verifying: { icon: "circle-dashed", animated: "svg-spinners:pulse-2", label: "Checking the new system" },
  "rolling back": { icon: "circle-arrow-left", animated: "svg-spinners:180-ring", label: "Rolling back" },
  built: { icon: "circle-dot", label: "Built (the work goes on)" },
  "build failed": { icon: "circle-x", label: "Build failed" },
  "rolled back": { icon: "circle-arrow-left", label: "Rolled back" },
  // built and waiting for the owner to try it; their click checks it off
  "user check": { icon: "circle-user", label: "Waiting for you to check it" },
  done: { icon: "circle-check", label: "Done" },
};

/** Every status, in the order they happen. */
export const TASK_STATUSES = Object.keys(LOOKS) as TaskStatus[];

/** The build steps that are happening now (animated, and not to be checked off by a click). */
export function isBuildActive(status: TaskStatus | null | undefined): boolean {
  return !!status && ["queued", "checking", "building", "fixing hashes", "switching", "restarting", "verifying", "rolling back"].includes(status);
}

/** Whether clicking the icon should check the task off (or back on): not during a build or after a failure. */
export function canToggle(status: TaskStatus | null | undefined): boolean {
  return !status || ["not started", "in progress", "paused", "testing", "built", "user check", "done"].includes(status);
}

/** A readable status, with its detail ("Building 34/120 built"). */
export function taskStatusLabel(status: TaskStatus, detail?: string | null): string {
  return detail ? `${LOOKS[status].label}: ${detail}` : LOOKS[status].label;
}

export type TaskStatusIconProps = {
  status: TaskStatus;
  /** Detail for the label, e.g. Nix's "34/120 built" or the check that failed. */
  detail?: string | null;
  /** In progress with someone (an agent) working on it right now: animated. */
  working?: boolean;
  size?: "md" | "sm";
  className?: string;
};

/** The one icon for a task's status (Lucide when still, an animated icon while the status is active). Put
 * `taskStatusLabel(status, detail)` on the button around it as its title (tooltip). */
export function TaskStatusIcon({ status, detail, working, size = "sm", className }: TaskStatusIconProps) {
  const look = LOOKS[status] ?? LOOKS["not started"];
  const label = taskStatusLabel(status, detail);
  const animate = look.animated && (status === "in progress" ? working : true);
  return animate ? (
    <AnimatedIcon name={look.animated!} size={size} className={className} aria-label={label} />
  ) : (
    <Icon name={look.icon} size={size} className={className} aria-label={label} />
  );
}
