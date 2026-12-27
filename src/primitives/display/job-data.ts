// A lead or application in a job search (the `jobsearch` command, reading the Job Search app): the posting, where it
// stands, how well it fits. Plain data, JSON-safe: one row of `jobsearch ls --json`. The `job` kind of the ref system draws it.
import type { DragRef } from "../../lib/drag-ref";

export type JobData = {
  /** The app's lead id ("dexian/neer-1019907-21674-qa-engineer"): the ref's id. */
  id: string;
  title: string;
  company: string;
  /** The pipeline state, maybe with a reason after a dash ("closed - posting gone, not applied"). */
  status: string;
  /** discovery (found, not approved) | active (being worked on) | history (applied, rejected, closed). */
  group?: "discovery" | "active" | "history";
  /** 0–100. */
  fit?: number;
  /** strong | ok | weak … */
  fitBand?: string;
  salary?: string;
  /** remote | hybrid | onsite | unstated. */
  remote?: string;
  /** For a remote role: us | global | region. */
  remoteScope?: string;
  locations?: string[];
  /** ISO dates. */
  dateFound?: string;
  dateApplied?: string;
  /** A posted application deadline. */
  applyBy?: string;
  /** What waits on the owner, or "none - …" once it's done. */
  nextAction?: string;
  /** The posting. */
  url?: string;
};

/** The status's first words, without the reason ("closed - posting gone" → "closed"). */
export function jobStatusText(j: Pick<JobData, "status">): string {
  return j.status.split(" - ")[0].trim();
}

/** The chip's dot: interview good, rejected/closed/dead muted, active work warn, else none. */
export function jobTone(j: Pick<JobData, "status" | "group">): "good" | "warn" | "bad" | "neutral" | null {
  const s = jobStatusText(j).toLowerCase();
  if (s.startsWith("interview")) return "good";
  if (s.startsWith("rejected")) return "bad";
  if (j.group === "active") return "warn";
  if (s.startsWith("submitted") || s.startsWith("applied")) return "neutral";
  return null;
}

/** "applied 4 days ago" (else when it was found), from the ISO dates. */
export function jobWhenText(j: Pick<JobData, "dateApplied" | "dateFound">, now = Date.now()): string | null {
  const d = j.dateApplied || j.dateFound;
  if (!d) return null;
  const days = Math.floor((now - new Date(`${d.slice(0, 10)}T12:00:00`).getTime()) / 86_400_000);
  const ago = days <= 0 ? "today" : days === 1 ? "yesterday" : days < 60 ? `${days} days ago` : `${Math.round(days / 30)} months ago`;
  return `${j.dateApplied ? "applied" : "found"} ${ago}`;
}

/** "remote (US)", "hybrid", or null when unstated. */
export function jobRemoteText(j: Pick<JobData, "remote" | "remoteScope">): string | null {
  if (!j.remote || j.remote === "unstated") return null;
  return j.remoteScope ? `${j.remote} (${j.remoteScope === "us" ? "US" : j.remoteScope})` : j.remote;
}

/** Whether its next action still waits on the owner (anything but "none - …"). */
export function jobWaiting(j: Pick<JobData, "nextAction">): boolean {
  return !!j.nextAction && !/^\s*none\b/i.test(j.nextAction);
}

/** A job as a drag ref (`job:<id> "Company — Title"`). */
export function jobRef(j: JobData): DragRef {
  return { kind: "job", id: j.id, title: [j.company, j.title].filter(Boolean).join(" — ") || j.id, data: j };
}
