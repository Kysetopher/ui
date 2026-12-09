import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../primitives/display/card";
import { Separator } from "../primitives/display/separator";

/** Page title row with optional controls on the right. */
export function PageHeader({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </header>
  );
}

/** A card of rows (usually `SettingRow`s) divided by hairlines. */
export function SectionCard({ title, hint, action, children }: { title: ReactNode; hint?: ReactNode; action?: ReactNode; children: ReactNode }) {
  const rows = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean);
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {hint && <CardDescription>{hint}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <CardContent className="flex flex-col">
        {rows.map((r, i) => (
          <div key={i}>
            {i > 0 && <Separator />}
            {r}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/** Muted one-liner for "nothing here" and loading/error text. */
export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-muted-foreground">{children}</p>;
}
