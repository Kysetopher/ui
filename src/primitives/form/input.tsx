import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { useControl } from "../../registry/use-control";
import { Icon } from "../display/icon";
import type { IconName } from "../../lib/icons";

export type InputProps = ComponentProps<"input"> & {
  /** Leading icon (e.g. "search"). */
  icon?: IconName;
  /** What it holds is never for an agent (a key, a token): its value never leaves the page. Passwords always are. */
  neverRead?: boolean;
};

/** A filled text field, no border. `className` styles the wrapper. */
export function Input({ icon, className, neverRead, ...props }: InputProps) {
  const secret = neverRead || props.type === "password";
  // Announce the field; its text goes in only when values are allowed for the app (registry.ts), never if secret.
  const controlId = useControl({
    role: "textbox",
    name: props["aria-label"] ?? props.placeholder ?? props.name ?? "",
    state: { disabled: !!props.disabled },
    ...(secret ? { neverRead: true } : typeof props.value === "string" ? { value: props.value } : {}),
  });
  return (
    <div className={cn("relative flex items-center", className)}>
      {icon && <Icon name={icon} className="pointer-events-none absolute left-2 text-muted-foreground" />}
      <input
        className={cn(
          "h-7 w-full rounded-md pointer-coarse:h-10 pointer-coarse:text-base bg-secondary px-2 text-sm text-foreground outline-none placeholder:text-muted-foreground",
          "focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50",
          icon && "pl-7",
        )}
        data-control={controlId}
        {...props}
      />
    </div>
  );
}
