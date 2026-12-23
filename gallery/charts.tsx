import { entry, RegistryPage } from "./lib/registry";
import { createRoot } from "react-dom/client";
import { useState, type ReactNode } from "react";
import { Icon } from "../src/primitives/display/icon";
import "./gallery.css";
import { AreaChart, BarChart, CycleChart, ForecastCone, Heatmap, MechanismFlowGraph, PieChart, RadarChart, RingGauge, StackedAreaChart, TimelineGraph } from "../src/charts";

const d = (m: number, day = 1) => new Date(2026, m, day);
const Card = ({ title, children, wide }: { title: string; children: ReactNode; wide?: boolean }) => (
  <section className={"border border-border bg-card p-4" + (wide ? " md:col-span-2" : "")}>
    <h2 className="mb-3 text-xs uppercase tracking-wide text-muted-foreground">{title}</h2>
    {children}
  </section>
);

// A cycle past its limit, with the cycle before (a reset between them), pace, a second ceiling and markers in the
// tooltip; click a section to pick that series out (click it again to clear).
const day = (m: number, dd: number, hr = 0) => new Date(2026, m, dd, hr);
function climb(from: Date, days: number, rates: Record<string, number>, wobble = 0) {
  const level: Record<string, number> = Object.fromEntries(Object.keys(rates).map((k) => [k, 0]));
  return Array.from({ length: days }, (_, i) => {
    Object.keys(rates).forEach((k, j) => (level[k] += Math.max(0, rates[k] * (1 + wobble * Math.sin(i * 1.7 + j * 2)))));
    return { x: new Date(from.getTime() + (i + 1) * 86_400_000), ...level };
  });
}
const SERVICES = [
  { key: "search", label: "Search", marker: <Icon name="search" size="sm" /> },
  { key: "mail", label: "Mail", marker: <Icon name="mail" size="sm" /> },
  { key: "images", label: "Images", marker: <Icon name="image" size="sm" /> },
];
const OVER = [...climb(day(9, 18), 30, { search: 9, mail: 6, images: 3 }, 0.6), ...climb(day(10, 18), 23, { search: 14, mail: 9, images: 6 }, 0.8)];
function OverLimitCycle() {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <CycleChart
      start={day(9, 18)}
      resetAt={day(10, 18)}
      end={day(11, 18)}
      now={day(11, 11, 12)}
      limit={500}
      limitLabel="Plan · 500"
      ceiling={{ value: 800, label: "with extra · 800" }}
      pace
      deltas
      series={SERVICES}
      data={OVER}
      selected={picked}
      onSeriesClick={(k) => setPicked((p) => (p === k ? null : k))}
      formatY={(v) => Math.round(v).toLocaleString()}
      height={240}
    />
  );
}

// The page, exported so the server-render check (scripts/check-ssr.mjs) can render it outside a browser.
entry({
  id: "areachart",
  page: "charts",
  title: "AreaChart",
  shows: ["AreaChart", "Card"],
  demos: [
    { state: "default", render: () => (
      <Card title="AreaChart">
        <AreaChart height={220} yLabel="Visits" showPoints data={[3, 5, 4, 8, 7, 11, 9, 14].map((y, i) => ({ x: d(i), y }))} />
      </Card>
    ) },
    { state: "variant: line", render: () => (
      <Card title="AreaChart (variant: line)">
        <AreaChart height={220} variant="line" yLabel="Visits" data={[3, 5, 4, 8, 7, 11, 9, 14].map((y, i) => ({ x: d(i), y }))} />
      </Card>
    ) },
    { state: "several series", render: () => (
      <Card title="AreaChart (several series)">
        <AreaChart height={220} variant="line" yLabel="Requests" series={[
          { id: "web", label: "Web", data: [3, 5, 4, 8, 7, 11, 9, 14].map((y, i) => ({ x: d(i), y })) },
          { id: "api", label: "API", data: [6, 4, 7, 5, 9, 8, 12, 10].map((y, i) => ({ x: d(i), y })) },
          { id: "mobile", label: "Mobile", data: [1, 2, 2, 4, 3, 6, 5, 7].map((y, i) => ({ x: d(i), y })) },
        ]} />
      </Card>
    ) }
  ],
});

