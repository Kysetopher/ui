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
      className={cn("pointer-events-auto flex gap-3 rounded-lg border bg-popover p-3 text-popover-foreground shadow-xl animate-[ui-slide-up_200ms_ease-out]", t.border, className)}
    >
      <Icon name={t.icon} className={cn("mt-0.5", t.icon_class)} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        {body && <p className="mt-0.5 whitespace-pre-line text-xs text-muted-foreground">{body}</p>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="flex size-5 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <Icon name="x" size="sm" />
        </button>
      )}
    </div>
  );
}

/** Fixed stack in the bottom-right corner. */
export function ToastViewport({ children }: { children: ReactNode }) {
  return <div className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-96 max-w-[calc(100vw-2rem)] flex-col gap-2">{children}</div>;
}

type Toast = { id: number; title: ReactNode; body?: ReactNode; tone?: ToastTone };
const Ctx = createContext<{ push: (t: Omit<Toast, "id">) => void }>({ push: () => {} });

/** Wrap the app once; then `useToast().push({ title, body, tone })`. Errors stay longer. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: number) => setToasts((s) => s.filter((x) => x.id !== id));
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((s) => [...s, { ...t, id }]);
    setTimeout(() => setToasts((s) => s.filter((x) => x.id !== id)), t.tone === "bad" ? 12000 : 6000);
  }, []);
  return (
    <Ctx.Provider value={{ push }}>
      {children}
      <ToastViewport>
        {toasts.map((t) => (
          <ToastCard key={t.id} title={t.title} body={t.body} tone={t.tone} onClose={() => dismiss(t.id)} />
        ))}
      </ToastViewport>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
