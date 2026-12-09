import { useState, type ReactNode } from "react";
import { Button } from "../../primitives/action/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../../primitives/overlay/dialog";
import { Slider } from "../../primitives/form/slider";
import { CreditDonut, type DonutSegment } from "./credit-donut";

/**
 * Amounts the slider steps through, in dollars: fine at the low end, coarser as amounts grow ($5 to $100,
 * then $25 to $500, $50 to $1,000 ... $500 to $10,000). A linear range would put every small amount a pixel apart.
 */
const BANDS: [upTo: number, step: number][] = [[100, 5], [500, 25], [1_000, 50], [2_500, 100], [5_000, 250], [10_000, 500]];
export const TOPUP_AMOUNTS = BANDS.reduce<number[]>((all, [upTo, step]) => {
  for (let a = all[all.length - 1] + step; a <= upTo; a += step) all.push(a);
  return all;
}, [0]);

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
const num = (n: number) => new Intl.NumberFormat("en-US").format(n);

export type TopupCardProps = {
  /** What is left now, as donut sections (the plan's credits, earlier top-ups). The preview is added after them. */
  segments: DonutSegment[];
  /** The plan's allowance: a full ring. */
  total: number;
  /** Colour of the preview section (what this top-up would add). */
  previewColor: string;
  /** Dollars per credit. */
  rate: number;
  /** Detail lines beside the donut. */
  children?: ReactNode;
  /** The payment UI, shown in a dialog after Continue. The app puts its own form here. */
  renderPayment: (dollars: number, credits: number) => ReactNode;
  className?: string;
};

/** What's left (donut + your detail lines) and a top-up slider that previews itself on the donut. Paying is yours: see `renderPayment`. */
export function TopupCard({ segments, total, previewColor, rate, children, renderPayment, className }: TopupCardProps) {
  const [step, setStep] = useState(0);
  const dollars = TOPUP_AMOUNTS[step];
  const credits = Math.floor(dollars / rate);
  const left = segments.reduce((s, x) => s + x.value, 0);
  const projected = total > 0 ? (left + credits) / total : 0;
  return (
    <div className={`grid gap-6 bg-secondary p-3 md:p-6 lg:grid-cols-2 lg:gap-8 ${className ?? ""}`}>
      <div className="flex items-center gap-5">
        <CreditDonut
          segments={[...segments, { color: previewColor, value: credits }]}
          total={total}
          size={112}
          strokeWidth={12}
          label={<span className="flex flex-col items-center leading-tight"><span className="text-base font-semibold">{Math.round(projected * 100)}%</span>{credits > 0 && <span className="text-[10px] font-medium text-muted-foreground">+{num(credits)}</span>}</span>}
        />
        <div className="flex min-w-0 flex-col gap-1">{children}</div>
      </div>
      <div className="flex flex-col gap-3 border-t border-border pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">Top up</span>
          <span className="text-xs text-muted-foreground">Extra credits on top of your plan.</span>
        </div>
        <Slider value={step} onChange={setStep} min={0} max={TOPUP_AMOUNTS.length - 1} step={1} label="Top-up amount" />
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-2xl font-semibold tabular-nums">{money(dollars)}</span>
          <span className="text-sm tabular-nums text-muted-foreground">{dollars > 0 ? `${num(credits)} credits` : "Drag to choose an amount"}</span>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="primary" disabled={dollars === 0} className="self-start">{dollars > 0 ? `Continue to pay ${money(dollars)}` : "Continue"}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Top up {money(dollars)}</DialogTitle>
              <DialogDescription>{num(credits)} credits, added once the payment goes through.</DialogDescription>
            </DialogHeader>
            {renderPayment(dollars, credits)}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