entry({
  id: "barchart",
  page: "charts",
  title: "BarChart",
  shows: ["BarChart", "Card"],
  demos: [
    { state: "stacked", render: () => (
      <Card title="BarChart (stacked)">
        <BarChart height={220} stacked categoryKey="name" valueKey="v" groupKey="g" data={["Mon", "Tue", "Wed", "Thu"].flatMap((name, i) => ["Direct", "Search", "Social"].map((g, j) => ({ name, g, v: 4 + ((i * 3 + j * 5) % 9) })))} />
      </Card>
    ) },
    { state: "composition: stacked, horizontal, no axes", render: () => (
      <Card title="BarChart (composition: stacked, horizontal, no axes)">
        <BarChart height={28} stacked horizontal showAxes={false} legend categoryKey="all" valueKey="v" groupKey="g" data={[{ all: "x", g: "Qualified", v: 48 }, { all: "x", g: "Contacted", v: 30 }, { all: "x", g: "Replied", v: 14 }, { all: "x", g: "Won", v: 8 }]} />
      </Card>
    ) },
    { state: "default", render: () => (
      <Card title="BarChart">
        <BarChart height={220} categoryKey="name" valueKey="v" data={[{ name: "Mon", v: 12 }, { name: "Tue", v: 19 }, { name: "Wed", v: 7 }, { name: "Thu", v: 15 }, { name: "Fri", v: 10 }]} />
      </Card>
    ) },
    { state: "grouped, horizontal", render: () => (
      <Card title="BarChart (grouped, horizontal)">
        <BarChart height={220} horizontal categoryKey="name" valueKey="v" groupKey="g" data={[
          { name: "A", g: "2025", v: 8 }, { name: "A", g: "2026", v: 12 }, { name: "B", g: "2025", v: 5 }, { name: "B", g: "2026", v: 9 }, { name: "C", g: "2025", v: 11 }, { name: "C", g: "2026", v: 6 },
        ]} />
      </Card>
    ) }
  ],
});

entry({
  id: "stackedareachart",
  page: "charts",
  title: "StackedAreaChart",
  shows: ["Card", "StackedAreaChart"],
  demos: [
    { state: "default", render: () => (
      <Card title="StackedAreaChart">
        <StackedAreaChart height={220} yLabel="Events" series={["web", { key: "api", label: "API" }, "mobile"]} data={[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: d(i), web: 4 + i, api: 2 + (i % 3) * 2, mobile: 1 + i / 2 }))} />
      </Card>
    ) }
  ],
});

entry({
  id: "piechart",
  page: "charts",
  title: "PieChart",
  shows: ["Card", "PieChart"],
  demos: [
    { state: "default", render: () => (
      <Card title="PieChart">
        <PieChart legend data={[{ label: "Direct", value: 420 }, { label: "Search", value: 310 }, { label: "Social", value: 160 }, { label: "Email", value: 90 }, { label: "Other", value: 30 }]} />
      </Card>
    ) },
    { state: "donut", render: () => (
      <Card title="PieChart (donut)">
        <PieChart innerRadius={0.6} center="1,010" data={[{ label: "Direct", value: 420 }, { label: "Search", value: 310 }, { label: "Social", value: 160 }, { label: "Email", value: 90 }]} />
      </Card>
    ) }
  ],
});

entry({
  id: "heatmap",
  page: "charts",
  title: "Heatmap",
  shows: ["Card", "Heatmap"],
  demos: [
    { state: "default", render: () => (
      <Card title="Heatmap">
        <Heatmap height={220} xLabels={Array.from({ length: 24 }, (_, i) => String(i))} yLabels={["Mon", "Tue", "Wed", "Thu", "Fri"]} data={Array.from({ length: 120 }, (_, i) => ({ x: i % 24, y: Math.floor(i / 24), value: Math.max(0, Math.round(40 * Math.sin(((i % 24) - 6) / 4) + 10 * (i % 7))) }))} />
      </Card>
    ) }
  ],
});

entry({
  id: "cyclechart",
  page: "charts",
  title: "CycleChart",
  shows: ["Card", "CycleChart", "Icon"],
  demos: [
    { state: "default", render: () => (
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
    ) },
    { state: "over the limit, reset, pace, ceiling, deltas; click a section", render: () => (
      <Card title="CycleChart (over the limit, reset, pace, ceiling, deltas; click a section)" wide>
        <OverLimitCycle />
      </Card>
    ) },
    { state: "under the limit, on pace to pass it", render: () => (
      <Card title="CycleChart (under the limit, on pace to pass it)">
        <CycleChart start={day(11, 1)} end={day(12, 1)} now={day(11, 14, 12)} limit={300} limitLabel="300" pace series={SERVICES} data={climb(day(11, 1), 13, { search: 7, mail: 5, images: 2 }, 0.5)} formatY={(v) => Math.round(v).toLocaleString()} />
      </Card>
    ) },
    { state: "overLimit off, selected", render: () => (
      <Card title="CycleChart (overLimit off, selected)">
        <CycleChart start={day(11, 1)} end={day(12, 1)} now={day(11, 20)} limit={120} limitLabel="120" overLimit={false} selected="mail" series={SERVICES} data={climb(day(11, 1), 19, { search: 4, mail: 3, images: 1 })} formatY={(v) => Math.round(v).toLocaleString()} />
      </Card>
    ) }
  ],
});

