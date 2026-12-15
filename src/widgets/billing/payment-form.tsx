"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "../../primitives/action/button";

export type PaymentFormProps = {
  /** The payment fields: your provider's element, or plain inputs. This form doesn't know what they are. */
  children: ReactNode;
  /**
   * Runs on submit. Return `{ error }` to show a message under the fields and stay put; return nothing (or
   * `{}`) when it worked or the provider is redirecting. May throw: the message is shown.
   */
  onSubmit: () => Promise<{ error?: string } | void>;
  /** The button's label: "Pay $25", "Save card". */
  submitLabel: ReactNode;
  /** Keep the button off until the provider has loaded its fields. */
  disabled?: boolean;
  className?: string;
};

/** The form around a payment: the fields you pass, an error line, and a full-width submit that shows busy while `onSubmit` runs. */
export function PaymentForm({ children, onSubmit, submitLabel, disabled, className }: PaymentFormProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await onSubmit();
      if (result && result.error) setError(result.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className={`flex flex-col gap-4 ${className ?? ""}`}>
      {children}
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
      <Button type="submit" variant="primary" loading={busy} disabled={disabled || busy} className="w-full">{submitLabel}</Button>
    </form>
  );
}
