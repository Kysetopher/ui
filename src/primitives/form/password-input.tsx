import { useState, type ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./input-group";

export type PasswordInputProps = Omit<ComponentProps<"input">, "type"> & {
  /** Start with the text visible. */
  defaultVisible?: boolean;
  invalid?: boolean;
  /** Class for the surrounding bar. */
  groupClassName?: string;
};

/** A password field with a lock icon and a show/hide toggle. */
export function PasswordInput({ defaultVisible = false, invalid, groupClassName, className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(defaultVisible);
  return (
    <InputGroup invalid={invalid} className={groupClassName}>
      <InputGroupAddon><Icon name="lock" /></InputGroupAddon>
      <InputGroupInput {...props} type={visible ? "text" : "password"} className={cn("pl-0", className)} />
      <InputGroupAddon align="end">
        <InputGroupButton aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible((v) => !v)}>
          <Icon name={visible ? "eye-off" : "eye"} />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
