// The kinds of thing the desktop names by id (a task, an event, a model, a commit…) and how each is drawn: a chip
// inline (in a sentence, the message box, a cell), a small card on hovering the chip, and optionally a row (a list) and
// a card (an agent's reply). Every kind is also a drag ref (`kind:id "title"`, lib/drag-ref): RefChip draws any of
// them from just that. Plain module (no React state): an app adds its own kinds with `defineKind`.

import type { ComponentType, ReactNode } from "react";
import { registerRefKind, type DragRef } from "../lib/drag-ref";
import type { IconName } from "../lib/icons";
import { Icon } from "../primitives/display/icon";
import { TaskStatusIcon, taskStatusLabel } from "../primitives/display/task-status";
import { taskDueText, taskRunText, taskStatusOf, type TaskItemData } from "../primitives/display/task-data";
import { eventWhen, type EventItemData } from "../primitives/display/event-data";
import { priorityText } from "../primitives/display/priority";
import { ModelChip, ModelRow, windowText } from "../primitives/display/model-chip";
import { modelFromSurface, modelLabel, modelWhere, type ModelData } from "../primitives/display/model-data";
import { sessionLabel, sessionWhere, type SessionData } from "../primitives/display/session-data";
import { modelName } from "../primitives/display/task-data";
import type { MessageData } from "../primitives/display/message-data";
import { videoContents, videoFormat, videoRenderText, videoRenderTone, type VideoData } from "../primitives/display/video-data";
import { repoLastText, repoStateText, repoTone, type RepoData } from "../primitives/display/repo-data";
import { githubPushedText, githubUrl, type GithubRepoData } from "../primitives/display/github-data";
import { changelogAgo, changelogLatest, type ChangelogData } from "../primitives/display/changelog-data";
import { windowPlaceText, windowTitleText, type WindowData } from "../primitives/display/window-data";
import { jobRemoteText, jobStatusText, jobTone, jobWaiting, jobWhenText, type JobData } from "../primitives/display/job-data";
import { commitReference, type CommitInfo } from "../widgets/cards/commit-chip";
import { versionReference, type BuildVersion } from "../widgets/cards/version-chip";
import type { ReferenceRecord } from "../widgets/cards/reference-chip";
import { TaskItem } from "../primitives/display/task-item";
import { EventItem } from "../primitives/display/event-item";
import { StatusDot, type StatusDotTone } from "../primitives/display/status-dot";

/** What a kind's views get: its data (null when only the id and title are known) and the ref itself. */
export type KindViewProps<T> = { data: T | null; value: DragRef; className?: string };

export type KindDef<T = unknown> = {
  kind: string;
  /** The word for one ("task", "model"). */
  noun: string;
  icon: IconName;
  /** Its data from a ref (default: `ref.data`, trusted). Return null when it doesn't check out. */
  data?: (ref: DragRef) => T | null;
  /** The small card its chip shows on hover. */
  tip: (data: T | null, ref: DragRef) => ReferenceRecord;
  /** What its chip says (default: the icon and the title). */
  chip?: ComponentType<KindViewProps<T>>;
  /** In a list. */
  row?: ComponentType<{ data: T; value: DragRef; className?: string }>;
  /** Its hover card, drawn in place of the card made from `tip` (which still names it: a drag's title, a reply). */
  card?: ComponentType<KindViewProps<T>>;
};

const short = (id: string) => (/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id) ? id.slice(0, 8) : id);
const plain = (ref: DragRef, noun: string): Pick<ReferenceRecord, "title" | "authors"> => ({ title: ref.title || ref.id, authors: `${noun} ${short(ref.id)}` });
const meta = (o: Record<string, string | null | undefined | false>) => {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(o)) if (v) out[k] = v;
  return Object.keys(out).length ? out : undefined;
};

const Title = ({ children, struck }: { children: ReactNode; struck?: boolean }) => <span className={`truncate${struck ? " line-through opacity-70" : ""}`}>{children}</span>;

