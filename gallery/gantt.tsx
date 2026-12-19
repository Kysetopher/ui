import { createRoot } from "react-dom/client";
import { useState } from "react";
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

function Demo() {
  const [clicked, setClicked] = useState<string | null>(null);
  const [list, setList] = useState(tasks);
  return (
    <Gantt
      tasks={list}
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
export const GalleryPage = () => (
  <Demo />
);
if (typeof document !== "undefined") createRoot(document.getElementById("root")!).render(<GalleryPage />);
