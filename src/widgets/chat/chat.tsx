"use client";

import { getIcon } from "@iconify/react";
import { useCallback, useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "../../primitives/action/button";
import { cn } from "../../lib/cn";
import { parseRefs, refText, type DragRef } from "../../lib/drag-ref";
import { RefChip } from "../../refs/ref-chip";
import { useRefDrop } from "../../lib/use-ref-drop";
import { Badge } from "../../primitives/display/badge";
import { Icon } from "../../primitives/display/icon";
import { ScrollArea } from "../../primitives/scroll/scroll-area";
import { Spinner } from "../../primitives/display/spinner";
import { InputGroup, InputGroupAddon, InputGroupTextarea } from "../../primitives/form/input-group";

/** How close to the bottom (px) still counts as "at the bottom", so a pixel of rounding doesn't unpin the view. */
const PIN_THRESHOLD_PX = 48;

export type ChatLogProps = {
  children: ReactNode;
  className?: string;
  /** Set to a new value whenever the user sends, to jump back to the bottom (e.g. the message count). Optional: growth is followed anyway while pinned. */
  repinOn?: unknown;
};

/**
 * The message list. It stays pinned to the bottom while the reader is at the bottom and stays put when they
 * have scrolled up, showing "Jump to latest" instead of yanking them down. Pinning follows content *size*
 * (a ResizeObserver), so a typing indicator, cards and wrapped replies all keep it pinned.
 * Give it a height: className="min-h-0 flex-1".
 */
export function ChatLog({ children, className, repinOn }: ChatLogProps) {
  const scrollRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const [showJump, setShowJump] = useState(false);

  const toBottom = useCallback((behavior: ScrollBehavior = "auto") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    pinned.current = true;
    setShowJump(false);
  }, []);

  useEffect(() => {
    const content = contentRef.current;
    const scroller = scrollRef.current;
    if (!content) return;
    const observer = new ResizeObserver(() => (pinned.current ? toBottom() : setShowJump(true)));
    observer.observe(content);
    if (scroller) observer.observe(scroller);
    return () => observer.disconnect();
  }, [toBottom]);

  useEffect(() => {
    if (repinOn !== undefined) toBottom();
  }, [repinOn, toBottom]);

  return (
    <div className={cn("relative min-h-0 flex-1", className)}>
      <ScrollArea
        className="h-full"
        style={{ maxHeight: "100%" }}
        scrollableNodeProps={{
          ref: scrollRef,
          className: "overscroll-contain",
          onScroll: () => {
            const el = scrollRef.current;
            if (!el) return;
            pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight <= PIN_THRESHOLD_PX;
            if (pinned.current) setShowJump(false);
          },
        }}
      >
        <div ref={contentRef} role="log" aria-live="polite" aria-relevant="additions" className="flex flex-col gap-3 p-3 text-sm">
          {children}
        </div>
      </ScrollArea>
      {showJump && (
        <Button onClick={() => toBottom("smooth")} icon="arrow-down" className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full">
          Jump to latest
        </Button>
      )}
    </div>
  );
}

export type ChatMessageProps = {
  role: "user" | "assistant";
  children: ReactNode;
  className?: string;
};

/** The tail at a bubble's bottom corner on its outer side (right for the user's, left for a reply): a wedge hanging off
 *  that edge, its outer edge running down to the tip. */
const TAIL = { right: "polygon(0 0, 100% 100%, 0 100%)", left: "polygon(100% 0, 100% 100%, 0 100%)" };

/**
 * One message in a bubble with a WhatsApp-style tail on its outer side: the user's sits right in a
 * filled bubble, its tail off the bottom-right corner; the assistant's, or another person's, sits left
 * with room for cards inside (a paragraph plus <ChatSuggestions /> or <ChatChoices />), its tail off
 * the bottom-left. The tail sits in a gutter the wrapper reserves on that side, so it never overlaps
 * the next message. Text wraps anywhere, so a long word
 * never widens the panel.
 */
export function ChatMessage({ role, children, className }: ChatMessageProps) {
  const mine = role === "user";
  const fill = mine ? "bg-secondary" : "bg-card";
  return (
    <div className={cn("flex flex-col", mine ? "max-w-[85%] self-end pr-2.5" : "max-w-[92%] self-start pl-2.5", className)}>
      <div className={cn("relative flex flex-col gap-2 whitespace-pre-wrap px-4 py-2.5 text-foreground [overflow-wrap:anywhere]", fill)}>
        {children}
        <span aria-hidden className={cn("absolute bottom-0 h-3 w-2.5", mine ? "left-full" : "right-full", fill)} style={{ clipPath: mine ? TAIL.right : TAIL.left }} />
      </div>
    </div>
  );
}

/** "Thinking…" with a spinner, shown while a reply is on its way. */
export function ChatThinking({ label = "Thinking…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground" aria-label="Assistant is typing">
      <Spinner />
      {label}
    </div>
  );
}

