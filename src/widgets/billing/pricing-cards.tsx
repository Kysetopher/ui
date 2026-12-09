import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { PlanCoin, type PlanStyle } from "./plan";

export type PricingPlan = {
  id: string;
  name: string;
  style: PlanStyle;
  /** "$29", "Free". */
  price: string;
  /** Muted after the price: "/mo". */
  period?: string;
  /** "12,000 credits a month". */
  allowance?: string;
  /** Muted line under the name: "$0.07 per credit". */
  note?: string;
  /** A "Popular" tag. */
  highlight?: boolean;
  /** Extra feature lines. */
  features?: string[];
};

export type PricingCardsProps = {
  plans: PricingPlan[];
  /** The plan the account is on: its card gets a ring in the plan's colour. */
  currentId?: string;
  /** The card's button or note. The app decides what it does (checkout link, upgrade, "Current plan"). */
  renderAction: (plan: PricingPlan, isCurrent: boolean) => ReactNode;
  className?: string;
};

/** The plans as cards: a coin beside each name, price, allowance, and whatever action the app supplies. */
export function PricingCards({ plans, currentId, renderAction, className }: PricingCardsProps) {
  return (
    <div className={cn("grid gap-3 md:grid-cols-3 md:gap-4", className)}>
      {plans.map((p) => {
        const current = p.id === currentId;
        return (
          <div key={p.id} className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 md:p-5" style={current ? { borderColor: "transparent", boxShadow: `inset 0 0 0 1.5px ${p.style.color}` } : undefined}>
            <div className="flex items-center gap-3">
              <PlanCoin plan={p.style} size={48} />
              <div className="flex min-w-0 flex-col">
                <span className="flex items-center gap-2 text-lg font-semibold">
                  {p.name}
                  {p.highlight && <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Popular</span>}
                </span>
                {p.note && <span className="text-xs text-muted-foreground">{p.note}</span>}
              </div>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-2xl font-semibold tabular-nums">
                {p.price}
                {p.period && <span className="text-sm font-normal text-muted-foreground">{p.period}</span>}
              </span>
              {p.allowance && <span className="text-sm text-muted-foreground">{p.allowance}</span>}
            </div>
            {p.features && (
              <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
                {p.features.map((f) => <li key={f}>{f}</li>)}
              </ul>
            )}
            <div className="mt-auto">{renderAction(p, current)}</div>
          </div>
        );
      })}
    </div>
  );
}
