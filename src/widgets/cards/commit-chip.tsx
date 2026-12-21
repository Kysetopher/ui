import type { ReactNode } from "react";
import { ReferenceChip, type ReferenceRecord } from "./reference-chip";
import type { DragRef } from "../../lib/drag-ref";

/** One commit: its id and what's known about it. */
export type CommitInfo = {
  sha: string;
  /** Where it lives ("ui", "~/system"). */
  repo?: string;
  subject?: string;
  /** ISO time. */
  date?: string;
  /** Its page (e.g. on GitHub). */
  href?: string;
};

const when = (iso?: string) => (iso ? new Date(iso).toLocaleString([], { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

/** A commit as a drag ref: `commit:<repo>@<sha>` ("system@15b3555"; a bare sha when the repo isn't known). */
export function commitRef(c: CommitInfo): DragRef {
  const repo = c.repo?.replace(/^~\//, "").replace(/\/+$/, "").split("/").pop();
  return { kind: "commit", id: repo ? `${repo}@${c.sha.slice(0, 7)}` : c.sha.slice(0, 7), title: c.subject, data: c };
}

/** The reference card for a commit: what its chip opens on hover. */
export function commitReference(c: CommitInfo): ReferenceRecord {
  const short = c.sha.slice(0, 7);
  return {
    title: c.subject || short,
    authors: [c.repo, when(c.date)].filter(Boolean).join(" · ") || "commit",
    label: <span className="font-mono">{short}</span>,
    icon: "git-commit-horizontal",
    href: c.href,
    metadata: { Commit: c.sha.length > 7 ? c.sha.slice(0, 12) : short, ...(c.repo ? { Repo: c.repo } : {}) },
  };
}

/** A commit id as a chip (short id); hovering it shows the commit: repo, message, when, and a link to it. */
export function CommitChip({ commit: c, className, children }: { commit: CommitInfo; className?: string; children?: ReactNode }) {
  return (
    <ReferenceChip showFavicon={false} className={className} reference={commitReference(c)} dragRef={commitRef(c)}>
      {/* a custom trigger (a dot, a shape) opens the same card */}
      {children}
    </ReferenceChip>
  );
}