const task: KindDef<TaskItemData> = {
  kind: "task",
  noun: "task",
  icon: "circle",
  tip: (t, ref) => {
    if (!t) return { ...plain(ref, "task"), icon: "circle" };
    const status = taskStatusOf(t);
    const due = t.due ? taskDueText(t.due) : null;
    return {
      title: t.title,
      authors: [taskStatusLabel(status, t.statusDetail), due?.text, t.assignee && `for ${t.assignee}`].filter(Boolean).join(" · "),
      icon: "circle",
      note: t.detail ?? undefined,
      metadata: meta({ Task: short(t.id), Priority: (t.priority ?? 0) > 0 && priorityText(t.priority!), "On it": t.run && taskRunText(t.run), Messages: t.messages ? `${t.messages} waiting` : null }),
    };
  },
  chip: ({ data: t, value }) => (
    <>
      {t ? <TaskStatusIcon status={taskStatusOf(t)} detail={t.statusDetail} working={t.working} /> : <Icon name="circle" size="sm" />}
      <Title struck={!!t && (t.done || t.status === "done")}>{t?.title ?? value.title ?? short(value.id)}</Title>
    </>
  ),
  row: ({ data, className }) => <TaskItem task={data} draggable={false} className={className} />,
};

const event: KindDef<EventItemData> = {
  kind: "event",
  noun: "event",
  icon: "calendar",
  data: (ref) => {
    const d = ref.data as Partial<EventItemData> | undefined;
    return d && typeof d.start === "string" ? ({ id: ref.id, title: ref.title ?? ref.id, ...d } as EventItemData) : null;
  },
  tip: (e, ref) => {
    if (!e) return { ...plain(ref, "event"), icon: "calendar" };
    const w = eventWhen(e);
    return { title: e.title, authors: `${w.day} · ${w.range}`, icon: "calendar", note: e.detail ?? undefined, metadata: meta({ Where: e.location, Repeats: e.repeat }) };
  },
  chip: ({ data: e, value }) => (
    <>
      <Icon name="calendar" size="sm" />
      <Title struck={e?.removed}>{e?.title ?? value.title ?? short(value.id)}</Title>
      {e && <span className="shrink-0 text-muted-foreground">{eventWhen(e).day}</span>}
    </>
  ),
  row: ({ data, className }) => <EventItem event={data} draggable={false} className={className} />,
};

