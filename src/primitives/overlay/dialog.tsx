import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";
import { ScrollArea } from "../scroll/scroll-area";

/** A modal built on Radix Dialog: focus trap, Escape to close, scroll lock. `placement="right"` makes it a side panel (a "sheet"). */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export type DialogContentProps = ComponentProps<typeof DialogPrimitive.Content> & {
  /** center (default): a modal in the middle. right: a full-height side panel. */
  placement?: "center" | "right";
  /** Drop the built-in close button (when the content has its own). */
  hideClose?: boolean;
};

export function DialogContent({ className, children, placement = "center", hideClose, ...props }: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/60 data-[state=open]:animate-[ui-fade-in_150ms]" />
      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 flex flex-col gap-4 border-border bg-card p-4 sm:p-6 text-card-foreground shadow-popup outline-none",
          placement === "right"
            ? "inset-y-0 right-0 w-full max-w-4xl border-l data-[state=open]:animate-[ui-slide-in_200ms_ease-out]"
            : "left-1/2 top-1/2 max-h-[90dvh] w-[calc(100%-1rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border",
          className,
        )}
        {...props}
      >
        {children}
        {!hideClose && (
          <DialogPrimitive.Close
            aria-label="Close"
            className="absolute right-3 top-3 flex size-7 pointer-coarse:size-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring active:bg-pressed active:transition-none"
          >
            <Icon name="x" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1 border-b border-border pb-4 pr-8", className)} {...props} />;
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn("text-lg font-semibold tracking-tight", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

/** Action row at the bottom: right-aligned. */
export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex justify-end gap-2 border-t border-border pt-4", className)} {...props} />;
}

/** The scroll area inside a Dialog or side sheet: the one place its content scrolls. Header/footer stay put. */
export function DialogBody({ className, children, padding = true }: { className?: string; children: React.ReactNode; padding?: boolean }) {
  return (
    <ScrollArea className={cn("min-h-0 flex-1", className)}>
      <div className={padding ? "px-0.5" : undefined}>{children}</div>
    </ScrollArea>
  );
}
