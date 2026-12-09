import { cn } from "../../lib/cn";
import { Icon, type IconProps } from "./icon";

/** A spinning loader (the same one Button shows for `loading`). */
export function Spinner({ className, ...props }: Omit<IconProps, "name">) {
  return <Icon name="loader-circle" role="status" aria-label="Loading" className={cn("animate-spin text-muted-foreground", className)} {...props} />;
}