const model: KindDef<ModelData> = {
  kind: "model",
  noun: "model",
  icon: "bot",
  // its own data; else a usage surface read from the id ("claude:cli:main", "local:qwen3:8b"); else a model id
  data: (ref) => {
    if (ref.data) return ref.data as ModelData;
    const surface = /^(claude|local|groq|gemini|google|openrouter|cerebras|mistral):/.test(ref.id);
    return surface ? modelFromSurface({ surface: ref.id }) : { id: ref.id, name: ref.title && ref.title !== ref.id ? ref.title : undefined };
  },
  tip: (m, ref) => {
    if (!m) return { ...plain(ref, "model"), icon: "bot" };
    const id = m.model || m.id;
    return {
      title: modelLabel(m),
      authors: [modelWhere(m) || m.provider, m.available === false ? (m.until ? `free at ${new Date(m.until).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "no room") : null].filter(Boolean).join(" · ") || "model",
      icon: "bot",
      note: m.note ?? undefined,
      metadata: meta({ Model: id !== modelLabel(m) && id, Provider: m.provider, Left: m.left, Runs: m.local ? "on this machine" : null }),
      sections: m.windows?.length ? [{ title: "Allowance", items: m.windows.map(windowText) }] : undefined,
    };
  },
  chip: ({ data, value }) => <ModelChip compact model={data ?? { id: value.id }} />,
  row: ({ data, className }) => <ModelRow model={data} className={className} />,
};

const commit: KindDef<CommitInfo> = {
  kind: "commit",
  noun: "commit",
  icon: "git-commit-horizontal",
  // the id is "repo@sha" (or a bare sha)
  data: (ref) => {
    const [repo, sha] = ref.id.includes("@") ? ref.id.split("@") : [undefined, ref.id];
    return { sha, repo, subject: ref.title, ...(ref.data as Partial<CommitInfo> | undefined) };
  },
  tip: (c, ref) => commitReference(c ?? { sha: ref.id }),
  chip: ({ data: c, value }) => (
    <>
      <Icon name="git-commit-horizontal" size="sm" />
      <span className="font-mono">{(c?.sha ?? value.id).slice(0, 7)}</span>
      {c?.repo && <span className="text-muted-foreground">{c.repo}</span>}
    </>
  ),
};

const generation: KindDef<BuildVersion> = {
  kind: "generation",
  noun: "version",
  icon: "layers",
  data: (ref) => (ref.data as BuildVersion | undefined) ?? (/^\d+$/.test(ref.id) ? { number: Number(ref.id), date: "" } : null),
  tip: (v, ref) => (v ? versionReference(v) : { ...plain(ref, "version"), icon: "layers" }),
  chip: ({ value }) => (
    <>
      <Icon name="layers" size="sm" />
      <span className="tabular-nums">Version {value.id}</span>
    </>
  ),
};

/** A system build (the build service's job): what it does, how far it got, what came of it. */
export type BuildJob = { job: string; label?: string; state?: "queued" | "running" | "done" | "failed"; detail?: string | null; progress?: number | null; doneLabel?: string; generation?: number; startedAt?: string; finishedAt?: string };

/** A job as the build service records it (`sysbuild log --json`, Settings → System): {id, kind, state, requests, result, generation_after, step, detail, progress}. */
export type SysbuildJobRecord = { id: string; kind?: string; state?: string; requests?: { why?: string }[]; result?: string | null; generation_after?: number; step?: string | null; detail?: string | null; progress?: number | null };

/** A build service job as a build ref's data. */
export function buildFromJob(j: SysbuildJobRecord): BuildJob {
  const state = j.state === "done" || j.state === "failed" || j.state === "queued" ? j.state : j.state ? "running" : undefined;
  const gen = j.generation_after ?? (Number(j.result?.match(/generation (\d+)/)?.[1]) || undefined);
  return {
    job: j.id,
    label: j.requests?.find((q) => q.why)?.why ?? (j.kind ? `${j.kind[0].toUpperCase()}${j.kind.slice(1)}` : undefined),
    state,
    detail: [j.step, j.detail].filter(Boolean).join(": ") || null,
    progress: j.progress,
    doneLabel: j.result ?? undefined,
    generation: gen,
  };
}

const build: KindDef<BuildJob> = {
  kind: "build",
  noun: "build",
  icon: "hammer",
  data: (ref) => {
    const d = ref.data as (Partial<BuildJob> & Partial<SysbuildJobRecord>) | undefined;
    return d && "requests" in d ? buildFromJob({ ...d, id: ref.id } as SysbuildJobRecord) : { job: ref.id, label: ref.title, ...d };
  },
  tip: (b, ref) => ({
    title: b?.label || ref.title || `Build ${ref.id}`,
    authors: [b?.state, b?.state === "running" ? b.detail : b?.doneLabel].filter(Boolean).join(" · ") || `build ${ref.id}`,
    icon: "hammer",
    metadata: meta({ Job: ref.id, Version: b?.generation ? String(b.generation) : null, Started: b?.startedAt && new Date(b.startedAt).toLocaleString() }),
  }),
  chip: ({ data: b, value }) => (
    <>
      <Icon name="hammer" size="sm" />
      <Title>{b?.label || value.title || value.id}</Title>
      {b?.state === "running" && typeof b.progress === "number" ? (
        <span className="h-1 w-8 shrink-0 overflow-hidden rounded-full bg-border" title={b.detail ?? undefined}>
          <span className="block h-full bg-foreground transition-[width]" style={{ width: `${Math.round(b.progress * 100)}%` }} />
        </span>
      ) : b?.state && b.state !== "done" && <span className={b.state === "failed" ? "shrink-0 text-bad" : "shrink-0 text-muted-foreground"}>{b.state}</span>}
    </>
  ),
};

const sizeText = (n: number) => {
  const u = ["B", "K", "M", "G", "T"];
  let i = 0;
  let v = n;
  while (v >= 1000 && i < u.length - 1) (v /= 1024), i++;
  return `${v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)}${u[i]}`;
};
const baseName = (p: string) => p.replace(/\/+$/, "").split("/").pop() || p;
const folderOf = (p: string) => p.replace(/\/+$/, "").split("/").slice(0, -1).join("/").replace(/^\/home\/[^/]+/, "~") || "/";

/** A file or folder, by its path (the ref's id). Its drag also carries the file itself (text/uri-list). */
export type FileRef = { path: string; kind?: "file" | "folder"; size?: number; trashed?: boolean };

const file: KindDef<FileRef> = {
  kind: "file",
  noun: "file",
  icon: "file",
  data: (ref) => ({ path: ref.id, ...(ref.data as Partial<FileRef> | undefined) }),
  tip: (f, ref) => {
    const path = f?.path ?? ref.id;
    return { title: baseName(path), authors: folderOf(path), icon: f?.kind === "folder" ? "folder" : "file", metadata: meta({ Size: f?.size !== undefined && sizeText(f.size), State: f?.trashed && "in the trash" }) };
  },
  chip: ({ data: f, value }) => (
    <>
      <Icon name={f?.kind === "folder" ? "folder" : "file"} size="sm" />
      <Title struck={f?.trashed}>{value.title || baseName(f?.path ?? value.id)}</Title>
    </>
  ),
};

/** A screenshot or a recording, by its path: a thumbnail in its chip and a bigger one on hover. */
export type MediaRef = { path?: string; media?: "image" | "video"; thumb?: string; width?: number; height?: number; size?: number; seconds?: number; of?: string; state?: "recording" | "done" };

const media: KindDef<MediaRef> = {
  kind: "media",
  noun: "picture",
  icon: "image",
  data: (ref) => ({ path: ref.id, ...(ref.data as Partial<MediaRef> | undefined) }),
  tip: (m, ref) => {
    const path = m?.path ?? ref.id;
    const dims = m?.width && m.height ? `${m.width}×${m.height}` : null;
    return {
      title: baseName(path),
      authors: [m?.media === "video" ? "recording" : "screenshot", m?.of].filter(Boolean).join(" of ") + (m?.state === "recording" ? " · recording now" : ""),
      icon: m?.media === "video" ? "video" : "image",
      photo: m?.thumb ? { src: m.thumb, alt: baseName(path) } : undefined,
      metadata: meta({ Size: [dims, m?.size !== undefined && sizeText(m.size)].filter(Boolean).join(" · "), Length: m?.seconds !== undefined && `${Math.round(m.seconds)} s`, Folder: folderOf(path) }),
    };
  },
  chip: ({ data: m, value }) => (
    <>
      {m?.thumb ? <img src={m.thumb} alt="" className="h-4 w-6 shrink-0 rounded-[2px] object-cover" /> : <Icon name={m?.media === "video" ? "video" : "image"} size="sm" />}
      <Title>{value.title || baseName(m?.path ?? value.id)}</Title>
    </>
  ),
};

/** A service (a systemd unit) by its name without .service: `service:agentd`. */
export type ServiceRef = { name: string; scope?: "user" | "system"; description?: string; state?: "running" | "stopped" | "failed" | "starting" | "stopping"; since?: string; pid?: number; memory?: number };

const SERVICE_TONE: Record<string, StatusDotTone> = { running: "good", failed: "bad", starting: "warn", stopping: "warn", stopped: "neutral" };

const service: KindDef<ServiceRef> = {
  kind: "service",
  noun: "service",
  icon: "server",
  data: (ref) => ({ name: ref.id, ...(ref.data as Partial<ServiceRef> | undefined) }),
  tip: (v, ref) => ({
    title: v?.name ?? ref.id,
    authors: [v?.state, v?.since && `since ${new Date(v.since).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`].filter(Boolean).join(" · ") || "service",
    icon: "server",
    note: v?.description,
    metadata: meta({ Scope: v?.scope === "user" ? "yours (user)" : v?.scope && "system", PID: v?.pid ? String(v.pid) : null, Memory: v?.memory !== undefined && sizeText(v.memory) }),
  }),
  chip: ({ data: v, value }) => (
    <>
      {v?.state ? <StatusDot tone={SERVICE_TONE[v.state] ?? "neutral"} label={v.state} pulse={v.state === "starting"} /> : <Icon name="server" size="sm" />}
      <span className="truncate font-mono text-[0.95em]">{v?.name ?? value.id}</span>
    </>
  ),
};

/** A planner project: a task with tasks under it (TaskItemData with children, or a done/total rollup). */
const project: KindDef<TaskItemData & { rollup?: { done: number; total: number } }> = {
  kind: "project",
  noun: "project",
  icon: "folder",
  tip: (p, ref) => {
    if (!p) return { ...plain(ref, "project"), icon: "folder" };
    const roll = p.rollup ?? (p.children?.length ? { done: p.children.filter((c) => c.done || c.status === "done").length, total: p.children.length } : null);
    return { title: p.title, authors: roll ? `${roll.done} of ${roll.total} done` : "project", icon: "folder", note: p.detail ?? undefined, metadata: meta({ Project: short(p.id), Due: p.due && taskDueText(p.due).text }) };
  },
  chip: ({ data: p, value }) => (
    <>
      <Icon name="folder" size="sm" />
      <Title>{p?.title ?? value.title ?? short(value.id)}</Title>
    </>
  ),
  row: ({ data, className }) => <TaskItem task={data} rollup={data.rollup} draggable={false} className={className} />,
};

const SESSION_TONE: Record<string, StatusDotTone> = { working: "good", waiting: "warn", idle: "neutral" };

/** A session (a Claude Code session, the thread, an agent conversation): `session:<id>`. In a terminal,
 *  `claude --resume <id>` picks a Claude one up; an agent reads its transcript. */
const session: KindDef<SessionData> = {
  kind: "session",
  noun: "session",
  icon: "message-square",
  data: (ref) => (ref.data ? { id: ref.id, ...(ref.data as Partial<SessionData>) } : null),
  tip: (x, ref) => {
    if (!x) return { ...plain(ref, "session"), icon: "message-square" };
    return {
      title: sessionLabel(x),
      authors: [modelName(x.model), x.account, sessionWhere(x)].filter(Boolean).join(" · ") || "session",
      icon: "message-square",
      metadata: meta({ State: x.state === "waiting" ? (x.waitingFor === "approval" ? "waiting for your OK" : "waiting for you") : x.state,
                       Session: short(x.id), Task: x.task && short(x.task), Since: x.since && new Date(x.since).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }), Tokens: x.tokens ? `${Math.round(x.tokens / 1000)}k` : null, Messages: x.waiting ? `${x.waiting} waiting` : null }),
      sections: x.activity?.length ? [{ title: "Latest", text: x.activity.slice(-3).map((a) => a.text).join(" · ") }] : undefined,
    };
  },
  chip: ({ data: x, value }) => (
    <>
      {x?.state ? <StatusDot tone={SESSION_TONE[x.state] ?? "neutral"} label={x.state} pulse={x.state === "working"} /> : <Icon name="message-square" size="sm" />}
      <Title>{x ? sessionLabel(x) : (value.title ?? short(value.id))}</Title>
      {x?.model && x.title && <span className="shrink-0 text-muted-foreground">{modelName(x.model)}</span>}
      {!!x?.waiting && <span className="shrink-0 text-muted-foreground">{x.waiting} waiting</span>}
    </>
  ),
};

const MESSAGE_TONE: Record<string, StatusDotTone> = { queued: "warn", held: "warn", delivered: "good", failed: "bad" };

/** A message in the inbox (`message` command): `message:<id>`. Waits (queued: its thread is mid-turn; held: no way in
 *  yet) or is delivered; the card says how. In a terminal, `message show <id>`. */
const message: KindDef<MessageData> = {
  kind: "message",
  noun: "message",
  icon: "send",
  data: (ref) => (ref.data && typeof (ref.data as Partial<MessageData>).text === "string" ? ({ id: ref.id, ...(ref.data as Partial<MessageData>) } as MessageData) : null),
  tip: (m, ref) => {
    if (!m) return { ...plain(ref, "message"), icon: "send" };
    return {
      title: m.text,
      authors: `${m.from} → ${m.to} · ${m.state}`,
      icon: "send",
      note: m.state === "delivered" ? (m.how ?? undefined) : (m.note ?? undefined),
      metadata: meta({ Message: m.id, Sent: m.at && new Date(m.at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) }),
    };
  },
  chip: ({ data: m, value }) => (
    <>
      {m ? <StatusDot tone={MESSAGE_TONE[m.state] ?? "neutral"} label={m.state} /> : <Icon name="send" size="sm" />}
      <Title>{m?.text ?? value.title ?? short(value.id)}</Title>
      {m && <span className="shrink-0 text-muted-foreground">{m.to}</span>}
    </>
  ),
};

// kinds with no views of their own yet: an icon, the title, and the id on hover
/** A Studio project (`studio` command): `video:<id>`. One edit of a song: its format, the song, its clips; a render
 *  going on shows as a dot. Opens in Studio at that project; in a terminal, `studio show <id>`. */
const video: KindDef<VideoData> = {
  kind: "video",
  noun: "video",
  icon: "film",
  data: (ref) => (ref.data && typeof (ref.data as Partial<VideoData>).title === "string" ? ({ id: ref.id, ...(ref.data as Partial<VideoData>) } as VideoData) : null),
  tip: (v, ref) => {
    if (!v) return { ...plain(ref, "video"), icon: "film" };
    const r = v.render;
    const when = (iso?: string) => iso && new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    return {
      title: v.title,
      authors: [videoFormat(v), videoContents(v)].filter(Boolean).join(" · ") || "video",
      icon: "film",
      note: r?.stale ? "The project changed after its last render: render it again for an up-to-date file." : undefined,
      metadata: meta({
        Video: v.id,
        Length: v.beats ? `${Math.round(v.beats)} beats` : null,
        Tracks: v.tracks != null && String(v.tracks),
        Notes: v.notes ? `${v.notes} open` : null,
        Render: videoRenderText(r),
        Rendered: r?.status === "done" && when(r.at),
        Changed: when(v.updated),
      }),
    };
  },
  chip: ({ data: v, value }) => (
    <>
      {videoRenderTone(v?.render) ? <StatusDot tone={videoRenderTone(v?.render)!} label={videoRenderText(v?.render)!} pulse={v?.render?.status === "running"} /> : <Icon name="film" size="sm" />}
      <Title>{v?.title ?? value.title ?? value.id}</Title>
      {v?.aspect && <span className="shrink-0 text-muted-foreground">{v.aspect}</span>}
    </>
  ),
};

/** A git checkout (`repos` command): `repo:<folder name>`. Its branch, what isn't committed or pushed (a dot), its last
 *  commit. Opens its folder in the file manager; in a terminal, `repos show <name>`. */
const repo: KindDef<RepoData> = {
  kind: "repo",
  noun: "repo",
  icon: "folder-git",
  data: (ref) => (ref.data && typeof (ref.data as Partial<RepoData>).title === "string" ? ({ id: ref.id, ...(ref.data as Partial<RepoData>) } as RepoData) : null),
  tip: (r, ref) => {
    if (!r) return { ...plain(ref, "repo"), icon: "folder-git" };
    return {
      title: r.title,
      authors: [r.branch ?? "detached", repoStateText(r)].join(" · "),
      icon: "folder-git",
      note: r.ahead ? "It has commits that aren't pushed." : undefined,
      metadata: meta({
        Folder: r.path?.replace(/^\/home\/[^/]+/, "~"),
        GitHub: r.remote,
        Tracks: r.upstream ?? (r.branch ? "nothing (not pushed anywhere)" : null),
        "Last commit": repoLastText(r),
        "This week": r.week ? `${r.week} commit${r.week === 1 ? "" : "s"}` : null,
        Size: r.size ? sizeText(r.size) : null,
      }),
    };
  },
  chip: ({ data: r, value }) => (
    <>
      {r && repoTone(r) ? <StatusDot tone={repoTone(r)!} label={repoStateText(r)} /> : <Icon name="folder-git" size="sm" />}
      <Title>{r?.title ?? value.title ?? value.id}</Title>
      {r?.branch && r.branch !== "main" && r.branch !== "master" && <span className="shrink-0 text-muted-foreground">{r.branch}</span>}
    </>
  ),
};

/** A public repository on GitHub: `github:owner/name`. Its name, licence and newest tag on the chip; its description,
 *  last push and stars in the card. Opens its page (an app's RefProvider decides; a page without one links it). Data
 *  from `githubRepoFromApi` (what GitHub answers anyone, no sign-in). */
const github: KindDef<GithubRepoData> = {
  kind: "github",
  noun: "repository",
  icon: "github",
  data: (ref) => (ref.data && typeof (ref.data as Partial<GithubRepoData>).name === "string" ? ({ ...(ref.data as GithubRepoData), id: ref.id }) : null),
  tip: (r, ref) => {
    if (!r) return { title: ref.id, authors: "repository on GitHub", icon: "github", href: githubUrl(ref.id) };
    return {
      title: r.id,
      authors: [r.license ? `${r.license} licence` : "no licence named", githubPushedText(r)].filter(Boolean).join(" · "),
      icon: "github",
      href: githubUrl(r.id),
      note: r.description,
      metadata: meta({
        "Newest tag": r.tag,
        Branch: r.branch,
        Stars: r.stars ? String(r.stars) : null,
        Archived: r.archived && "yes: read only",
      }),
    };
  },
  chip: ({ data: r, value }) => (
    <>
      <Icon name="github" size="sm" />
      <Title>{value.title ?? r?.id ?? value.id}</Title>
      {r?.license && <span className="shrink-0 text-muted-foreground">{r.license}</span>}
      {r?.tag && <span className="shrink-0 font-mono text-muted-foreground">{r.tag}</span>}
    </>
  ),
};

/** The newest changes to something: `changelog:<id>` (a site's release notes, a repo's log). The chip says its title;
 *  the card lists the newest few (repo, subject, how long ago), each linking to its commit. Opens its full notes. */
const changelog: KindDef<ChangelogData> = {
  kind: "changelog",
  noun: "release notes",
  icon: "scroll-text",
  data: (ref) => (ref.data && Array.isArray((ref.data as Partial<ChangelogData>).entries) ? ({ ...(ref.data as ChangelogData), id: ref.id }) : null),
  tip: (c, ref) => {
    const latest = c ? changelogLatest(c) : [];
    return {
      title: c?.title ?? ref.title ?? ref.id,
      authors: latest.length ? `newest ${latest.length} · last ${changelogAgo(latest[0].date)}` : c ? "no changes yet" : "reading the newest changes…",
      icon: "scroll-text",
      href: c?.href,
    };
  },
  // just the changes: no header (the button it hangs off already says what it is)
  card: ({ data: c }) => {
    const latest = c ? changelogLatest(c) : [];
    if (!latest.length) return <p className="p-3 text-xs text-muted-foreground">{c ? "No changes yet." : "Reading the newest changes…"}</p>;
    return (
      <ul className="divide-y divide-border text-xs">
        {latest.map((e, i) => (
          <li key={e.sha ?? i}>
            <a href={e.url} className="block min-w-0 px-3 py-2 hover:bg-accent">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="min-w-0 flex-1 truncate text-foreground">{e.subject}</span>
                {e.tags?.map((t) => (
                  <span key={t} className="flex shrink-0 items-center gap-1 border border-border px-1 font-mono text-foreground">
                    <Icon name="tag" size="sm" />
                    {t}
                  </span>
                ))}
              </span>
              <span className="block truncate font-mono text-muted-foreground">{[e.repo, e.sha?.slice(0, 7), changelogAgo(e.date)].filter(Boolean).join(" · ")}</span>
            </a>
          </li>
        ))}
      </ul>
    );
  },
};

/** An open window (`ui-window list`): `window:0x<address>`. Its app, title, workspace and tab strip; clicking brings it to
 *  the front (`ref open` → `ui-window focus`). Lives only while the window does: a closed one's ref finds nothing. */
const windowKind: KindDef<WindowData> = {
  kind: "window",
  noun: "window",
  icon: "app-window",
  data: (ref) => (ref.data && typeof (ref.data as Partial<WindowData>).app === "string" ? ({ address: ref.id, title: "", ...(ref.data as Partial<WindowData>) } as WindowData) : null),
  tip: (w, ref) => {
    if (!w) return { ...plain(ref, "window"), icon: "app-window" };
    return {
      title: windowTitleText(w) ?? w.app,
      authors: [w.app, windowPlaceText(w)].filter(Boolean).join(" · "),
      icon: "app-window",
      note: w.workspace?.startsWith("special:") ? "On a hidden workspace: opening it brings that workspace up." : undefined,
      metadata: meta({ App: w.app, Class: w.class && w.class !== w.app ? w.class : null, Workspace: w.workspace, Address: w.address }),
    };
  },
  chip: ({ data: w, value }) => (
    <>
      <Icon name="app-window" size="sm" />
      <Title>{w ? w.app : value.title ?? value.id}</Title>
      {w && windowTitleText(w) && <span className="min-w-0 truncate text-muted-foreground">{windowTitleText(w)}</span>}
    </>
  ),
};

/** A lead or application in the job search (`jobsearch`): `job:<lead id> "Company — Title"`. Where it stands, its fit,
 *  when it was applied to, what waits; clicking opens the posting (`ref open` → `jobsearch open`). */
const job: KindDef<JobData> = {
  kind: "job",
  noun: "job",
  icon: "briefcase",
  data: (ref) => (ref.data && typeof (ref.data as Partial<JobData>).status === "string" ? ({ id: ref.id, title: "", company: "", ...(ref.data as Partial<JobData>) } as JobData) : null),
  tip: (j, ref) => {
    if (!j) return { ...plain(ref, "job"), icon: "briefcase" };
    return {
      title: j.title || ref.title || ref.id,
      authors: [j.company, jobStatusText(j)].filter(Boolean).join(" · "),
      icon: "briefcase",
      note: jobWaiting(j) ? `Next: ${j.nextAction}` : undefined,
      metadata: meta({
        Fit: j.fit !== undefined ? `${j.fit}${j.fitBand ? ` (${j.fitBand})` : ""}` : null,
        When: jobWhenText(j),
        "Apply by": j.group !== "history" ? j.applyBy : null,
        Remote: jobRemoteText(j),
        Where: j.locations?.join(", "),
        Pay: j.salary,
      }),
    };
  },
  chip: ({ data: j, value }) => (
    <>
      {j && jobTone(j) ? <StatusDot tone={jobTone(j)!} label={jobStatusText(j)} /> : <Icon name="briefcase" size="sm" />}
      <Title>{j ? j.company || j.title : value.title ?? value.id}</Title>
      {j?.company && j.title && <span className="min-w-0 truncate text-muted-foreground">{j.title}</span>}
    </>
  ),
};

const simple = (kind: string, noun: string, icon: IconName): KindDef => ({ kind, noun, icon, tip: (_d, ref) => ({ ...plain(ref, noun), icon }) });

const registry = new Map<string, KindDef<any>>( // eslint-disable-line @typescript-eslint/no-explicit-any
  [task, project, event, model, commit, generation, build, file, media, service, session, message, video, repo, github, changelog, windowKind, job].map((k) => [k.kind, k as KindDef<any>]), // eslint-disable-line @typescript-eslint/no-explicit-any
);

/** Add a kind (or replace a built-in one's views): its refs parse, drag and draw everywhere from then on. */
export function defineKind<T>(def: KindDef<T>) {
  registerRefKind(def.kind);
  registry.set(def.kind, def as KindDef<unknown>);
}

/** A kind's definition; an unknown one gets a plain chip (a link icon, the title). */
export function kindOf(kind: string): KindDef<unknown> {
  return registry.get(kind) ?? (simple(kind, kind, "link") as KindDef<unknown>);
}

/** A ref's data as its kind reads it (null: only the id and title are known). */
export function refData(ref: DragRef): unknown {
  const def = kindOf(ref.kind);
  return def.data ? def.data(ref) : (ref.data ?? null);
}

