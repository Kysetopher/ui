import type { ReactNode } from "react";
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
export function VersionChip({ version, className, children }: { version: BuildVersion; className?: string; children?: ReactNode }) {
  // a custom trigger (a dot, a shape) opens the same card
  return <ReferenceChip reference={versionReference(version)} showFavicon={false} className={className} dragRef={{ kind: "generation", id: String(version.number), title: `Version ${version.number}`, data: version }}>{children}</ReferenceChip>;
}

// ---- from the build service's record of system versions (`sysbuild generations --json`)

/** One system version as the build service records it. */
export type GenerationRecord = {
  number: number;
  date: string;
  version: string;
  current?: boolean;
  booted?: boolean;
  tasks?: readonly { id: string; title: string }[];
  manifest?: { system?: string; apps?: Record<string, string>; pins?: Record<string, { ui?: string; tokens?: string }> } | null;
};

const short = (sha?: string) => (sha ?? "").slice(0, 7);

/** What a version changed against the one before it: part keys ("system", "nixos", app keys) and library moves. */
export function generationChanges(g: GenerationRecord, prev?: GenerationRecord) {
  const changed: string[] = [];
  const bumps: Record<string, { ui: boolean; tokens: boolean }> = {};
  if (!prev) return { changed, bumps };
  if (g.version !== prev.version) changed.push("nixos");
  const a = g.manifest, b = prev.manifest;
  if (a && b) {
    if (a.system !== b.system) changed.push("system");
    for (const app of Object.keys(a.apps ?? {})) {
      if ((a.apps ?? {})[app] !== (b.apps ?? {})[app]) changed.push(app);
      const pa = a.pins?.[app], pb = b.pins?.[app];
      if (pa && pb) bumps[app] = { ui: short(pa.ui) !== short(pb.ui), tokens: short(pa.tokens) !== short(pb.tokens) };
    }
  }
  return { changed, bumps };
}

/** A recorded version as a BuildVersion (for VersionChip). `names` turns part keys into labels. */
export function generationVersion(g: GenerationRecord, prev?: GenerationRecord, extra: Partial<BuildVersion> = {}, names: Record<string, string> = {}): BuildVersion {
  const name = (k: string) => names[k] ?? (k === "system" ? "System config" : k === "nixos" ? "NixOS" : k);
  const { changed, bumps } = generationChanges(g, prev);
  const moves = Object.entries(bumps).flatMap(([app, b]) => [
    b.ui && `${name(app)} → ui ${short(g.manifest?.pins?.[app]?.ui)}`,
    b.tokens && `${name(app)} → tokens ${short(g.manifest?.pins?.[app]?.tokens)}`,
  ]).filter((x): x is string => !!x);
  const commits: Record<string, string> = {};
  if (g.manifest?.system) commits[name("system")] = short(g.manifest.system);
  for (const [k, v] of Object.entries(g.manifest?.apps ?? {})) commits[name(k)] = short(v);
  return {
    number: g.number,
    date: g.date,
    current: g.current,
    booted: g.booted,
    os: `NixOS ${g.version.split(".").slice(0, 3).join(".")}`,
    changed: changed.map(name),
    bumps: moves,
    tasks: g.tasks?.map((t) => t.title),
    commits: Object.keys(commits).length ? commits : undefined,
    ...extra,
  };
}
