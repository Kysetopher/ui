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

/** What a tool returned: its output (folds when long), ok or failed. Folded, it is one line: the command, its line
 *  count, time and result; click the line (or the chevron) to unfold. */
export function ResultCardView({ card: c, className }: CardProps<ResultCard>) {
  const lines = c.output.trim() ? c.output.trimEnd().split("\n").length : 0;
  const [open, setOpen] = useState(lines <= 14);
  const command = `${c.tool}${c.args?.length ? " " + c.args.join(" ") : ""}`;
  return (
    <Frame
      className={className}
      icon="terminal"
      title={
        <button type="button" className="block w-full truncate text-left font-mono text-xs" title={command} aria-expanded={open} onClick={() => setOpen(!open)}>
          {command}
        </button>
      }
      aside={<>
        {!open && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{lines} {lines === 1 ? "line" : "lines"}</span>}
        {c.localOnly && <Badge icon="lock" variant="text" description="Stays on this machine: never sent to a cloud model">local</Badge>}
        {c.ms !== undefined && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{c.ms < 1000 ? `${c.ms} ms` : `${(c.ms / 1000).toFixed(1)} s`}</span>}
        <Badge tone={c.ok ? "good" : "bad"}>{c.ok ? "ok" : c.exit !== undefined ? `failed (${c.exit})` : "failed"}</Badge>
        <Button variant="ghost" size="icon" aria-label={open ? "Fold" : "Show output"} aria-expanded={open} icon={open ? "chevron-up" : "chevron-down"} onClick={() => setOpen(!open)} />
      </>}
    >
      {open ? <Output text={c.output} tone={c.ok ? undefined : "bad"} /> : null}
    </Frame>
  );
}

/** A change that was made, with Undo when it can be undone. */
export function DoneCardView({ card: c, onAction, className }: CardProps<DoneCard>) {
  return (
    <Frame
      className={className}
      muted={c.undone}
      icon={c.undone ? "rotate-ccw" : "circle-check"}
      iconClass={c.undone ? undefined : "text-good"}
      title={<span className={cn(c.undone && "line-through")}>{c.summary}</span>}
      aside={c.undone ? <Badge>undone</Badge>
        : c.undo && c.auditId ? <Button icon="rotate-ccw" aria-label="Undo" title={`Runs: ${c.undo}`} onClick={() => onAction?.({ type: "undo", id: c.id, auditId: c.auditId! })}>Undo</Button>
        : c.undo === null ? <span className="text-xs text-muted-foreground">can't be undone</span> : null}
    />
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

/** One thing's state with a few facts. */
export function StatusCardView({ card: c, className }: CardProps<StatusCard>) {
  const tone = c.tone ?? "neutral";
  return (
    <Frame
      className={className}
      icon="activity"
      title={<span>{c.title}{c.subtitle && <span className="ml-2 font-normal text-muted-foreground">{c.subtitle}</span>}</span>}
      aside={<span className="flex items-center gap-1.5 text-xs"><StatusDot tone={tone} label={c.state} />{c.state}</span>}
    >
      {!!c.facts?.length && (
        <dl className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-x-4 gap-y-1.5">
          {c.facts.map((f) => (
            <div key={f.label} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{f.label}</dt>
              <dd className={cn("truncate", f.tone && FACT_TONE[f.tone])}>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </Frame>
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
  return (
    <Frame className={className} icon={icon[c.state].name} iconClass={icon[c.state].className} title={c.title} aside={cancel}>
      {c.value !== undefined && c.max ? <ProgressBar thin value={c.value} max={c.max} /> : c.state === "running" ? <div className="h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full w-1/3 animate-pulse rounded-full bg-foreground/40" /></div> : null}
      {c.detail && <p className={cn("text-xs", c.state === "failed" ? "text-bad" : "text-muted-foreground")}>{c.detail}</p>}
    </Frame>
  );
}

/** Open the right app at the right place. */
export function ShowMeCardView({ card: c, onAction, className }: CardProps<ShowMeCard>) {
  return (
    <Frame
      className={className}
      icon="compass"
      title={c.label}
      aside={<Button icon="external-link" onClick={() => onAction?.({ type: "open", id: c.id, app: c.app, target: c.target })}>Open</Button>}
    >
      {c.description && <p className="-mt-1 text-xs text-muted-foreground">{c.description}</p>}
    </Frame>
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

/** A reply's cards, stacked. */
export function AgentCards({ cards, onAction, className }: AgentCardsProps) {
  if (!cards.length) return null;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      {cards.map((c) => <AgentCardView key={c.id} card={c} onAction={onAction} />)}
    </div>
  );
}
