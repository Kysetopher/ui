// The navigation menu trigger's look. Plain module: safe on a server.

/** Trigger look, exported so plain links in the same menu (via NavigationMenuLink) can match it. */
export const navigationMenuTriggerClass =
  "inline-flex h-9 items-center justify-center gap-1 border border-transparent px-3 text-sm font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=open]:border-border data-[active]:text-primary active:bg-pressed active:transition-none";
