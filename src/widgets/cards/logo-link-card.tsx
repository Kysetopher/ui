import type { ReactNode } from "react";
import { Card } from "../../primitives/display/card";
import { cn } from "../../lib/cn";

export type LogoLinkCardProps = {
  href: string;
  title: string;
  subtitle?: ReactNode;
  description?: ReactNode;
  /** Image URL for the round logo badge. */
  logoSrc?: string;
  /** Or any node (an Icon, an SVG) instead of an image. Wins over `logoSrc`. */
  logo?: ReactNode;
  logoAlt?: string;
  /** Open in a new tab. Defaults to true for absolute http(s) URLs. */
  external?: boolean;
  className?: string;
};

/**
 * A link card with a round logo badge overlapping its top edge, then title, subtitle and description: for
 * "find me here", partner and project lists. The whole card is the link. A plain `<a>`; no router needed.
 */
export function LogoLinkCard({ href, title, subtitle, description, logoSrc, logo, logoAlt, external = /^https?:\/\//.test(href), className }: LogoLinkCardProps) {
  const badge = logo ?? (logoSrc ? <img src={logoSrc} alt={logoAlt ?? `${title} logo`} width={32} height={32} loading="lazy" /> : null);
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={cn("group block pt-4 focus-visible:outline-none", className)}
    >
      <Card className="relative transition-shadow group-hover:ring-1 group-hover:ring-primary group-focus-visible:ring-1 group-focus-visible:ring-ring">
        {badge && (
          <div className="absolute -top-4 left-4 flex size-10 items-center justify-center overflow-hidden rounded-full border border-border bg-card transition-transform group-hover:-translate-y-0.5">
            {badge}
          </div>
        )}
        <div className={cn("px-4 pb-3", badge ? "pt-9" : "pt-3")}>
          <h3 className="text-lg font-semibold text-primary">{title}</h3>
          {subtitle && <p className="mt-1 text-sm font-medium">{subtitle}</p>}
          {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
        </div>
      </Card>
    </a>
  );
}
