import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./icon";
import type { IconName } from "../../lib/icons";

export type SocialLinkItem = {
  /** Accessible name, and the visible text with `showLabel`. */
  label: string;
  href: string;
  /** A Lucide name (github, linkedin, youtube, mail ...), or your own element (a brand SVG). */
  icon: IconName | ReactNode;
};

export type SocialLinkProps = SocialLinkItem & { showLabel?: boolean; className?: string };

const isExternal = (href: string) => /^https?:\/\//.test(href);

/** An icon link to a profile or any URL. External links open in a new tab. A plain `<a>`; no router needed. */
export function SocialLink({ label, href, icon, showLabel = false, className }: SocialLinkProps) {
  const external = isExternal(href);
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      aria-label={showLabel ? undefined : label}
      className={cn("inline-flex items-center gap-2 text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring active:opacity-70 active:transition-none", className)}
    >
      {typeof icon === "string" ? <Icon name={icon as IconName} aria-hidden /> : icon}
      {showLabel && label}
    </a>
  );
}

/** A horizontal row of `SocialLink`s. Items with an empty `href` are skipped. */
export function SocialLinks({ links, showLabel, className }: { links: SocialLinkItem[]; showLabel?: boolean; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-4", className)}>
      {links
        .filter((l) => l.href)
        .map((l) => (
          <li key={l.href}>
            <SocialLink {...l} showLabel={showLabel} />
          </li>
        ))}
    </ul>
  );
}
