import * as AccordionPrimitive from "@radix-ui/react-accordion";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";
import type { IconName } from "../../lib/icons";

/** Several collapsible sections where opening one can close the others (`type="single" collapsible`) or not (`type="multiple"`). */
export const Accordion = AccordionPrimitive.Root;

export function AccordionItem({ className, ...props }: ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item className={cn("border-b border-border", className)} {...props} />;
}

export function AccordionTrigger({ className, children, icon, ...props }: ComponentProps<typeof AccordionPrimitive.Trigger> & { icon?: IconName }) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        className={cn("group flex flex-1 items-center justify-between gap-3 py-3 text-left text-sm font-medium outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 active:opacity-70 active:transition-none", className)}
        {...props}
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon && <Icon name={icon} className="text-muted-foreground" />}
          <span className="min-w-0">{children}</span>
        </span>
        <Icon name="chevron-down" className="text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

/** Slides open without measuring: an inner grid goes 0fr → 1fr, and `visibility` drops closed content out of the tab order. */
export function AccordionContent({ className, children, ...props }: ComponentProps<typeof AccordionPrimitive.Content> & { children?: ReactNode }) {
  return (
    <AccordionPrimitive.Content forceMount className="group/accordion-content text-sm" {...props}>
      <div className="grid transition-[grid-template-rows,visibility] duration-200 ease-out group-data-[state=closed]/accordion-content:invisible group-data-[state=closed]/accordion-content:grid-rows-[0fr] group-data-[state=open]/accordion-content:grid-rows-[1fr]">
        <div className="min-h-0 overflow-hidden">
          <div className={cn("pb-3 text-muted-foreground", className)}>{children}</div>
        </div>
      </div>
    </AccordionPrimitive.Content>
  );
}
