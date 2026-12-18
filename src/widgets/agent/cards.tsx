"use client";

// The agent cards: one component per kind (types.ts), and <AgentCards> to draw a reply's list. Built from the library's
// own parts (Button, Badge, StatusDot, Table, DiffView, PlanCard, ProgressBar, the charts), so they follow the theme.
// Nothing happens until the owner presses a button: every press goes to `onAction`, and an async `onAction` shows the
// button busy until it settles (and failed if it rejects).

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import type { IconName } from "../../lib/icons";
import { Button } from "../../primitives/action/button";
import { Badge, type BadgeTone } from "../../primitives/display/badge";
import { Icon } from "../../primitives/display/icon";
import { ProgressBar } from "../../primitives/display/progress-bar";
import { StatusDot } from "../../primitives/display/status-dot";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../primitives/display/table";
import { Input } from "../../primitives/form/input";
import { AreaChart } from "../../charts/area-chart";
import { BarChart } from "../../charts/bar-chart";
import { DiffView } from "../chat/diff";
import { PlanCard } from "../chat/task-plan";
import type {
  AgentCard, AgentCardAction, AgentTier, ApprovalCard, ChartCard, DiffCard, DoneCard, ProgressCard, QuestionCard, ResultCard,
  ShowMeCard, StatusCard, TableCard,
} from "./types";

export type OnAgentAction = (action: AgentCardAction) => void | Promise<void>;
type CardProps<C> = { card: C; onAction?: OnAgentAction; className?: string };

const FACT_TONE = { neutral: "", good: "text-good", warn: "text-warn", bad: "text-bad", info: "text-info" } as const;
const TIER_TONE: Record<AgentTier, BadgeTone> = { read: "neutral", show: "neutral", do: "info", apply: "warn", pay: "bad" };
const TIER_LABEL: Record<AgentTier, string> = { read: "read", show: "show", do: "change", apply: "needs your OK", pay: "costs money: needs your OK" };

/** The frame every card shares: icon, title, things on the right, then the body and a footer of buttons. */
function Frame({ icon, iconClass, title, aside, children, footer, className, muted }: {
  icon: IconName; iconClass?: string; title: ReactNode; aside?: ReactNode; children?: ReactNode; footer?: ReactNode; className?: string; muted?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 rounded-md border border-border bg-card p-3 text-sm", muted && "opacity-70", className)}>
      <div className="flex min-w-0 items-center gap-2">
        <Icon name={icon} size="sm" className={cn("shrink-0 text-muted-foreground", iconClass)} />
        <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
        {aside}
      </div>
      {children}
      {footer && <div className="flex flex-wrap items-center justify-end gap-2">{footer}</div>}
    </div>
  );
}

/** A line in the chat: same size and line height as the reply's text, no box. Icon, what it is, quiet facts on the right;
 *  `below` (unfolded output) sits indented under it. Most results are lines; only things that ask or need room are cards. */
