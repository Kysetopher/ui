"use client";

import { useState } from "react";
import { Badge } from "../display/badge";
import { cn } from "../../lib/cn";

export type TagInputProps = {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  className?: string;
  /** Reject a candidate (e.g. `(v) => /^\d{5}$/.test(v)`). Invalid drafts stay in the box, shown as invalid. */
  validate?: (candidate: string) => boolean;
  /** Runs before validate/dedupe. Defaults to trimming. */
  normalize?: (raw: string) => string;
  /** Extra keys that commit the draft besides Enter (default: comma). */
  separators?: string[];
  "aria-label"?: string;
};

/** Multi-value entry: type, then Enter / comma / blur turns the draft into a removable tag. Backspace on an empty box removes the last tag. */
export function TagInput({ value, onChange, placeholder, className, validate, normalize = (r) => r.trim(), separators = [","], "aria-label": ariaLabel }: TagInputProps) {
  const [draft, setDraft] = useState("");

  const commit = () => {
    const tag = normalize(draft);
    if (!tag) return setDraft("");
    if (validate && !validate(tag)) return;
    if (!value.includes(tag)) onChange([...value, tag]);
    setDraft("");
  };
  const invalid = draft.length > 0 && !!validate && !validate(normalize(draft));

  return (
    <div
      className={cn(
        "flex min-h-7 pointer-coarse:min-h-10 flex-wrap items-center gap-1 rounded-md bg-secondary px-1.5 py-1 text-sm",
        "has-[input:focus-visible]:ring-1 has-[input:focus-visible]:ring-ring",
        className,
      )}
    >
      {value.map((tag) => (
        <Badge key={tag} onRemove={() => onChange(value.filter((v) => v !== tag))} removeLabel={`Remove ${tag}`}>
          {tag}
        </Badge>
      ))}
      <input
        value={draft}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        placeholder={value.length === 0 ? placeholder : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter" || separators.includes(e.key)) {
            e.preventDefault();
            commit();
          } else if (e.key === "Backspace" && draft === "" && value.length) onChange(value.slice(0, -1));
        }}
        className={cn("min-w-24 flex-1 bg-transparent px-1 outline-none placeholder:text-muted-foreground", invalid && "text-destructive")}
      />
    </div>
  );
}
