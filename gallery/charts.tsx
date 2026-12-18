import { createRoot } from "react-dom/client";
import type { ReactNode } from "react";
import "./gallery.css";
import { AreaChart, BarChart, CycleChart, ForecastCone, Heatmap, MechanismFlowGraph, PieChart, RadarChart, RingGauge, StackedAreaChart, TimelineGraph } from "../src/charts";

const d = (m: number, day = 1) => new Date(2026, m, day);
const Card = ({ title, children, wide }: { title: string; children: ReactNode; wide?: boolean }) => (
  <section className={"border border-border bg-card p-4" + (wide ? " md:col-span-2" : "")}>
    <h2 className="mb-3 text-xs uppercase tracking-wide text-muted-foreground">{title}</h2>
    {children}
  </section>
);

// The page, exported so the server-render check (scripts/check-ssr.mjs) can render it outside a browser.
export const GalleryPage = () => (
  <div className="mx-auto grid max-w-6xl gap-4 p-6 md:grid-cols-2">
    <Card title="AreaChart">
      <AreaChart height={220} yLabel="Visits" showPoints data={[3, 5, 4, 8, 7, 11, 9, 14].map((y, i) => ({ x: d(i), y }))} />
    </Card>
    <Card title="AreaChart (variant: line)">
      <AreaChart height={220} variant="line" yLabel="Visits" data={[3, 5, 4, 8, 7, 11, 9, 14].map((y, i) => ({ x: d(i), y }))} />
    </Card>
    <Card title="AreaChart (several series)">
      <AreaChart height={220} variant="line" yLabel="Requests" series={[
        { id: "web", label: "Web", data: [3, 5, 4, 8, 7, 11, 9, 14].map((y, i) => ({ x: d(i), y })) },
        { id: "api", label: "API", data: [6, 4, 7, 5, 9, 8, 12, 10].map((y, i) => ({ x: d(i), y })) },
        { id: "mobile", label: "Mobile", data: [1, 2, 2, 4, 3, 6, 5, 7].map((y, i) => ({ x: d(i), y })) },
      ]} />
    </Card>
    <Card title="BarChart (stacked)">
      <BarChart height={220} stacked categoryKey="name" valueKey="v" groupKey="g" data={["Mon", "Tue", "Wed", "Thu"].flatMap((name, i) => ["Direct", "Search", "Social"].map((g, j) => ({ name, g, v: 4 + ((i * 3 + j * 5) % 9) })))} />
    </Card>
    <Card title="BarChart (composition: stacked, horizontal, no axes)">
      <BarChart height={28} stacked horizontal showAxes={false} legend categoryKey="all" valueKey="v" groupKey="g" data={[{ all: "x", g: "Qualified", v: 48 }, { all: "x", g: "Contacted", v: 30 }, { all: "x", g: "Replied", v: 14 }, { all: "x", g: "Won", v: 8 }]} />
    </Card>
    <Card title="StackedAreaChart">
      <StackedAreaChart height={220} yLabel="Events" series={["web", { key: "api", label: "API" }, "mobile"]} data={[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: d(i), web: 4 + i, api: 2 + (i % 3) * 2, mobile: 1 + i / 2 }))} />
    </Card>
    <Card title="PieChart">
      <PieChart legend data={[{ label: "Direct", value: 420 }, { label: "Search", value: 310 }, { label: "Social", value: 160 }, { label: "Email", value: 90 }, { label: "Other", value: 30 }]} />
    </Card>
    <Card title="PieChart (donut)">
      <PieChart innerRadius={0.6} center="1,010" data={[{ label: "Direct", value: 420 }, { label: "Search", value: 310 }, { label: "Social", value: 160 }, { label: "Email", value: 90 }]} />
    </Card>
    <Card title="Heatmap">
      <Heatmap height={220} xLabels={Array.from({ length: 24 }, (_, i) => String(i))} yLabels={["Mon", "Tue", "Wed", "Thu", "Fri"]} data={Array.from({ length: 120 }, (_, i) => ({ x: i % 24, y: Math.floor(i / 24), value: Math.max(0, Math.round(40 * Math.sin(((i % 24) - 6) / 4) + 10 * (i % 7))) }))} />
    </Card>
    <Card title="CycleChart">
      <CycleChart
        start={d(10, 20)}
        end={d(11, 20)}
        now={d(11, 12)}
        limit={5}
        limitLabel="5 GB limit"
        estimate={{ until: d(11, 4), label: "by month" }}
        marks={[{ at: d(11, 1), label: "change" }]}
        series={[{ key: "a", label: "App A" }, { key: "b", label: "App B" }]}
        data={[{ x: d(11, 4), a: 2.1, b: 0.4 }, { x: d(11, 6), a: 2.6, b: 0.5 }, { x: d(11, 8), a: 3.4, b: 0.7 }, { x: d(11, 10), a: 3.9, b: 0.8 }, { x: d(11, 12), a: 4.2, b: 0.9 }]}
        formatY={(v) => `${v.toFixed(1)} GB`}
      />
    </Card>
    <Card title="RingGauge">
      <div className="flex flex-wrap items-center gap-8">
        <RingGauge total={100} segments={[{ value: 64 }]} size={96} />
        <RingGauge total={100} legend segments={[{ value: 50, label: "Plan" }, { value: 30, label: "Top-up" }, { value: 40, label: "Preview", color: "var(--color-info)" }]} size={120} caption="credits" />
      </div>
    </Card>
    <Card title="BarChart">
      <BarChart height={220} categoryKey="name" valueKey="v" data={[{ name: "Mon", v: 12 }, { name: "Tue", v: 19 }, { name: "Wed", v: 7 }, { name: "Thu", v: 15 }, { name: "Fri", v: 10 }]} />
    </Card>
    <Card title="BarChart (grouped, horizontal)">
      <BarChart height={220} horizontal categoryKey="name" valueKey="v" groupKey="g" data={[
        { name: "A", g: "2025", v: 8 }, { name: "A", g: "2026", v: 12 }, { name: "B", g: "2025", v: 5 }, { name: "B", g: "2026", v: 9 }, { name: "C", g: "2025", v: 11 }, { name: "C", g: "2026", v: 6 },
      ]} />
    </Card>
    <Card title="RadarChart">
      <RadarChart height={260} data={[
        { id: "Now", points: [{ key: "a", label: "Speed", value: 70 }, { key: "b", label: "Cost", value: 45 }, { key: "c", label: "Quality", value: 85 }, { key: "d", label: "Reach", value: 55 }, { key: "e", label: "Risk", value: 30 }] },
        { id: "Goal", points: [{ key: "a", label: "Speed", value: 90 }, { key: "b", label: "Cost", value: 70 }, { key: "c", label: "Quality", value: 95 }, { key: "d", label: "Reach", value: 80 }, { key: "e", label: "Risk", value: 60 }] },
      ]} />
    </Card>
    <Card title="ForecastCone">
      <ForecastCone height={240} data={[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ date: d(i), actual: i < 4 ? 10 + i * 2 : undefined, median: 10 + i * 2.2, best: 10 + i * 3.2, worst: 10 + i * 1.1 }))} />
    </Card>
    <Card title="TimelineGraph" wide>
      <TimelineGraph title="Milestones" columns={[
        { year: "2024", color: "var(--color-chart-2)", events: [{ label: "First prototype" }, { label: "Private beta" }] },
        { year: "2025", color: "var(--color-chart-3)", events: [{ label: "Public launch" }, { label: "1,000 users" }] },
        { year: "2026", color: "var(--color-chart-1)", events: [{ label: "Team of ten" }] },
      ]} />
    </Card>
    <Card title="MechanismFlowGraph" wide>
      <MechanismFlowGraph title="Flow" nodes={[
        { id: "a", label: "Signal", column: 0, row: 0 }, { id: "b", label: "Trigger", column: 1, row: 0 }, { id: "c", label: "Filter", column: 1, row: 1 }, { id: "d", label: "Outcome", column: 2, row: 0 },
      ]} links={[{ source: "a", target: "b" }, { source: "a", target: "c" }, { source: "b", target: "d" }, { source: "c", target: "d" }]} />
    </Card>
  </div>
);
if (typeof document !== "undefined") createRoot(document.getElementById("root")!).render(<GalleryPage />);
