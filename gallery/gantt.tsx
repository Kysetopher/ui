import { entry, RegistryPage } from "./lib/registry";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { addDays, startOfDay } from "date-fns";
import "./gallery.css";
import { Gantt, GanttLegend, type GanttDependency, type GanttTask } from "../src/widgets/gantt";

// A small project around today: a summary with phases, a milestone, a critical chain, slack on the side work.
const d0 = startOfDay(new Date());
const at = (days: number, hours = 9) => new Date(d0.getTime() + days * 864e5 + hours * 36e5);

const tasks: GanttTask[] = [
  { id: "p", name: "Website relaunch" },
  { id: "a", parentId: "p", name: "Research", start: at(-3), end: at(-1, 17), done: true, percentDone: 1, critical: true },
  { id: "b", parentId: "p", name: "Design", start: at(0), end: at(3, 17), percentDone: 0.4, critical: true },
  { id: "c", parentId: "p", name: "Copy", start: at(0), end: at(2, 17), slackEnd: at(5, 17), percentDone: 0.2 },
  { id: "dev", parentId: "p", name: "Build" },
  { id: "d", parentId: "dev", name: "Frontend", start: at(4), end: at(10, 17), critical: true },
  { id: "e", parentId: "dev", name: "Content import", start: at(6), end: at(8, 17), slackEnd: at(10, 17) },
  { id: "f", parentId: "p", name: "Review", start: at(11), end: at(12, 17), critical: true },
  { id: "m", parentId: "p", name: "Launch", start: at(13), end: at(13), critical: true },
  { id: "x", name: "Holiday cover", start: addDays(d0, 16), end: addDays(d0, 22) },
];
const dependencies: GanttDependency[] = [
  { from: "a", to: "b" },
  { from: "a", to: "c" },
  { from: "b", to: "d" },
  { from: "c", to: "e" },
  { from: "d", to: "f" },
  { from: "e", to: "f" },
  { from: "f", to: "m" },
];

// what an agent might do, one step every few seconds (the planner streams the real ones from its transcript)
const STEPS: { kind: "tool" | "say" | "command"; text: string }[] = [
  { kind: "command", text: "planner show b" },
  { kind: "tool", text: "Reading src/pages/home.tsx" },
  { kind: "say", text: "The hero needs the new grid; changing the layout first" },
  { kind: "tool", text: "Editing src/pages/home.tsx" },
  { kind: "command", text: "npm run check" },
  { kind: "tool", text: "Searching for 'HeroBanner'" },
];
const BUILD = ["checking", "building", "building", "building", "building", "switching", "restarting", "verifying"] as const;

/** Ticks: the agent on "Design" takes a step, the build on "Frontend" moves on. */
function useLive(list: GanttTask[]): GanttTask[] {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 2500);
    return () => clearInterval(t);
  }, []);
  const since = useState(() => new Date(Date.now() - 4 * 6e4 - 12e3).toISOString())[0];
  const step = BUILD[tick % BUILD.length];
  const built = Math.min(120, (tick % BUILD.length) * 30);
  return list.map((t) =>
    t.done ? t
    : t.id === "b" ? { ...t, status: "in progress", working: true, run: { model: "claude-opus-5-5", account: "Main", surface: "thread", state: "working", since, session: "3f2a9c1e-7b40-4d2a-9a1e-0c5d8e6f1a22",
        activity: Array.from({ length: Math.min(tick + 1, 3) }, (_, i) => STEPS[(tick - Math.min(tick, 2) + i) % STEPS.length]) } }
    : t.id === "c" ? { ...t, status: "in progress", working: false, run: { model: "claude-sonnet-5-5", account: "Work", surface: "cli", state: "waiting", waitingFor: "approval", since, session: "c0f12cb7-5f86-4a91-af12-98d1906d31cd",
        activity: [{ kind: "say", text: "Draft is in docs/copy.md: which headline do you prefer?" }] } }
    : t.id === "d" ? { ...t, status: step, statusDetail: step === "building" ? `${built}/120 built` : null, run: { model: "claude-haiku-5-5", account: "Main", state: "idle" } }
    : t,
  );
}

function Demo() {
  const [clicked, setClicked] = useState<string | null>(null);
  const [list, setList] = useState(tasks);
  const live = useLive(list);
  return (
    <Gantt
      tasks={live}
      // pretend save: a moment's wait, then the task flips (its status icon is a checkbox)
      onStatusClick={async ({ task }) => {
        await new Promise((r) => setTimeout(r, 400));
        setList((l) => l.map((t) => (t.id === task.id ? { ...t, done: !t.done, percentDone: t.done ? t.percentDone : 1 } : t)));
      }}
      dependencies={dependencies}
      onTaskClick={(row) => setClicked(row.task.name)}
      columns={[
        { id: "done", header: "%", width: 32, align: "right", render: (r) => (r.hasChildren ? "" : `${Math.round((r.task.percentDone ?? 0) * 100)}`) },
        { id: "start", header: "Start", width: 56, align: "right", render: (r) => (r.start ? r.start.toLocaleDateString("en", { month: "short", day: "numeric" }) : "") },
        { id: "end", header: "Finish", width: 56, align: "right", render: (r) => (r.end ? r.end.toLocaleDateString("en", { month: "short", day: "numeric" }) : "") },
        { id: "days", header: "Days", width: 40, align: "right", render: (r) => (r.start && r.end ? String(Math.max(1, Math.round((r.end.getTime() - r.start.getTime()) / 864e5))) : "") },
      ]}
      toolbar={
        <>
          <h2 className="text-sm font-semibold">Gantt</h2>
          <GanttLegend items={[{ kind: "task", label: "task" }, { kind: "critical", label: "critical" }, { kind: "summary", label: "summary" }, { kind: "milestone", label: "milestone" }, { kind: "slack", label: "slack" }]} />
          {clicked && <span className="text-xs text-muted-foreground">clicked: {clicked}</span>}
        </>
      }
    />
  );
}

// The page, exported so the server-render check (scripts/check-ssr.mjs) can render it outside a browser.
entry({
  id: "gantt",
  page: "gantt",
  title: "Gantt",
  shows: ["Gantt", "GanttLegend"],
  demos: [{ state: "default", render: () => <Demo /> }],
});

export const GalleryPage = () => <RegistryPage page="gantt" bare className="contents" />;
if (typeof document !== "undefined") createRoot(document.getElementById("root")!).render(<GalleryPage />);
