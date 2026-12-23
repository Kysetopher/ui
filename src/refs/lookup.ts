// A ref's data from what its source gave: the records `ref show` (~/system/bin/ref) prints for a `kind:id`, mapped to the
// data each kind draws (TaskItemData, ModelData, BuildJob…). Plain module (no React): safe on a server.
//
//   <RefProvider resolve={refResolver((r) => call("ref_show", { ref: `${r.kind}:${r.id}` }))} onOpen={…}>
//
// `refResolver` takes the app's one way to run `ref show` (a Tauri command, a fetch) and gives the RefProvider's `resolve`.

import type { DragRef } from "../lib/drag-ref";
import type { EventItemData } from "../primitives/display/event-data";
import { modelFromSurface, type ModelData, type UsageSurfaceRecord } from "../primitives/display/model-data";
import type { SessionData } from "../primitives/display/session-data";
import type { TaskItemData } from "../primitives/display/task-data";
import { TASK_STATUSES, type TaskStatus } from "../primitives/display/task-status";
import { generationVersion, type BuildVersion, type GenerationRecord } from "../widgets/cards/version-chip";
import type { CommitInfo } from "../widgets/cards/commit-chip";
import { buildFromJob, type BuildJob, type FileRef, type MediaRef, type ServiceRef, type SysbuildJobRecord } from "./kinds";

/** What `ref show` prints: the thing's record as its source gives it, or null when it isn't found. */
export type RefLookup = { kind: string; id: string; title?: string | null; record: unknown | null };

type PlannerItem = {
  id: string; title: string; description?: string | null; done?: boolean; due?: string | null; priority?: number; assignee?: string | null;
  status?: string; start?: string | null; end?: string | null; allDay?: boolean; location?: string | null; reminders?: number[];
  repeat?: { freq: string; interval?: number; byDay?: string[]; until?: string | null; count?: number | null } | null;
  suspendedAt?: string | null; isTask?: boolean; children?: PlannerItem[];
  run?: TaskItemData["run"]; messages?: number; schedule?: { actualStart?: string | null } | null; build?: { status?: string } | null;
};

const DAYS: Record<string, string> = { MO: "mon", TU: "tue", WE: "wed", TH: "thu", FR: "fri", SA: "sat", SU: "sun" };
const UNIT: Record<string, string> = { daily: "day", weekly: "week", monthly: "month", yearly: "year" };

/** A repeat rule in words: "every 3 weeks on mon". */
function repeatText(r: NonNullable<PlannerItem["repeat"]>): string {
  const unit = UNIT[r.freq] ?? r.freq;
  const every = r.interval && r.interval > 1 ? `every ${r.interval} ${unit}s` : `every ${unit}`;
  return r.byDay?.length ? `${every} on ${r.byDay.map((d) => DAYS[d] ?? d).join(", ")}` : every;
}

function taskData(p: PlannerItem): TaskItemData {
  const status = TASK_STATUSES.includes(p.status as TaskStatus) ? (p.status as TaskStatus) : undefined;
  const done = !!p.done || p.status === "done";
  return {
    id: p.id,
    title: p.title,
    done,
    status,
    working: !done && !!p.schedule?.actualStart && !p.suspendedAt && !!p.assignee && p.assignee !== "owner",
    priority: p.priority,
    due: p.due,
    assignee: p.assignee,
    detail: p.description?.split("\n")[0]?.slice(0, 280) || null,
    run: p.run ?? null,
    messages: p.messages || undefined,
    children: p.children?.map(taskData),
  };
}

function eventData(p: PlannerItem): EventItemData {
  return {
    id: p.id,
    title: p.title,
    start: p.start ?? "",
    end: p.end,
    allDay: p.allDay,
    location: p.location,
    repeat: p.repeat ? repeatText(p.repeat) : null,
    reminders: p.reminders,
    detail: p.description,
  };
}

/** One record of a kind as the data that kind draws; null when it doesn't check out. */
export function refDataFromRecord(kind: string, record: unknown): unknown {
  if (!record) return null;
  switch (kind) {
    case "task":
      return taskData(record as PlannerItem);
    case "project": {
      const t = taskData(record as PlannerItem);
      return { ...t, rollup: t.children?.length ? { done: t.children.filter((c) => c.done).length, total: t.children.length } : undefined };
    }
    case "event":
      return eventData(record as PlannerItem);
    case "model":
      return modelFromSurface(record as UsageSurfaceRecord) satisfies ModelData;
    case "build":
      return buildFromJob(record as SysbuildJobRecord) satisfies BuildJob;
    case "generation": {
      const g = record as GenerationRecord;
      return generationVersion(g) satisfies BuildVersion;
    }
    case "commit":
      return record as CommitInfo;
    case "session": {
      // `sessions show --json` already gives SessionData's shape (plus kind / thread, which the card ignores)
      const x = record as SessionData & { tokens?: number | null };
      return { ...x, task: x.task ?? null } satisfies SessionData;
    }
    case "service": {
      const s = record as { name: string; scope?: "user" | "system"; description?: string; sub?: string; active?: string; since?: string; pid?: number; memory?: number };
      const state = s.active === "failed" ? "failed" : s.active === "activating" ? "starting" : s.active === "deactivating" ? "stopping" : s.sub === "running" ? "running" : "stopped";
      return { name: s.name, scope: s.scope, description: s.description, state, since: s.since, pid: s.pid, memory: s.memory } satisfies ServiceRef;
    }
    case "file":
    case "media": {
      const f = record as { path: string; folder?: boolean; size?: number | null; mime?: string | null };
      return kind === "media"
        ? ({ path: f.path, media: f.mime?.startsWith("video/") ? "video" : "image", size: f.size ?? undefined } satisfies MediaRef)
        : ({ path: f.path, kind: f.folder ? "folder" : "file", size: f.size ?? undefined } satisfies FileRef);
    }
    default:
      return record;
  }
}

/** The RefProvider's `resolve` from the app's way of running `ref show kind:id` (it may throw: no data then). */
export function refResolver(lookup: (ref: DragRef) => Promise<RefLookup | null>): (ref: DragRef) => Promise<unknown | null> {
  return async (ref) => {
    const found = await lookup(ref);
    return found?.record ? refDataFromRecord(ref.kind, found.record) : null;
  };
}