/** A failed turn: the message and, when `onRetry` is given, a Retry button. */
export function ChatError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 text-xs text-destructive">
      <span className="[overflow-wrap:anywhere]">{message}</span>
      {onRetry && <Button onClick={onRetry}>Retry</Button>}
    </div>
  );
}

export type ChatSuggestionsProps = {
  items: string[];
  /** Called with the tapped text, to send as the user's next message. */
  onPick: (text: string) => void;
  /** Stack them as a column (an empty chat's examples) instead of a wrapped row of chips. */
  stacked?: boolean;
  className?: string;
};

/** Tappable suggested replies under a message, or example prompts in an empty chat. */
export function ChatSuggestions({ items, onPick, stacked, className }: ChatSuggestionsProps) {
  return (
    <div className={cn("flex gap-1.5", stacked ? "flex-col items-start" : "flex-wrap", className)} aria-label="Suggested replies">
      {items.map((item) => (
        <Badge key={item} size="md" onClick={() => onPick(item)} className={cn("text-foreground", stacked && "h-auto whitespace-normal py-1.5 text-left")}>
          {item}
        </Badge>
      ))}
    </div>
  );
}

export type ChatChoice = {
  id: string;
  title: ReactNode;
  /** Right-aligned, muted (a count, a score). */
  meta?: ReactNode;
  /** Small label/value pairs under the title. */
  details?: { label: string; value: ReactNode }[];
};

export type ChatChoicesProps = {
  choices: ChatChoice[];
  onPick: (choice: ChatChoice) => void;
  /** Number them 1., 2., … (a ranking). */
  ranked?: boolean;
  /** Footnote under the list. */
  note?: ReactNode;
  className?: string;
};

/**
 * Options inside a reply, as cards the user can pick from (ranked areas, candidate matches). The picked one
 * shows a check. Every figure on a card should come from your data, not from the model.
 */
export function ChatChoices({ choices, onPick, ranked, note, className }: ChatChoicesProps) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <ol className={cn("flex flex-col gap-1.5", className)}>
      {choices.map((choice, index) => (
        <li key={choice.id}>
          <button
            type="button"
            aria-pressed={picked === choice.id}
            onClick={() => {
              setPicked(choice.id);
              onPick(choice);
            }}
            className="flex w-full flex-col gap-1 rounded-md bg-secondary px-3 py-2 text-left text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring active:bg-pressed active:transition-none"
          >
            <span className="flex items-center gap-1.5 text-xs font-medium">
              {ranked && <span className="tabular-nums text-muted-foreground">{index + 1}.</span>}
              <span className="min-w-0 flex-1 truncate">{choice.title}</span>
              {choice.meta != null && <span className="shrink-0 font-normal tabular-nums text-muted-foreground">{choice.meta}</span>}
              {picked === choice.id && <Icon name="check" size="sm" aria-label="Selected" className="shrink-0" />}
            </span>
            {choice.details && choice.details.length > 0 && (
              <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                {choice.details.map((d) => (
                  <span key={d.label}>
                    {d.label} <span className="tabular-nums text-foreground">{d.value}</span>
                  </span>
                ))}
              </span>
            )}
          </button>
        </li>
      ))}
      {note && <li className="text-[11px] text-muted-foreground">{note}</li>}
    </ol>
  );
}

export type ChatComposerProps = {
  onSend: (text: string) => void;
  /** A reply is in flight: Send shows a spinner and can't be pressed. */
  busy?: boolean;
  placeholder?: string;
  maxLength?: number;
  /** Controlled text, for apps that read it (autocomplete). Omit to let the composer own it. */
  value?: string;
  onValueChange?: (value: string) => void;
  /** Runs first on every key press; call preventDefault() to take the key (an open suggestion list). */
  onKeyDown?: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  /** Rendered above the field (a dropdown of matches, attachments). */
  above?: ReactNode;
  /** The textarea's ref, to focus it or read the caret. */
  textareaRef?: React.Ref<HTMLTextAreaElement>;
  /** Something dragged in (a task, an event: lib/drag-ref) carries refs. Without it, their text goes in the message
   * (`task:5b54b2db "Title"`) where it's dropped; with it, the app takes them (as attachments, say). */
  onDropRefs?: (refs: DragRef[]) => void;
  /** The refs in the text shown as chips over the field (hover: what it is; ✕ takes it out). Default true. */
  refChips?: boolean;
  className?: string;
} & Pick<ComponentProps<"textarea">, "onSelect" | "role" | "aria-expanded" | "aria-controls" | "aria-activedescendant" | "aria-autocomplete">;

/**
 * The message box. It grows with its text to a cap and then scrolls; Enter sends, Shift+Enter is a new line,
 * and Enter never sends mid-IME-composition. It sits outside the log, so it is always visible.
 */
