"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { isValidElement, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { ScrollArea } from "../scroll/scroll-area";
import { Icon } from "../display/icon";
import type { IconName } from "../../lib/icons";

export type MenuItem = {
  id?: string;
  label?: string;
  /** A Lucide name, or your own element. */
  icon?: IconName | ReactNode;
  shortcut?: string;
  disabled?: boolean;
  /** Red, for actions that delete or clear. */
  danger?: boolean;
  /** A divider line (no label needed). */
  separator?: boolean;
  /** Nested items open a submenu. */
  submenu?: MenuItem[];
  /** Hidden when false. */
  visible?: boolean;
  onSelect?: () => void;
};

const PANEL = "z-[70] min-w-48 rounded-md border border-border bg-popover p-1 text-sm text-popover-foreground shadow-popup";
/** The rows of a menu panel; scrolls (SimpleBar, like every scroller) when taller than 70% of the window. */
function Scrolling({ children }: { children: ReactNode }) {
  return <ScrollArea className="max-h-[calc(70vh-0.5rem)]">{children}</ScrollArea>;
}
const ROW =
  "flex h-7 pointer-coarse:h-10 cursor-pointer select-none items-center gap-2 rounded-sm px-2 outline-none data-[highlighted]:bg-accent active:bg-pressed active:transition-none data-[disabled]:pointer-events-none data-[disabled]:opacity-40";

const DANGER = "text-destructive data-[highlighted]:bg-destructive data-[highlighted]:text-destructive-foreground active:bg-destructive active:opacity-80";

function ItemIcon({ icon, danger }: { icon?: MenuItem["icon"]; danger?: boolean }) {
  const tone = danger ? "" : "text-muted-foreground";
  if (!icon) return <span className="size-icon shrink-0" />;
  if (typeof icon === "string") return <Icon name={icon as IconName} className={tone} />;
  return <span className={cn("flex size-icon shrink-0 items-center justify-center", tone)}>{isValidElement(icon) ? icon : null}</span>;
}

function Rows({ items }: { items: MenuItem[] }) {
  const shown = items.filter((i) => i.visible !== false);
  const anyIcon = shown.some((i) => i.icon);
  return (
    <>
      {shown.map((it, n) => {
        const key = it.id ?? `${it.label ?? "sep"}-${n}`;
        if (it.separator) return <DropdownMenu.Separator key={key} className="-mx-1 my-1 h-px bg-border" />;
        const body = (
          <>
            {anyIcon && <ItemIcon icon={it.icon} danger={it.danger} />}
            <span className="min-w-0 flex-1 truncate">{it.label}</span>
            {it.shortcut && <span className="text-xs text-muted-foreground">{it.shortcut}</span>}
          </>
        );
        if (it.submenu?.length) {
          return (
            <DropdownMenu.Sub key={key}>
              <DropdownMenu.SubTrigger disabled={it.disabled} className={ROW}>
                {body}
                <Icon name="chevron-right" size="sm" className="text-muted-foreground" />
              </DropdownMenu.SubTrigger>
              <DropdownMenu.Portal>
                <DropdownMenu.SubContent sideOffset={2} alignOffset={-5} collisionPadding={8} className={PANEL}>
                  <Scrolling><Rows items={it.submenu} /></Scrolling>
                </DropdownMenu.SubContent>
              </DropdownMenu.Portal>
            </DropdownMenu.Sub>
          );
        }
        return (
          <DropdownMenu.Item key={key} disabled={it.disabled} onSelect={() => it.onSelect?.()} className={cn(ROW, it.danger && DANGER)}>
            {body}
          </DropdownMenu.Item>
        );
      })}
    </>
  );
}

/** A dropdown from a trigger: <Menu items={[...]}><Button>Add</Button></Menu>. */
export function Menu({ items, children, align = "end", className }: { items: MenuItem[]; children: ReactNode; align?: "start" | "center" | "end"; className?: string }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align={align} sideOffset={4} collisionPadding={8} className={cn(PANEL, className)}>
          <Scrolling><Rows items={items} /></Scrolling>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** A context menu at screen coordinates (e.g. from a right-click): render it while open, call onClose to dismiss. */
export function PointMenu({ at, items, onClose, className }: { at: { x: number; y: number }; items: MenuItem[]; onClose: () => void; className?: string }) {
  return (
    <DropdownMenu.Root open onOpenChange={(o) => !o && onClose()}>
      <DropdownMenu.Trigger asChild>
        <span aria-hidden style={{ position: "fixed", left: at.x, top: at.y, width: 0, height: 0 }} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          side="bottom"
          sideOffset={0}
          collisionPadding={8}
          onCloseAutoFocus={(e) => e.preventDefault()}
          className={cn(PANEL, className)}
        >
          <Scrolling><Rows items={items} /></Scrolling>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
