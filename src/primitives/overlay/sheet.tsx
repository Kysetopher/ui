import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, type DialogContentProps } from "./dialog";

/** A side panel: the dialog with placement="right". Sections own their padding. */
export const Sheet = Dialog;
export const SheetTrigger = DialogTrigger;
export const SheetClose = DialogClose;
export const SheetTitle = DialogTitle;
export const SheetDescription = DialogDescription;

export function SheetContent({ className, ...props }: Omit<DialogContentProps, "placement">) {
  return <DialogContent placement="right" className={cn("gap-0 p-0", className)} {...props} />;
}

export function SheetHeader({ className, ...props }: ComponentProps<"div">) {
  return <DialogHeader className={cn("px-6 py-5 pr-12", className)} {...props} />;
}