export function ChatComposer({ onSend, busy, placeholder = "Message…", maxLength, value, onValueChange, onKeyDown, above, textareaRef, onDropRefs, refChips = true, className, ...aria }: ChatComposerProps) {
  const [own, setOwn] = useState("");
  const text = value ?? own;
  const setText = (v: string) => (onValueChange ? onValueChange(v) : setOwn(v), value === undefined && setOwn(v));

  const send = () => {
    if (!text.trim() || busy) return;
    onSend(text);
    setText("");
  };

  // what dropped refs carried (a task's status, a model's windows), so their chips show it: the text only has ids
  const [dropped, setDropped] = useState<Record<string, DragRef>>({});
  // a drop on the field itself inserts the text at the caret (useRefDrop does that); one beside it goes at the end
  const drop = useRefDrop({
    passThrough: !onDropRefs, // the hook puts the text in the field it lands on
    onDrop: (refs, event) => {
      setDropped((d) => ({ ...d, ...Object.fromEntries(refs.filter((r) => r.data).map((r) => [`${r.kind}:${r.id}`, r])) }));
      if (onDropRefs) return onDropRefs(refs);
      if (event.target instanceof HTMLTextAreaElement) return;
      event.preventDefault();
      setText(`${text}${text && !/\s$/.test(text) ? " " : ""}${refs.map(refText).join(" ")} `);
    },
  });

  // the refs in it stay as text (what the agent reads); over the field they show as what they are
  const refs = refChips ? parseRefs(text) : [];
  const removeRef = (ref: DragRef) => {
    for (const t of [refText(ref), refText({ kind: ref.kind, id: ref.id })]) {
      const i = text.indexOf(t);
      if (i >= 0) return setText((text.slice(0, i) + text.slice(i + t.length)).replace(/ {2,}/g, " ").replace(/^ /, ""));
    }
  };

  const left = maxLength ? maxLength - text.length : Infinity;
  const nearLimit = left <= 50;

  return (
    <form
      className={cn("relative shrink-0 border-t border-border p-3", className)}
      {...drop.props}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      {above}
      {refs.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5" aria-label="In this message">
          {refs.map((ref, i) => <RefChip key={`${ref.kind}:${ref.id}:${i}`} value={dropped[`${ref.kind}:${ref.id}`] ?? ref} onRemove={() => removeRef(ref)} />)}
        </div>
      )}
      {nearLimit && (
        <div role="status" aria-live="polite" className={cn("pointer-events-none absolute bottom-full right-6 rounded-t-md bg-secondary px-3 py-1 text-xs", left === 0 ? "text-destructive" : "text-muted-foreground")}>
          {left} characters remaining
        </div>
      )}
      {/* One bar: the field and the send button are a single filled control that shares one focus ring. */}
      <InputGroup className={cn("h-auto min-h-8 items-end", drop.over && "ring-1 ring-ring")}>
        <InputGroupTextarea
          ref={textareaRef}
          value={text}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-label={placeholder}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented) return;
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
          {...aria}
        />
        {/* The whole right end is the button, so hovering anywhere on it lights the full height, not just the icon. */}
        <InputGroupAddon align="end" className="self-stretch p-0">
          <SendButton ready={!!text.trim()} busy={busy} />
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}

/**
 * The send button. On hover the whole right end fills with the theme's primary colour and the arrow is
 * cut out of it (hollow), so the bar's own background shows through the arrow.
 */
function SendButton({ ready, busy }: { ready: boolean; busy?: boolean }) {
  const name = ready ? "arrow-up" : "minus";
  const [stroke, setStroke] = useState("2");
  useEffect(() => setStroke(getComputedStyle(document.documentElement).getPropertyValue("--icon-stroke").trim() || "2"), []);
  const body = getIcon(`lucide:${name}`)?.body ?? "";
  const url = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="stroke-width:${stroke}">${body}</svg>`)}")`;
  const hole = { WebkitMaskImage: `${url}, linear-gradient(#000 0 0)`, maskImage: `${url}, linear-gradient(#000 0 0)`, WebkitMaskSize: "16px 16px, 100% 100%", maskSize: "16px 16px, 100% 100%", WebkitMaskPosition: "center, 0 0", maskPosition: "center, 0 0", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat", WebkitMaskComposite: "xor", maskComposite: "exclude" } as const;
  return (
    <button
      type="submit"
      disabled={!ready || busy}
      aria-label="Send (Enter). New line with Shift+Enter."
      className="group relative flex h-full w-10 items-center justify-center rounded-r-md text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none"
    >
      {busy ? <Spinner /> : <Icon name={name} className="group-hover:invisible" />}
      {!busy && <span aria-hidden="true" style={hole} className="absolute inset-0 rounded-r-md bg-primary opacity-0 transition-opacity group-hover:opacity-100" />}
    </button>
  );
}
