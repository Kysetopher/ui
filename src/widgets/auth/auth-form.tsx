"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "../../primitives/action/button";
import { Icon } from "../../primitives/display/icon";
import { InputGroup, InputGroupAddon, InputGroupInput } from "../../primitives/form/input-group";
import { PasswordInput } from "../../primitives/form/password-input";
import { NewPasswordField } from "./password-rules";
import { passwordMeetsRules, type PasswordRule, DEFAULT_PASSWORD_RULES } from "./password-check";

export type AuthMode = "sign-in" | "sign-up" | "reset";
export type AuthValues = { email: string; password: string };

const COPY: Record<AuthMode, { title: string; submit: string }> = {
  "sign-in": { title: "Sign in", submit: "Sign in" },
  "sign-up": { title: "Create account", submit: "Create account" },
  reset: { title: "Reset password", submit: "Send reset link" },
};

export type AuthFormProps = {
  mode?: AuthMode;
  /** Receives the form values; throw or reject with an Error to show its message. The form shows a spinner until it settles. */
  onSubmit: (values: AuthValues) => void | Promise<void>;
  /** An error from outside (e.g. returned by a server action). */
  error?: string;
  title?: ReactNode;
  submitLabel?: string;
  /** Password rules for sign-up. */
  rules?: PasswordRule[];
  /** Ask twice on sign-up. */
  confirmPassword?: boolean;
  defaultEmail?: string;
  /** Under the form: "Forgot password?", "Create an account", terms, OAuth buttons... */
  footer?: ReactNode;
  className?: string;
};

/**
 * Sign-in / sign-up / reset form with no backend in it: the app supplies `onSubmit`.
 * Sign-up shows the password rules and blocks submit until they are met.
 */
export function AuthForm({ mode = "sign-in", onSubmit, error, title, submitLabel, rules = DEFAULT_PASSWORD_RULES, confirmPassword, defaultEmail = "", footer, className }: AuthFormProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [newValid, setNewValid] = useState(false);
  const [pending, setPending] = useState(false);
  const [thrown, setThrown] = useState<string | null>(null);
  const copy = COPY[mode];
  const shownError = thrown ?? error;
  const canSubmit = !pending && email.trim() !== "" && (mode === "reset" || (mode === "sign-up" ? newValid && passwordMeetsRules(password, rules) : password !== ""));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setPending(true);
    setThrown(null);
    try {
      await onSubmit({ email: email.trim(), password });
    } catch (err) {
      setThrown(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className={className ?? "flex w-full max-w-sm flex-col gap-3"} noValidate>
      <h2 className="text-lg font-semibold">{title ?? copy.title}</h2>
      <InputGroup>
        <InputGroupAddon><Icon name="mail" /></InputGroupAddon>
        <InputGroupInput name="email" type="email" autoComplete="email" placeholder="Email" required value={email} disabled={pending} onChange={(e) => setEmail(e.target.value)} className="pl-0" />
      </InputGroup>
      {mode === "sign-in" && (
        <PasswordInput name="password" placeholder="Password" autoComplete="current-password" required value={password} disabled={pending} onChange={(e) => setPassword(e.target.value)} />
      )}
      {mode === "sign-up" && (
        <NewPasswordField value={password} onChange={setPassword} rules={rules} confirm={confirmPassword} onValidChange={setNewValid} disabled={pending} />
      )}
      {shownError && (
        <p role="alert" className="text-sm text-bad">
          {shownError}
        </p>
      )}
      <Button type="submit" variant="primary" loading={pending} disabled={!canSubmit} className="w-full justify-center">
        {submitLabel ?? copy.submit}
      </Button>
      {footer && <div className="text-sm text-muted-foreground">{footer}</div>}
    </form>
  );
}
