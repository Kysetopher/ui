"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "../action/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./dialog";
import { Input } from "../form/input";

export type ConfirmOptions = {
  title: string;
  description?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  /** Style the confirm button as destructive (delete, discard). */
  danger?: boolean;
};

export type PromptOptions = Omit<ConfirmOptions, "danger"> & {
  placeholder?: string;
  defaultValue?: string;
};

type Request =
  | { kind: "confirm"; options: ConfirmOptions; resolve: (v: boolean) => void }
  | { kind: "prompt"; options: PromptOptions; resolve: (v: string | null) => void };

let queue: Request[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
const current = () => queue[0];

function push(r: Request) {
  queue = [...queue, r];
  emit();
}
function settle() {
  queue = queue.slice(1);
  emit();
}

/** Ask a yes/no question. Resolves true on confirm, false on cancel / Escape. Needs <DialogHost /> mounted once. */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => push({ kind: "confirm", options, resolve }));
}

/** Ask for one line of text. Resolves the trimmed text, or null on cancel / Escape. Needs <DialogHost />. */
export function prompt(options: PromptOptions): Promise<string | null> {
  return new Promise((resolve) => push({ kind: "prompt", options, resolve }));
}

/** Mount once near the app root: renders the dialogs that confirm() and prompt() open. */
export function DialogHost() {
  const req = useSyncExternalStore(subscribe, current, current);
  if (!req) return null;
  return req.kind === "confirm" ? <ConfirmDialog key={queue.length + req.options.title} req={req} /> : <PromptDialog key={queue.length + req.options.title} req={req} />;
}

function ConfirmDialog({ req }: { req: Extract<Request, { kind: "confirm" }> }) {
  const { title, description, confirmText = "Confirm", cancelText = "Cancel", danger } = req.options;
  const done = (v: boolean) => {
    req.resolve(v);
    settle();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && done(false)}>
      <DialogContent hideClose className="max-w-sm">
        <DialogHeader className="border-b-0 pb-0 pr-0">
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <DialogFooter className="border-t-0 pt-0">
          <Button onClick={() => done(false)}>{cancelText}</Button>
          <Button variant={danger ? "danger" : "primary"} autoFocus onClick={() => done(true)}>
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PromptDialog({ req }: { req: Extract<Request, { kind: "prompt" }> }) {
  const { title, description, placeholder, defaultValue = "", confirmText = "OK", cancelText = "Cancel" } = req.options;
  const [value, setValue] = useState(defaultValue);
  const done = (v: string | null) => {
    req.resolve(v);
    settle();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value.trim()) done(value.trim());
  };
  return (
    <Dialog open onOpenChange={(o) => !o && done(null)}>
      <DialogContent hideClose className="max-w-sm">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader className="border-b-0 pb-0 pr-0">
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          <Input autoFocus value={value} placeholder={placeholder} onChange={(e) => setValue(e.target.value)} onFocus={(e) => e.target.select()} />
          <DialogFooter className="border-t-0 pt-0">
            <Button type="button" onClick={() => done(null)}>
              {cancelText}
            </Button>
            <Button type="submit" variant="primary" disabled={!value.trim()}>
              {confirmText}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
