"use client";

import { useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { Button } from "../primitives/action/button";
import { Icon } from "../primitives/display/icon";

export type OnboardingStep = {
  id: string;
  title: string;
  /** The page. Keep it short: it has to fit a small VM window. */
  content: ReactNode;
  /** Shows "Skip" next to Next. */
  skippable?: boolean;
  /** Next stays off until true (a choice was made, a sign-in worked). Default true. */
  ready?: boolean;
};

export type OnboardingFlowProps = {
  steps: OnboardingStep[];
  /** Called after Next on the last page (or Skip there). */
  onFinish: () => void;
  /** Controlled page index. Leave out to let the flow keep it. */
  index?: number;
  onIndexChange?: (i: number) => void;
  /** Label of Next on the last page. Default "Finish". */
  finishLabel?: string;
  className?: string;
};

/**
 * First-run steps one at a time: a progress bar, the page, Back / Skip / Next. Unlike the tabbed `StepFlow` (a long
 * questionnaire you can jump around) this is a short guided path: forward and back only, the progress is a line, not
 * tabs. Keyboard only: Enter is Next (the page's own fields still use Enter in their forms), Alt+Left is Back.
 */
export function OnboardingFlow({ steps, onFinish, index: controlled, onIndexChange, finishLabel = "Finish", className }: OnboardingFlowProps) {
  const [inner, setInner] = useState(0);
  const i = Math.min(Math.max(controlled ?? inner, 0), steps.length - 1);
  const step = steps[i];
  const last = i === steps.length - 1;
  const go = (n: number) => {
    if (controlled === undefined) setInner(n);
    onIndexChange?.(n);
  };
  const forward = () => (last ? onFinish() : go(i + 1));
  const ready = step.ready ?? true;
  return (
    <div
      className={cn("flex flex-col gap-5", className)}
      onKeyDown={(e) => {
        if (e.altKey && e.key === "ArrowLeft" && i > 0) go(i - 1);
        else if (e.key === "Enter" && !e.defaultPrevented && ready && (e.target as HTMLElement).tagName !== "BUTTON" && (e.target as HTMLElement).tagName !== "TEXTAREA") forward();
      }}
    >
      <div className="flex flex-col gap-2" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={i + 1} aria-label={`Step ${i + 1} of ${steps.length}: ${step.title}`}>
        <div className="flex gap-1">
          {steps.map((s, n) => (
            <span key={s.id} className={cn("h-0.5 flex-1 transition-colors", n <= i ? "bg-foreground" : "bg-border")} />
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Step {i + 1} of {steps.length}</p>
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-medium text-foreground">{step.title}</h2>
        <div>{step.content}</div>
      </div>
      <div className="flex items-center gap-2">
        {i > 0 && (
          <Button type="button" variant="ghost" onClick={() => go(i - 1)}>
            <Icon name="arrow-left" /> Back
          </Button>
        )}
        <span className="flex-1" />
        {step.skippable && !last && (
          <Button type="button" variant="ghost" onClick={() => go(i + 1)}>Skip</Button>
        )}
        <Button type="button" variant="primary" disabled={!ready} onClick={forward}>
          {last ? finishLabel : "Next"} {!last && <Icon name="arrow-right" />}
        </Button>
      </div>
    </div>
  );
}
