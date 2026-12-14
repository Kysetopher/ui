import { cn } from "../../lib/cn";
import { Badge } from "../../primitives/display/badge";
import { Icon } from "../../primitives/display/icon";

export type PaymentMethod = { brand?: string | null; last4?: string | null; expMonth?: number | null; expYear?: number | null };

const pad = (n: number) => String(n).padStart(2, "0");
const expiry = (m?: number | null, y?: number | null) => (m && y ? `${pad(m)}/${String(y).slice(-2)}` : "—");
const status = (m?: number | null, y?: number | null) => (m && y ? (new Date(y, m, 0) < new Date() ? "expired" : "active") : null);

/** The card as a card: brand, masked number ending in the last four, status (from the expiry) and expiry. */
export function PaymentMethodCard({ value, className }: { value: PaymentMethod | null | undefined; className?: string }) {
  const st = status(value?.expMonth, value?.expYear);
  return (
    <div className={cn("flex flex-col gap-4 rounded-lg border border-border bg-card p-4", className)}>
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <Icon name="credit-card" />
        <span className="uppercase tracking-wide">{value?.brand ?? "Card"}</span>
      </div>
      <div className="flex items-center gap-3 font-mono text-xl tracking-[0.2em]">
        {[0, 1, 2].map((g) => <span key={g} className="text-muted-foreground">••••</span>)}
        <span>{value?.last4 ?? "••••"}</span>
      </div>
      <div className="grid grid-cols-2 text-sm">
        <div><div className="text-muted-foreground">Status</div><div className={cn("font-semibold uppercase", st === "expired" && "text-bad")}>{st ?? "Unknown"}</div></div>
        <div className="text-right"><div className="text-muted-foreground">Expires</div><div className="font-semibold tabular-nums">{expiry(value?.expMonth, value?.expYear)}</div></div>
      </div>
    </div>
  );
}

/** The card in one line (brand, last four, expiry, an "Expired" flag). Renders nothing without a card. */
export function PaymentMethodMini({ value, className }: { value: PaymentMethod | null | undefined; className?: string }) {
  if (!value) return null;
  const expired = status(value.expMonth, value.expYear) === "expired";
  return (
    <Badge size="md" icon="credit-card" className={cn("gap-2 font-normal text-foreground", className)}>
      <span className="sr-only">{value.brand ?? "Card"} ending</span>
      <span className="font-mono tracking-wider">•••• {value.last4 ?? "????"}</span>
      <span className="text-muted-foreground">exp {expiry(value.expMonth, value.expYear)}</span>
      {expired && <span className="font-medium text-bad">Expired</span>}
    </Badge>
  );
}
