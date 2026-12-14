import * as RadixNav from "@radix-ui/react-navigation-menu";
import { createContext, useContext, type ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";

/** Trigger look, exported so plain links in the same menu (via NavigationMenuLink) can match it. */
export const navigationMenuTriggerClass =
  "inline-flex h-9 items-center justify-center gap-1 border border-transparent px-3 text-sm font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=open]:border-border data-[active]:text-primary active:bg-pressed active:transition-none";

const UpwardsContext = createContext(false);

export type NavigationMenuProps = ComponentProps<typeof RadixNav.Root> & {
  /** Open panels above the menu instead of below (a menu in a footer). */
  openUpwards?: boolean;
};

/** A site navigation bar whose items can open dropdown panels. Compose with List, Item, Trigger, Content, Link. */
export function NavigationMenu({ className, openUpwards = false, ...props }: NavigationMenuProps) {
  return (
    <UpwardsContext.Provider value={openUpwards}>
      <RadixNav.Root className={cn("relative flex max-w-max flex-1 items-center justify-center", className)} {...props} />
    </UpwardsContext.Provider>
  );
}

export function NavigationMenuList({ className, ...props }: ComponentProps<typeof RadixNav.List>) {
  return <RadixNav.List className={cn("flex flex-1 list-none items-center justify-center gap-1", className)} {...props} />;
}

export const NavigationMenuItem = RadixNav.Item;

/** The item that opens a panel; shows a chevron that flips while open (`chevron={false}` hides it). */
export function NavigationMenuTrigger({ className, children, chevron = true, ...props }: ComponentProps<typeof RadixNav.Trigger> & { chevron?: boolean }) {
  const up = useContext(UpwardsContext);
  return (
    <RadixNav.Trigger className={cn(navigationMenuTriggerClass, "group", className)} {...props}>
      {children}
      {chevron && <Icon name={up ? "chevron-up" : "chevron-down"} size="sm" className="transition-transform duration-200 group-data-[state=open]:rotate-180" />}
    </RadixNav.Trigger>
  );
}

/** The dropdown panel: under its trigger (above with `openUpwards`), full width on narrow screens. */
export function NavigationMenuContent({ className, ...props }: ComponentProps<typeof RadixNav.Content>) {
  const up = useContext(UpwardsContext);
  return (
    <RadixNav.Content
      className={cn(
        "left-0 z-50 w-full overflow-hidden border border-border bg-popover text-popover-foreground shadow-popup md:absolute md:w-auto",
        up ? "bottom-full mb-1.5" : "top-full mt-1.5",
        className,
      )}
      {...props}
    />
  );
}

/** A link in the bar or in a panel. Use `asChild` to wrap your router's link. */
export const NavigationMenuLink = RadixNav.Link;
