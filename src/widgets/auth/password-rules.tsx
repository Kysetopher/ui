"use client";

import { useId, useState } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../../primitives/display/icon";
import { PasswordInput } from "../../primitives/form/password-input";
import { DEFAULT_PASSWORD_RULES, passwordMeetsRules, type PasswordRule } from "./password-check";

export type NewPasswordFieldProps = {
  value?: string;
  onChange?: (value: string) => void;
  name?: string;
  placeholder?: string;
  rules?: PasswordRule[];
  /** Adds a second "Confirm" box that must match. */
  confirm?: boolean;
  /** Called with whether every rule is met and (if `confirm`) the two boxes match. */
  onValidChange?: (valid: boolean) => void;
  disabled?: boolean;
};

/** A new-password box with its rules listed underneath, each ticked off as it is met. Works controlled or not. */
export function NewPasswordField({ value, onChange, name = "password", placeholder = "New password", rules = DEFAULT_PASSWORD_RULES, confirm, onValidChange, disabled }: NewPasswordFieldProps) {
  const id = useId();
  const [inner, setInner] = useState("");
  const [again, setAgain] = useState("");
  const password = value ?? inner;
  const mismatch = !!confirm && again !== "" && again !== password;

  const report = (p: string, a: string) => onValidChange?.(passwordMeetsRules(p, rules) && (!confirm || a === p));
  const setPassword = (p: string) => { setInner(p); onChange?.(p); report(p, again); };

  return (
    <div className="flex flex-col gap-2">
      <PasswordInput name={name} placeholder={placeholder} autoComplete="new-password" value={password} disabled={disabled} aria-describedby={id} onChange={(e) => setPassword(e.target.value)} />
      {confirm && (
        <PasswordInput
          placeholder="Confirm new password"
          autoComplete="new-password"
          value={again}
          disabled={disabled}
          invalid={mismatch}
          onChange={(e) => { setAgain(e.target.value); report(password, e.target.value); }}
        />
      )}
      <ul id={id} aria-label="Password requirements" className="flex flex-col gap-0.5 text-xs">
        {rules.map((rule) => {
          const met = rule.test(password);
          return (
            <li key={rule.label} className={cn("flex items-center gap-1.5", met ? "text-good" : "text-muted-foreground")}>
              <Icon name={met ? "circle-check" : "circle"} size="sm" aria-hidden="true" />
              <span>
                {rule.label}
                <span className="sr-only">{met ? " (met)" : " (not met yet)"}</span>
              </span>
            </li>
          );
        })}
        {mismatch && (
          <li className="flex items-center gap-1.5 text-bad">
            <Icon name="circle-alert" size="sm" aria-hidden="true" />
            The passwords don't match
          </li>
        )}
      </ul>
    </div>
  );
}
