import { ReferenceChip, type ReferenceRecord, type ReferenceSection } from "./reference-chip";

/** One version of a system or app build: the number and what went into it. Every field but number and date optional. */
export type BuildVersion = {
  number: number;
  /** When it was built, as shown ("2026-12-14 12:23"). */
  date: string;
  current?: boolean;
  /** The one the machine started with. */
  booted?: boolean;
  /** Base OS version ("NixOS 26.11.937"). */
  os?: string;
  /** Why it was built. */
  why?: string;
  /** How it went for the thing asking ("done", "user check", "failed"). */
  result?: string;
  /** Parts that changed in it. */
  changed?: readonly string[];
  /** Library moves ("Planner → ui 599c5d9"). */
  bumps?: readonly string[];
  /** Work built into it (task titles). */
  tasks?: readonly string[];
  /** Part → commit it was built from. */
  commits?: Record<string, string>;
};

/** The reference card for a build: what the chip opens on hover. */
export function versionReference(v: BuildVersion): ReferenceRecord {
  const sections: ReferenceSection[] = [];
  if (v.why) sections.push({ title: "Built for", text: v.why });
  if (v.changed?.length) sections.push({ title: "Changed", items: v.changed });
  if (v.bumps?.length) sections.push({ title: "Library bumps", items: v.bumps });
  if (v.tasks?.length) sections.push({ title: "Tasks in it", text: v.tasks.join(" · ") });
  const state = [v.current && "running", v.booted && !v.current && "started at boot", v.result].filter(Boolean).join(" · ");
  return {
    title: `Version ${v.number}${state ? ` · ${state}` : ""}`,
    authors: [v.date, v.os].filter(Boolean).join(" · "),
    label: `Version ${v.number}`,
    icon: "layers",
    metadata: v.commits,
    sections,
  };
}

/** A build number as a chip; hovering it shows that version's card (when, why, what changed, the commits). */
export function VersionChip({ version, className }: { version: BuildVersion; className?: string }) {
  return <ReferenceChip reference={versionReference(version)} showFavicon={false} className={className} />;
}
