"use client";

import { cn } from "../../lib/cn";
import { Button } from "../../primitives/action/button";
import { Icon } from "../../primitives/display/icon";
import { formatTime } from "./engine";

export type PlayButtonProps = {
  playing: boolean;
  onToggle: () => void;
  /** Names what plays, for screen readers: "Play <title>". */
  title?: string;
  /** md = the toolbar button; lg = the big button on a track's own page. */
  size?: "md" | "lg";
  /** primary (default) = filled; ghost = no fill, for rows. */
  variant?: "primary" | "ghost";
  loading?: boolean;
  disabled?: boolean;
  className?: string;
};

/** Play / pause in one button. */
export function PlayButton({ playing, onToggle, title, size = "md", variant = "primary", loading, disabled, className }: PlayButtonProps) {
  const what = title ? ` ${title}` : "";
  return (
    <Button
      variant={variant}
      size="icon"
      disabled={disabled}
      aria-label={playing ? `Pause${what}` : `Play${what}`}
      aria-busy={(loading && playing) || undefined}
      onClick={onToggle}
      className={cn(size === "lg" && "size-10 pointer-coarse:size-12", className)}
    >
      {loading && playing ? <Icon name="loader-circle" className="animate-spin" /> : <Icon name={playing ? "pause" : "play"} />}
    </Button>
  );
}

export type TransportControlsProps = {
  playing: boolean;
  onToggle: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  /** Shows the shuffle toggle when given. */
  shuffle?: boolean;
  onShuffle?: (on: boolean) => void;
  loading?: boolean;
  className?: string;
};

/** Shuffle · previous · play/pause · next. Buttons without a handler are left out. */
export function TransportControls({ playing, onToggle, onPrevious, onNext, shuffle, onShuffle, loading, className }: TransportControlsProps) {
  return (
    <div className={cn("flex items-center gap-1", className)}>
      {onShuffle && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Shuffle"
          aria-pressed={!!shuffle}
          onClick={() => onShuffle(!shuffle)}
          className={cn(shuffle && "text-foreground")}
        >
          <Icon name="shuffle" />
        </Button>
      )}
      {onPrevious && (
        <Button variant="ghost" size="icon" aria-label="Previous" onClick={onPrevious}>
          <Icon name="skip-back" />
        </Button>
      )}
      <PlayButton playing={playing} onToggle={onToggle} loading={loading} />
      {onNext && (
        <Button variant="ghost" size="icon" aria-label="Next" onClick={onNext}>
          <Icon name="skip-forward" />
        </Button>
      )}
    </div>
  );
}

/** "1:07" in the muted, fixed-width figures the players use. */
export function TimeLabel({ seconds, className }: { seconds: number; className?: string }) {
  return <span className={cn("shrink-0 text-xs tabular-nums text-muted-foreground", className)}>{formatTime(seconds)}</span>;
}
