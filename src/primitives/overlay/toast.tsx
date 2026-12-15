"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";
import type { IconName } from "../../lib/icons";

export type ToastTone = "info" | "good" | "bad";

const TONES: Record<ToastTone, { icon: IconName; icon_class: string; border: string }> = {
  info: { icon: "info", icon_class: "text-info", border: "border-border" },
  good: { icon: "circle-check", icon_class: "text-good", border: "border-good/30" },
  bad: { icon: "circle-alert", icon_class: "text-bad", border: "border-bad/40" },
};

export type ToastCardProps = {
  title: ReactNode;
  body?: ReactNode;
  tone?: ToastTone;
  /** Shows a dismiss button. */
  onClose?: () => void;
  className?: string;
};

/** One notification card. Use it directly, or through ToastProvider / useToast. */
export function ToastCard({ title, body, tone = "info", onClose, className }: ToastCardProps) {
  const t = TONES[tone];
  return (
    <div
      role={tone === "bad" ? "alert" : "status"}
      className={cn("pointer-events-auto flex gap-3 rounded-lg border bg-popover p-3 text-popover-foreground shadow-popup animate-[ui-slide-up_200ms_ease-out]", t.border, className)}
    >
      <Icon name={t.icon} className={cn("mt-0.5", t.icon_class)} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        {body && <div className="mt-0.5 whitespace-pre-line text-xs text-muted-foreground">{body}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="flex size-5 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:bg-pressed active:transition-none"
        >
          <Icon name="x" size="sm" />
        </button>
      )}
    </div>
  );
}

export type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

const POSITION_CLASS: Record<ToastPosition, string> = {
  "top-left": "left-4 top-4 items-start",
  "top-center": "left-1/2 top-4 -translate-x-1/2 items-center",
  "top-right": "right-4 top-4 items-end",
  "bottom-left": "bottom-4 left-4 items-start",
  "bottom-center": "bottom-4 left-1/2 -translate-x-1/2 items-center",
  "bottom-right": "bottom-4 right-4 items-end",
};
const POSITIONS = Object.keys(POSITION_CLASS) as ToastPosition[];

/** Fixed stack in a screen corner or edge (bottom-right by default). */
export function ToastViewport({ children, position = "bottom-right" }: { children: ReactNode; position?: ToastPosition }) {
  return <div className={cn("pointer-events-none fixed z-[80] flex w-96 max-w-[calc(100vw-2rem)] flex-col gap-2", POSITION_CLASS[position])}>{children}</div>;
}

export type ToastOptions = {
  title: ReactNode;
  body?: ReactNode;
  tone?: ToastTone;
  /** How long it stays, in ms. Default 6000 (12000 for errors). */
  durationMs?: number;
  /** Which part of the screen. Default bottom-right. */
  position?: ToastPosition;
  /** Rich content shown in place of `body`. */
  content?: ReactNode;
};
type Toast = ToastOptions & { id: number };
const Ctx = createContext<{ push: (t: ToastOptions) => void }>({ push: () => {} });

/** Wrap the app once; then `useToast().push({ title, body, tone, position, durationMs })`. Errors stay longer. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: number) => setToasts((s) => s.filter((x) => x.id !== id));
  const push = useCallback((t: ToastOptions) => {
    const id = Date.now() + Math.random();
    setToasts((s) => [...s, { ...t, id }]);
    setTimeout(() => setToasts((s) => s.filter((x) => x.id !== id)), t.durationMs ?? (t.tone === "bad" ? 12000 : 6000));
  }, []);
  return (
    <Ctx.Provider value={{ push }}>
      {children}
      {POSITIONS.map((pos) => {
        const here = toasts.filter((t) => (t.position ?? "bottom-right") === pos);
        return here.length ? (
          <ToastViewport key={pos} position={pos}>
            {here.map((t) => (
              <ToastCard key={t.id} title={t.title} body={t.content ?? t.body} tone={t.tone} onClose={() => dismiss(t.id)} />
            ))}
          </ToastViewport>
        ) : null;
      })}
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