function Line({ icon, iconClass, children, aside, below, onToggle, open, title, muted, className }: {
  icon: IconName; iconClass?: string; children: ReactNode; aside?: ReactNode; below?: ReactNode;
  onToggle?: () => void; open?: boolean; title?: string; muted?: boolean; className?: string;
}) {
  const body = "min-w-0 flex-1 truncate text-left";
  return (
    <div className={cn("min-w-0 text-sm leading-relaxed", muted && "opacity-70", className)}>
      <div className="flex min-w-0 items-center gap-2">
        <Icon name={icon} size="sm" className={cn("shrink-0 text-muted-foreground", iconClass)} />
        {onToggle
          ? <button type="button" className={cn(body, "hover:text-foreground")} title={title} aria-expanded={open} onClick={onToggle}>{children}</button>
          : <span className={body} title={title}>{children}</span>}
        {aside && <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-muted-foreground">{aside}</span>}
      </div>
      {below && <div className="py-1 pl-6">{below}</div>}
    </div>
  );
}

/** A small text button that fits in a line. */
function LineButton(props: { icon?: IconName; children: ReactNode; title?: string; onClick?: () => void | Promise<void> }) {
  return <Button variant="ghost" className="h-[1.625em] gap-1 px-1.5 text-xs pointer-coarse:h-8" {...props} />;
}

const took = (ms?: number) => (ms === undefined ? null : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

/** The command as it will run: tool, then its arguments. */
function CommandLine({ tool, args }: { tool: string; args?: string[] }) {
  return (
    <code className="block rounded-sm bg-secondary px-2 py-1 font-mono text-xs [overflow-wrap:anywhere]">
      {tool}
      {args?.map((a, i) => <span key={i}> {/[\s"'\\$]/.test(a) || a === "" ? JSON.stringify(a) : a}</span>)}
    </code>
  );
}

/** Preformatted output, scrolling past a height, with a copy button. */
function Output({ text, tone, maxLines = 14 }: { text: string; tone?: "bad"; maxLines?: number }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1200);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <div className="group relative">
      <pre
        className={cn("overflow-auto rounded-sm bg-secondary px-2 py-1.5 font-mono text-xs leading-relaxed", tone === "bad" && "text-bad")}
        style={{ maxHeight: `${maxLines * 1.625}em` }}
      >
        {text || " "}
      </pre>
      <Button
        variant="ghost" size="icon" aria-label={copied ? "Copied" : "Copy"} icon={copied ? "check" : "copy"}
        className="absolute right-1 top-1 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}
      />
    </div>
  );
}

function useNow(active: boolean) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** An action waiting for the owner: the plan, the tier, what it touches, Approve/Deny and the time left. */
export function ApprovalCardView({ card: c, onAction, className }: CardProps<ApprovalCard>) {
  const waiting = c.state === "waiting";
  const now = useNow(waiting && !!c.expiresAt);
  const left = c.expiresAt && now !== null ? Date.parse(c.expiresAt) - now : null;
  const answer: Record<Exclude<ApprovalCard["state"], "waiting">, { icon: IconName; text: string; className: string }> = {
    approved: { icon: "circle-check", text: "Approved", className: "text-good" },
    denied: { icon: "x-circle", text: "Denied", className: "text-bad" },
    expired: { icon: "timer-off", text: "Not answered in time: denied", className: "text-muted-foreground" },
  };
  const done = c.state === "waiting" ? null : answer[c.state];
  return (
    <Frame
      className={cn(waiting && "border-foreground/40", className)}
      icon={waiting ? "shield-alert" : "shield-check"}
      iconClass={waiting ? "text-foreground" : undefined}
      title={<span className="font-mono text-xs">{c.tool}</span>}
      aside={<>
        {waiting && left !== null && <span className={cn("text-xs tabular-nums", left < 60_000 ? "text-warn" : "text-muted-foreground")} title="Denied when this runs out">{mmss(left)}</span>}
        {waiting && <Badge tone={TIER_TONE[c.tier]}>{TIER_LABEL[c.tier]}</Badge>}
      </>}
      footer={!done ? (
        <>
          <Button onClick={() => onAction?.({ type: "deny", id: c.id })}>Deny</Button>
          <Button variant={c.tier === "pay" ? "danger" : "primary"} icon="check" onClick={() => onAction?.({ type: "approve", id: c.id })}>Approve</Button>
        </>
      ) : (
        <span className={cn("flex items-center gap-1.5 text-xs", done.className)}>
          <Icon name={done.icon} size="sm" />
          {done.text}{c.answeredVia && c.state !== "expired" ? ` (${c.answeredVia})` : ""}
        </span>
      )}
    >
      {c.reason && <p className="text-muted-foreground">{c.reason}</p>}
      <CommandLine tool={c.tool} args={c.args} />
      {c.plan && (waiting ? <Output text={c.plan} maxLines={16} /> : null)}
      {(c.touches?.length || c.by) && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {c.touches?.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
          {c.by && <span className="ml-auto">asked by {c.by}</span>}
        </div>
      )}
    </Frame>
  );
}

/** What a tool returned, as one line: the command, then (quiet, on the right) line count, time and ok/failed. Click it to
 *  unfold the output under it; short output starts unfolded. */
export function ResultCardView({ card: c, className }: CardProps<ResultCard>) {
  const lines = c.output.trim() ? c.output.trimEnd().split("\n").length : 0;
  const [open, setOpen] = useState(lines > 0 && lines <= 14);
  const command = `${c.tool}${c.args?.length ? " " + c.args.join(" ") : ""}`;
  return (
    <Line
      className={className}
      icon={open ? "chevron-down" : "chevron-right"}
      onToggle={lines ? () => setOpen(!open) : undefined}
      open={open}
      title={command}
      aside={<>
        {c.localOnly && <span title="Stays on this machine: never sent to a cloud model"><Icon name="lock" size="sm" /></span>}
        {!open && lines > 0 && <span>{lines} {lines === 1 ? "line" : "lines"}</span>}
        {took(c.ms) && <span>{took(c.ms)}</span>}
        <span className={c.ok ? "text-good" : "text-bad"}>{c.ok ? "ok" : c.exit !== undefined ? `failed (${c.exit})` : "failed"}</span>
      </>}
      below={open ? <Output text={c.output} tone={c.ok ? undefined : "bad"} /> : undefined}
    >
      <span className="font-mono text-xs">{command}</span>
    </Line>
  );
}

/** A change that was made, as one line, with Undo when it can be undone. */
export function DoneCardView({ card: c, onAction, className }: CardProps<DoneCard>) {
  return (
    <Line
      className={className}
      muted={c.undone}
      icon={c.undone ? "rotate-ccw" : "circle-check"}
      iconClass={c.undone ? undefined : "text-good"}
      aside={c.undone ? <span>undone</span>
        : c.undo && c.auditId ? <LineButton icon="rotate-ccw" title={`Runs: ${c.undo}`} onClick={() => onAction?.({ type: "undo", id: c.id, auditId: c.auditId! })}>Undo</LineButton>
        : c.undo === null ? <span>can't be undone</span> : null}
    >
      <span className={cn(c.undone && "line-through")}>{c.summary}</span>
    </Line>
  );
}

/** Rows from a read. */
export function TableCardView({ card: c, className }: CardProps<TableCard>) {
  const total = c.total ?? c.rows.length;
  const show = (v: TableCard["rows"][number][string]) => (v === null || v === undefined ? "—" : typeof v === "boolean" ? (v ? "yes" : "no") : String(v));
  return (
    <Frame className={className} icon="table" title={c.title ?? "Results"} aside={<span className="text-xs tabular-nums text-muted-foreground">{total === c.rows.length ? total : `${c.rows.length} of ${total}`}</span>}>
      <div className="max-h-80 overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>{c.columns.map((k) => <TableHead key={k.key} className={cn(k.align === "right" && "text-right")}>{k.label}</TableHead>)}</TableRow>
          </TableHeader>
          <TableBody>
            {c.rows.map((r, i) => (
              <TableRow key={i}>
                {c.columns.map((k) => <TableCell key={k.key} className={cn(k.align === "right" && "text-right tabular-nums", k.mono && "font-mono text-xs")}>{show(r[k.key])}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Frame>
  );
}

/** One thing's state, as one line: dot, name, state, then its facts in a row (all of them on hover). */
export function StatusCardView({ card: c, className }: CardProps<StatusCard>) {
  const tone = c.tone ?? "neutral";
  const facts = c.facts ?? [];
  return (
    <Line
      className={className}
      icon="activity"
      title={[c.title, c.subtitle, c.state, ...facts.map((f) => `${f.label}: ${f.value}`)].filter(Boolean).join(" · ")}
      aside={<span className="flex items-center gap-1.5 text-foreground"><StatusDot tone={tone} label={c.state} />{c.state}</span>}
    >
      <span className="font-medium">{c.title}</span>
      {c.subtitle && <span className="ml-2 text-muted-foreground">{c.subtitle}</span>}
      {facts.map((f) => (
        <span key={f.label} className="ml-3 text-xs">
          <span className="text-muted-foreground">{f.label} </span>
          <span className={cn("tabular-nums", f.tone && FACT_TONE[f.tone])}>{f.value}</span>
        </span>
      ))}
    </Line>
  );
}

/** Before and after. */
export function DiffCardView({ card: c, className }: CardProps<DiffCard>) {
  return <DiffView className={className} path={c.path} before={c.before} after={c.after} />;
}

/** The agent needs the owner to pick or say something. */
export function QuestionCardView({ card: c, onAction, className }: CardProps<QuestionCard>) {
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const answer = c.answer ?? sent;
  const send = async (value: string) => {
    if (!value.trim() || answer) return;
    await onAction?.({ type: "answer", id: c.id, value });
    setSent(value);
  };
  const label = (v: string) => c.choices?.find((k) => k.id === v)?.label ?? v;
  return (
    <Frame className={className} icon="help-circle" title={c.question} aside={answer ? <Badge tone="good" icon="check">{label(answer)}</Badge> : undefined}>
      {!answer && !!c.choices?.length && (
        <div className="flex flex-col gap-1.5">
          {c.choices.map((k) => (
            <Button key={k.id} className="h-auto justify-start py-1.5 text-left" onClick={() => send(k.id)}>
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{k.label}</span>
                {k.detail && <span className="truncate text-xs font-normal text-muted-foreground">{k.detail}</span>}
              </span>
            </Button>
          ))}
        </div>
      )}
      {!answer && c.input && (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
          <Input className="flex-1" value={text} placeholder={c.input.placeholder ?? "Your answer"} onChange={(e) => setText(e.target.value)} aria-label={c.question} />
          <Button type="submit" variant="primary" icon="send" disabled={!text.trim()}>Send</Button>
        </form>
      )}
    </Frame>
  );
}

/** Something long running. */
export function ProgressCardView({ card: c, onAction, className }: CardProps<ProgressCard>) {
  const cancel = c.state === "running" && c.cancellable ? <Button variant="ghost" icon="x" onClick={() => onAction?.({ type: "cancel", id: c.id })}>Cancel</Button> : null;
  if (c.steps?.length) {
    return (
      <div className={cn("flex flex-col gap-1", className)}>
        <PlanCard title={c.title} steps={c.steps} actions={cancel} />
        {c.detail && <p className={cn("px-1 text-xs", c.state === "failed" ? "text-bad" : "text-muted-foreground")}>{c.detail}</p>}
      </div>
    );
  }
  const icon: Record<ProgressCard["state"], { name: IconName; className: string }> = {
    running: { name: "loader-circle", className: "animate-spin text-foreground" },
    done: { name: "circle-check", className: "text-good" },
    failed: { name: "x-circle", className: "text-bad" },
    cancelled: { name: "circle-slash", className: "text-muted-foreground" },
  };
  const pct = c.value !== undefined && c.max ? Math.round((100 * c.value) / c.max) : null;
  return (
    <Line
      className={className}
      icon={icon[c.state].name}
      iconClass={icon[c.state].className}
      title={[c.title, c.detail].filter(Boolean).join(" · ")}
      aside={<>
        {pct !== null && c.state === "running" && <ProgressBar thin className="w-24" value={c.value!} max={c.max!} />}
        {pct !== null && <span>{pct}%</span>}
        {cancel && <LineButton icon="x" onClick={() => onAction?.({ type: "cancel", id: c.id })}>Cancel</LineButton>}
      </>}
    >
      {c.title}
      {c.detail && <span className={cn("ml-2 text-xs", c.state === "failed" ? "text-bad" : "text-muted-foreground")}>{c.detail}</span>}
    </Line>
  );
}

/** Open the right app at the right place, as one line. */
export function ShowMeCardView({ card: c, onAction, className }: CardProps<ShowMeCard>) {
  return (
    <Line
      className={className}
      icon="compass"
      title={c.description}
      aside={<LineButton icon="external-link" onClick={() => onAction?.({ type: "open", id: c.id, app: c.app, target: c.target })}>Open</LineButton>}
    >
      {c.label}
      {c.description && <span className="ml-2 text-xs text-muted-foreground">{c.description}</span>}
    </Line>
  );
}

/** An ISO time; a bare date ("2026-12-18") is that day here, not midnight UTC (which is the day before west of it). */
const when = (iso: string) => {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return d ? new Date(+d[1], +d[2] - 1, +d[3]) : new Date(iso);
};

/** Numbers over time (line) or across categories (bar). */
export function ChartCardView({ card: c, className }: CardProps<ChartCard>) {
  const bars = c.series[0]?.data.map((p) => ({ category: String(p.x), value: p.y })) ?? [];
  return (
    <Frame className={className} icon="bar-chart-3" title={c.title}>
      {c.chart === "line"
        ? <AreaChart height={180} variant="line" yLabel={c.yLabel} series={c.series.map((s) => ({ id: s.id, label: s.label, data: s.data.map((p) => ({ x: typeof p.x === "string" ? when(p.x) : p.x, y: p.y })) }))} />
        : <BarChart horizontal height={Math.max(96, bars.length * 28 + 32)} data={bars} categoryKey="category" valueKey="value" />}
    </Frame>
  );
}

/** One card, whatever its kind. */
export function AgentCardView({ card, onAction, className }: CardProps<AgentCard>) {
  switch (card.kind) {
    case "approval": return <ApprovalCardView card={card} onAction={onAction} className={className} />;
    case "result": return <ResultCardView card={card} className={className} />;
    case "done": return <DoneCardView card={card} onAction={onAction} className={className} />;
    case "table": return <TableCardView card={card} className={className} />;
    case "status": return <StatusCardView card={card} className={className} />;
    case "diff": return <DiffCardView card={card} className={className} />;
    case "question": return <QuestionCardView card={card} onAction={onAction} className={className} />;
    case "progress": return <ProgressCardView card={card} onAction={onAction} className={className} />;
    case "show": return <ShowMeCardView card={card} onAction={onAction} className={className} />;
    case "chart": return <ChartCardView card={card} className={className} />;
  }
}

export type AgentCardsProps = {
  /** The cards of one reply, in order (check JSON from elsewhere with parseCards first). */
  cards: AgentCard[];
  /** What the owner pressed. Async: the button stays busy until it settles. */
  onAction?: OnAgentAction;
  className?: string;
};

/** The kinds drawn as a line of text rather than a card. A progress with steps is a card (its plan). */
export const isLine = (c: AgentCard) =>
  c.kind === "result" || c.kind === "done" || c.kind === "status" || c.kind === "show" || (c.kind === "progress" && !c.steps?.length);

/** A reply's cards in order: lines run together at the text's line height; cards get a little room around them. */
export function AgentCards({ cards, onAction, className }: AgentCardsProps) {
  if (!cards.length) return null;
  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      {cards.map((c, i) => (
        <AgentCardView key={c.id} card={c} onAction={onAction} className={cn(!isLine(c) && "my-1.5", i === 0 && "mt-0", i === cards.length - 1 && "mb-0")} />
      ))}
    </div>
  );
}
