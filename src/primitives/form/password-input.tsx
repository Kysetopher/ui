"use client";

import { useState, type ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";
import { useControl } from "../../registry/use-control";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./input-group";

export type PasswordInputProps = Omit<ComponentProps<"input">, "type"> & {
  /** Start with the text visible. */
  defaultVisible?: boolean;
  invalid?: boolean;
  /** Class for the surrounding bar. */
  groupClassName?: string;
  /** Label of the toggle while hidden / shown (for translations, or to tell two fields apart). */
  showLabel?: string;
  hideLabel?: string;
};

/** A password field with a lock icon and a show/hide toggle. */
export function PasswordInput({ defaultVisible = false, invalid, groupClassName, showLabel = "Show password", hideLabel = "Hide password", className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(defaultVisible);
  // Listed so an agent knows the field is there; a password's value never leaves the page (registry.ts).
  useControl({ role: "textbox", name: props["aria-label"] ?? props.placeholder ?? "Password", neverRead: true, state: { disabled: !!props.disabled } });
  return (
    <InputGroup invalid={invalid} className={groupClassName}>
      <InputGroupAddon><Icon name="lock" /></InputGroupAddon>
      <InputGroupInput {...props} type={visible ? "text" : "password"} className={cn("pl-0", className)} />
      <InputGroupAddon align="end">
        <InputGroupButton aria-label={visible ? hideLabel : showLabel} title={visible ? hideLabel : showLabel} onClick={() => setVisible((v) => !v)}>
          <Icon name={visible ? "eye-off" : "eye"} />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
