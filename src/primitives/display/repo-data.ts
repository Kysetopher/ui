// A git checkout on this machine (the `repos` command): its branch, what isn't committed or pushed, its last commit.
// Plain data, JSON-safe: what `repos show --json` gives. The `repo` kind of the ref system draws it.
import type { DragRef } from "../../lib/drag-ref";

export type RepoCommit = { sha: string; subject: string; date: string };

export type RepoData = {
  /** Its folder name (the name a `commit:<repo>@<sha>` ref uses); `system` is ~/system. */
  id: string;
  title: string;
  /** Absolute path of the checkout. */
  path?: string;
  /** Where it lives: system | src | GitHub. */
  place?: string;
  /** null or left out: a detached HEAD. */
  branch?: string | null;
  /** The branch it tracks ("origin/main"); left out when none. */
  upstream?: string;
  /** Commits not pushed / not pulled, against the upstream as of the last fetch. */
  ahead?: number;
  behind?: number;
  /** Files changed or new, not committed. */
  changed?: number;
  last?: RepoCommit;
  /** Commits in the last 7 days. */
  week?: number;
  /** owner/name on GitHub. */
  remote?: string;
  /** Bytes of git history. */
  size?: number;
};

/** "3 uncommitted · 1 ahead" or "clean"; the sync part only when there is something to push or pull. */
export function repoStateText(r: Pick<RepoData, "changed" | "ahead" | "behind">): string {
  const bits = [r.changed ? `${r.changed} uncommitted` : "clean", r.ahead ? `${r.ahead} ahead` : null, r.behind ? `${r.behind} behind` : null];
  return bits.filter(Boolean).join(" · ");
}

/** The chip's dot: uncommitted or unpushed work warn, behind info, else none (a clean repo needs no mark). */
export function repoTone(r: Pick<RepoData, "changed" | "ahead" | "behind">): "warn" | "info" | null {
  return r.changed || r.ahead ? "warn" : r.behind ? "info" : null;
}

/** "2 days ago: fix the bar's clock" (the last commit, how long ago and its subject). */
export function repoLastText(r: Pick<RepoData, "last">, now = Date.now()): string | null {
  if (!r.last) return null;
  const days = Math.floor((now - new Date(r.last.date).getTime()) / 86_400_000);
  const ago = days <= 0 ? "today" : days === 1 ? "yesterday" : days < 60 ? `${days} days ago` : `${Math.round(days / 30)} months ago`;
  return `${ago}: ${r.last.subject}`;
}

/** A repo as a drag ref (`repo:<name> "<name>"`). */
export function repoRef(r: RepoData): DragRef {
  return { kind: "repo", id: r.id, title: r.title, data: r };
}
