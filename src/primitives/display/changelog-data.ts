// The newest changes to something (a project's public repos, a repo, an app): `changelog:<id>`. Plain data, JSON-safe.
// A site or app gathers them itself (GitHub, git log) and passes them on; the `changelog` kind of the ref system draws
// them: a chip, and a card listing the newest few.
import type { DragRef } from "../../lib/drag-ref";

export type ChangelogEntry = {
  /** What changed: the first line of a commit message. */
  subject: string;
  /** ISO time. */
  date: string;
  sha?: string;
  /** Which repo, when the log spans several. */
  repo?: string;
  /** Where to read it (the commit's page). */
  url?: string;
  /** Tags on this commit ("hull-0.1.0"): a release. */
  tags?: string[];
};

export type ChangelogData = {
  id: string;
  /** What the chip and card say ("Release notes"). */
  title: string;
  /** Newest first. The card shows the first `show` (default 5). */
  entries: ChangelogEntry[];
  show?: number;
  /** The full notes (a page). */
  href?: string;
};

/** "just now", "5 h ago", "yesterday", "3 days ago" (short, for a list). */
export function changelogAgo(iso: string, now = Date.now()): string {
  const h = (now - new Date(iso).getTime()) / 3_600_000;
  if (h < 1) return "just now";
  if (h < 24) return `${Math.round(h)} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : d < 60 ? `${d} days ago` : `${Math.round(d / 30)} months ago`;
}

/** The entries the card shows: newest first, at most `show`. */
export function changelogLatest(c: Pick<ChangelogData, "entries" | "show">): ChangelogEntry[] {
  return [...c.entries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, c.show ?? 5);
}

/** A changelog as a drag ref (`changelog:<id> "title"`). */
export function changelogRef(c: ChangelogData | { id: string; title: string }): DragRef {
  return "entries" in c ? { kind: "changelog", id: c.id, title: c.title, data: c } : { kind: "changelog", id: c.id, title: c.title };
}
