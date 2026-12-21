"use client";

import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type ScreenShellProps = {
  /** Full-bleed behind everything: a `<Splash name="…" />` from @chris/ui/splash, an image, an animation. */
  background?: ReactNode;
  /** Above the content, centred: the machine's mark. ui is unbranded: the app plugs its own logo in here. */
  logo?: ReactNode;
  /** The screen's content, centred (a PromptFlow, an OnboardingFlow...). */
  children: ReactNode;
  /** Bottom left, usually a <Clock />. */
  footerStart?: ReactNode;
  /** Bottom right, usually <PowerActions />. */
  footerEnd?: ReactNode;
  className?: string;
};

/**
 * A full-screen page outside any app window: background, centred content, a footer row. No sidebar, no header (AppShell
 * and Page assume a sidebar). It fills its parent, so the host gives it the screen and a gallery gives it a frame.
 * Only theme tokens are used, and nothing is fetched: it works as the greeter (no network, no ~/.config).
 */
export function ScreenShell({ background, logo, children, footerStart, footerEnd, className }: ScreenShellProps) {
  return (
    <div data-slot="screen-shell" className={cn("relative isolate flex h-full w-full flex-col overflow-hidden bg-background text-foreground", className)}>
      {background && <div aria-hidden className="absolute inset-0 -z-10">{background}<div className="absolute inset-0 bg-background/70" /></div>}
      <main className="flex min-h-0 flex-1 overflow-y-auto px-6 py-6">
        {/* m-auto centres when there is room and scrolls from the top when there is not (a small VM window) */}
        <div className="m-auto flex w-full max-w-sm flex-col items-center gap-8">
          {logo && <div className="flex shrink-0 items-center justify-center">{logo}</div>}
          <div className="w-full">{children}</div>
        </div>
      </main>
      {(footerStart || footerEnd) && (
        <footer className="flex shrink-0 items-end justify-between gap-4 px-6 pb-6">
          <div>{footerStart}</div>
          <div>{footerEnd}</div>
        </footer>
      )}
    </div>
  );
}