entry({
  id: "ringgauge",
  page: "charts",
  title: "RingGauge",
  shows: ["Card", "RingGauge"],
  demos: [
    { state: "default", render: () => (
      <Card title="RingGauge">
        <div className="flex flex-wrap items-center gap-8">
          <RingGauge total={100} segments={[{ value: 64 }]} size={96} />
          <RingGauge total={100} legend segments={[{ value: 50, label: "Plan" }, { value: 30, label: "Top-up" }, { value: 40, label: "Preview", color: "var(--color-info)" }]} size={120} caption="credits" />
        </div>
      </Card>
    ) }
  ],
});

entry({
  id: "radarchart",
  page: "charts",
  title: "RadarChart",
  shows: ["Card", "RadarChart"],
  demos: [
    { state: "default", render: () => (
      <Card title="RadarChart">
        <RadarChart height={260} data={[
          { id: "Now", points: [{ key: "a", label: "Speed", value: 70 }, { key: "b", label: "Cost", value: 45 }, { key: "c", label: "Quality", value: 85 }, { key: "d", label: "Reach", value: 55 }, { key: "e", label: "Risk", value: 30 }] },
          { id: "Goal", points: [{ key: "a", label: "Speed", value: 90 }, { key: "b", label: "Cost", value: 70 }, { key: "c", label: "Quality", value: 95 }, { key: "d", label: "Reach", value: 80 }, { key: "e", label: "Risk", value: 60 }] },
        ]} />
      </Card>
    ) }
  ],
});

entry({
  id: "forecastcone",
  page: "charts",
  title: "ForecastCone",
  shows: ["Card", "ForecastCone"],
  demos: [
    { state: "default", render: () => (
      <Card title="ForecastCone">
        <ForecastCone height={240} data={[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ date: d(i), actual: i < 4 ? 10 + i * 2 : undefined, median: 10 + i * 2.2, best: 10 + i * 3.2, worst: 10 + i * 1.1 }))} />
      </Card>
    ) }
  ],
});

entry({
  id: "timelinegraph",
  page: "charts",
  title: "TimelineGraph",
  shows: ["Card", "TimelineGraph"],
  demos: [
    { state: "default", render: () => (
      <Card title="TimelineGraph" wide>
        <TimelineGraph title="Milestones" columns={[
          { year: "2024", color: "var(--color-chart-2)", events: [{ label: "First prototype" }, { label: "Private beta" }] },
          { year: "2025", color: "var(--color-chart-3)", events: [{ label: "Public launch" }, { label: "1,000 users" }] },
          { year: "2026", color: "var(--color-chart-1)", events: [{ label: "Team of ten" }] },
        ]} />
      </Card>
    ) }
  ],
});

entry({
  id: "mechanismflowgraph",
  page: "charts",
  title: "MechanismFlowGraph",
  shows: ["Card", "MechanismFlowGraph"],
  demos: [
    { state: "default", render: () => (
      <Card title="MechanismFlowGraph" wide>
        <MechanismFlowGraph title="Flow" nodes={[
          { id: "a", label: "Signal", column: 0, row: 0 }, { id: "b", label: "Trigger", column: 1, row: 0 }, { id: "c", label: "Filter", column: 1, row: 1 }, { id: "d", label: "Outcome", column: 2, row: 0 },
        ]} links={[{ source: "a", target: "b" }, { source: "a", target: "c" }, { source: "b", target: "d" }, { source: "c", target: "d" }]} />
      </Card>
    ) }
  ],
});

export const GalleryPage = () => (
  <RegistryPage page="charts" bare className="mx-auto grid max-w-6xl gap-4 p-6 md:grid-cols-2" />
);
if (typeof document !== "undefined") createRoot(document.getElementById("root")!).render(<GalleryPage />);
