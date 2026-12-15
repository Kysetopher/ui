"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Button } from "../action/button";
import { Icon } from "../display/icon";

export type Step = {
  /** Stable key; also the tab's identity. */
  id: string;
  /** Tab label. */
  title: string;
  /** The page: usually a form. It can call `useStepFlow()` to advance and to store its answers. */
  content: ReactNode;
  /** The page has its own continue button (it calls `next(data)` itself), so the flow shows none. */
  hasInternalNext?: boolean;
};

export type StepFlowApi = {
  steps: Step[];
  /** Index of the page on screen. */
  index: number;
  isFirst: boolean;
  isLast: boolean;
  /** Which pages have been completed (by `next`). */
  completed: boolean[];
  /** Answers handed over with `next(data)`, keyed by step id. */
  data: Record<string, unknown>;
  /** Mark this page done, store `data` under its id, and go on. On the last page it calls `onFinish`. */
  next: (data?: unknown) => void | Promise<void>;
  back: () => void;
  /** Jump to a page. Ignored when `linear` and an earlier page is still incomplete. */
  goTo: (i: number) => void;
};

const Ctx = createContext<StepFlowApi | null>(null);

/** For a page inside a <StepFlow>: read the flow's state and move it. */
export function useStepFlow(): StepFlowApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStepFlow must be used inside <StepFlow>");
  return ctx;
}

export type StepFlowProps = {
  steps: Step[];
  /** Called after `next` on the last page, with every page's stored answers. */
  onFinish?: (data: Record<string, unknown>) => void | Promise<void>;
  /** Controlled page index. Leave out to let the flow keep it. */
  index?: number;
  onIndexChange?: (i: number) => void;
  /** Pages can only be reached in order: a tab is disabled until every page before it is completed. */
  linear?: boolean;
  /** Hide the tab strip (a plain slide show with Back / Next). */
  hideTabs?: boolean;
  nextLabel?: string;
  finishLabel?: string;
  backLabel?: string;
  className?: string;
};

/**
 * A tabbed questionnaire: one page at a time, a tab per page, pages slide sideways. For forms too long for one
 * screen (onboarding, intake, settings wizards). Give it `steps`; each page is a form that either relies on the
 * flow's Back / Next buttons or sets `hasInternalNext` and calls `useStepFlow().next(answers)` itself.
 * Router-free: `onFinish` is where the app navigates or saves.
 */
export function StepFlow({
  steps,
  onFinish,
  index: controlled,
  onIndexChange,
  linear,
  hideTabs,
  nextLabel = "Next",
  finishLabel = "Finish",
  backLabel = "Back",
  className,
}: StepFlowProps) {
  const [inner, setInner] = useState(0);
  const index = Math.min(Math.max(controlled ?? inner, 0), Math.max(steps.length - 1, 0));
  const [completed, setCompleted] = useState<boolean[]>(() => steps.map(() => false));
  const [data, setData] = useState<Record<string, unknown>>({});
  const [width, setWidth] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCompleted((prev) => (prev.length === steps.length ? prev : steps.map((_, i) => prev[i] ?? false)));
  }, [steps.length]);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const setIndex = useCallback(
    (i: number) => {
      if (controlled === undefined) setInner(i);
      onIndexChange?.(i);
    },
    [controlled, onIndexChange],
  );

  const reachable = useCallback((i: number) => !linear || steps.slice(0, i).every((_, j) => completed[j]), [linear, steps, completed]);

  const goTo = useCallback(
    (i: number) => {
      const target = Math.min(Math.max(i, 0), steps.length - 1);
      if (reachable(target)) setIndex(target);
    },
    [reachable, setIndex, steps.length],
  );

  const next = useCallback(
    async (answers?: unknown) => {
      const step = steps[index];
      setCompleted((prev) => prev.map((c, i) => (i === index ? true : c)));
      const merged = answers === undefined ? data : { ...data, [step.id]: answers };
      if (answers !== undefined) setData(merged);
      if (index < steps.length - 1) setIndex(index + 1);
      else await onFinish?.(merged);
    },
    [data, index, onFinish, setIndex, steps],
  );

  const api = useMemo<StepFlowApi>(
    () => ({ steps, index, isFirst: index === 0, isLast: index === steps.length - 1, completed, data, next, back: () => goTo(index - 1), goTo }),
    [steps, index, completed, data, next, goTo],
  );

  const current = steps[index];
  const showNext = current && !current.hasInternalNext;

  return (
    <Ctx.Provider value={api}>
      <div className={cn("flex h-full min-h-0 flex-col", className)}>
        {!hideTabs && (
          <div role="tablist" aria-label="Steps" className="flex shrink-0 gap-px overflow-x-auto border-b border-border">
            {steps.map((s, i) => {
              const active = i === index;
              return (
                <button
                  key={s.id}
                  id={`step-tab-${s.id}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`step-page-${s.id}`}
                  aria-current={active ? "step" : undefined}
                  disabled={!reachable(i)}
                  onClick={() => goTo(i)}
                  className={cn(
                    "flex shrink-0 items-center gap-2 border-b-2 px-4 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40",
                    active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none",
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex size-5 items-center justify-center text-xs tabular-nums",
                      completed[i] && !active ? "bg-primary text-primary-foreground" : "bg-secondary",
                    )}
                  >
                    {completed[i] && !active ? <Icon name="check" size="sm" aria-hidden /> : i + 1}
                  </span>
                  {s.title}
                </button>
              );
            })}
          </div>
        )}

        <div ref={viewport} className="relative min-h-0 flex-1 overflow-hidden">
          <div
            className="flex h-full transition-transform duration-300 motion-reduce:transition-none"
            style={{ width: width * steps.length, transform: `translateX(-${index * width}px)` }}
          >
            {steps.map((s, i) => (
              <div
                key={s.id}
                id={`step-page-${s.id}`}
                role="tabpanel"
                aria-labelledby={`step-tab-${s.id}`}
                inert={i !== index}
                className="h-full shrink-0 overflow-y-auto"
                style={{ width }}
              >
                {s.content}
              </div>
            ))}
          </div>
        </div>

        {(showNext || !api.isFirst) && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border p-3">
            <Button variant="ghost" icon="arrow-left" onClick={api.back} disabled={api.isFirst} className={api.isFirst ? "invisible" : undefined}>
              {backLabel}
            </Button>
            <span className="text-xs tabular-nums text-muted-foreground">
              {index + 1} / {steps.length}
            </span>
            {showNext ? (
              <Button variant="primary" onClick={() => next()}>
                {api.isLast ? finishLabel : nextLabel}
              </Button>
            ) : (
              <span />
            )}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
