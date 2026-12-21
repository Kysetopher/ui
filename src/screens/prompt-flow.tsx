"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { Button } from "../primitives/action/button";
import { Icon } from "../primitives/display/icon";
import { AnimatedIcon } from "../primitives/display/icon";
import { Input } from "../primitives/form/input";
import { PasswordInput } from "../primitives/form/password-input";

/** What the system asks for, the way greetd / PAM say it. `secret`: typed hidden. `visible`: typed in the open
 *  (a user name, a one-time code). `info` and `error`: a message to read; nothing is typed. */
export type Prompt = { kind: "secret" | "visible" | "info" | "error"; text: string };

export type PromptFlowProps = {
  /** The question now on screen; null while waiting for the next one (shows the spinner). */
  prompt: Prompt | null;
  /** The answer: the typed text, or null for an info / error message that was read. Several rounds are fine (2FA). */
  onRespond: (answer: string | null) => void;
  /** Messages already shown this round (an earlier error stays visible above the new question). */
  messages?: Prompt[];
  /** Who is signing in: "chris". */
  user?: ReactNode;
  /** Waiting on the system after an answer (checking the password). Disables the field. */
  busy?: boolean;
  /** Shown instead of everything while the sign-in succeeded, before the desktop appears. */
  welcome?: ReactNode;
  /** Button label for text prompts. Default "Sign in". */
  submitLabel?: string;
  /** Escape clears the typed text; with this it also goes back (to choose another user). */
  onCancel?: () => void;
  className?: string;
};

/**
 * A sign-in form driven by prompts instead of fixed fields: the host (greetd, or the harness sign-in in onboarding)
 * says what it wants next and `PromptFlow` asks for exactly that. Keyboard only: the field is focused, Enter sends,
 * Escape clears. No backend in here: the host owns the conversation.
 */
export function PromptFlow({ prompt, onRespond, messages = [], user, busy, welcome, submitLabel = "Sign in", onCancel, className }: PromptFlowProps) {
  const [value, setValue] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const typed = prompt?.kind === "secret" || prompt?.kind === "visible";

  // each new question starts empty and focused (a wrong password: the field is cleared, ready to retype)
  useEffect(() => {
    setValue("");
    if (!busy) (typed ? field.current : button.current)?.focus();
  }, [prompt, busy, typed]);

  const send = (e?: FormEvent) => {
    e?.preventDefault();
    if (busy || !prompt) return;
    if (typed) onRespond(value);
    else onRespond(null);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape") return;
    if (value) setValue("");
    else onCancel?.();
  };

  if (welcome) return <div className={cn("flex flex-col items-center gap-3 text-center", className)}>{welcome}</div>;

  const wrong = (messages.length ? messages[messages.length - 1] : prompt?.kind === "error" ? prompt : null)?.kind === "error";
  return (
    <form onSubmit={send} onKeyDown={onKey} className={cn("flex flex-col gap-3", className)}>
      {user && <div className="text-center text-lg font-medium text-foreground">{user}</div>}
      {messages.map((m, i) => (
        <Message key={i} prompt={m} />
      ))}
      {prompt && !typed && <Message prompt={prompt} />}
      {typed && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="prompt-flow-field" className="text-sm text-muted-foreground">{prompt!.text.replace(/:\s*$/, "")}</label>
          {prompt!.kind === "secret" ? (
            <PasswordInput ref={field} id="prompt-flow-field" value={value} onChange={(e) => setValue(e.target.value)} disabled={busy} invalid={wrong} autoComplete="off" autoFocus />
          ) : (
            <Input ref={field} id="prompt-flow-field" value={value} onChange={(e) => setValue(e.target.value)} disabled={busy} autoComplete="off" autoFocus />
          )}
        </div>
      )}
      <Button ref={button} type="submit" variant="primary" disabled={busy || !prompt || (typed && !value)}>
        {busy || !prompt ? <AnimatedIcon name="svg-spinners:180-ring" /> : null}
        {busy || !prompt ? "Checking…" : typed ? submitLabel : "Continue"}
      </Button>
    </form>
  );
}

function Message({ prompt }: { prompt: Prompt }) {
  const error = prompt.kind === "error";
  return (
    <p role={error ? "alert" : "status"} className={cn("flex items-start gap-2 text-sm", error ? "text-destructive" : "text-muted-foreground")}>
      <Icon name={error ? "circle-alert" : "info"} className="mt-0.5 shrink-0" />
      <span>{prompt.text}</span>
    </p>
  );
}
