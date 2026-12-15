"use client";

import { forwardRef, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "../display/icon";
import type { IconName } from "../../lib/icons";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./input-group";
import { cn } from "../../lib/cn";

export type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Called on Enter, e.g. to open the first result. */
  onSubmit?: () => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  /** Leading icon. Default "search". */
  icon?: IconName;
  /** Replace the icon with a spinner while a search runs. */
  loading?: boolean;
  /** Extra controls at the right (a mode switch, a filter button). */
  trailing?: ReactNode;
  autoFocus?: boolean;
  className?: string;
  "aria-label"?: string;
};

/**
 * THE search box: used in every sidebar, panel and page. Search icon, text, clear button.
 * Escape or the clear button empties it; Enter calls `onSubmit`.
 */
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  { value, onChange, placeholder = "Search", onSubmit, onKeyDown, icon = "search", loading, trailing, autoFocus, className, "aria-label": ariaLabel },
  ref,
) {
  return (
    <InputGroup className={className}>
      <InputGroupAddon>
        <Icon name={loading ? "loader-circle" : icon} className={cn(loading && "animate-spin")} />
      </InputGroupAddon>
      <InputGroupInput
        ref={ref}
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        autoFocus={autoFocus}
        className="pl-0"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.defaultPrevented) return;
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          } else if (e.key === "Enter") onSubmit?.();
        }}
      />
      {value && (
        <InputGroupAddon align="end">
          <InputGroupButton aria-label="Clear search" onClick={() => onChange("")}>
            <Icon name="x" />
          </InputGroupButton>
        </InputGroupAddon>
      )}
      {trailing && <InputGroupAddon align="end">{trailing}</InputGroupAddon>}
    </InputGroup>
  );
});
