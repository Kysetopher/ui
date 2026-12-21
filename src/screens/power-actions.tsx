"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "../lib/cn";
import { Button } from "../primitives/action/button";
import { Icon, type IconProps } from "../primitives/display/icon";

export type PowerAction = "logout" | "restart" | "poweroff";

const DEFAULTS: Record<PowerAction, { label: string; icon: IconProps["name"] }> = {
  logout: { label: "Log out", icon: "log-out" },
  restart: { label: "Restart", icon: "rotate-ccw" },
  poweroff: { label: "Power off", icon: "power" },
};

export type PowerActionsProps = {
  /** Which buttons, in order. A login screen has no "Log out": pass ["restart", "poweroff"]. */
  actions?: PowerAction[];
  onAction: (action: PowerAction) => void;
  /** Ask to press twice (the label turns into "Press again") for these. Default: restart and power off. */
  confirm?: PowerAction[];
  disabled?: boolean;
  /** Show the words next to the icons. Default: icons only, the words are the tooltip and the accessible name. */
  labels?: boolean;
  className?: string;
};

/**
 * Log out / Restart / Power off as quiet Lucide icon buttons. Nothing happens on a stray click: the actions that end
 * the session ask for a second press within three seconds. No backend in here: `onAction` is the app's.
 */
export function PowerActions({ actions = ["logout", "restart", "poweroff"], onAction, confirm = ["restart", "poweroff"], disabled, labels, className }: PowerActionsProps) {
  const [armed, setArmed] = useState<PowerAction | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = (a: PowerAction) => {
    clearTimeout(timer.current);
    if (confirm.includes(a) && armed !== a) {
      setArmed(a);
      timer.current = setTimeout(() => setArmed(null), 3000);
      return;
    }
    setArmed(null);
    onAction(a);
  };
  return (
    <div role="toolbar" aria-label="Power" className={cn("flex items-center gap-1", className)}>
      {actions.map((a) => {
        const { label, icon } = DEFAULTS[a];
        const ask = armed === a;
        return (
          <Button key={a} variant={ask ? "default" : "ghost"} size={labels || ask ? "md" : "icon"} disabled={disabled} title={ask ? `Press again to ${label.toLowerCase()}` : label} aria-label={label} onClick={() => press(a)} onBlur={() => armed === a && setArmed(null)}>
            <Icon name={icon} />
            {(labels || ask) && <span>{ask ? "Press again" : label}</span>}
          </Button>
        );
      })}
    </div>
  );
}
