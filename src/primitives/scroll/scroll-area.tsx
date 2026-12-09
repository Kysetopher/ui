import { forwardRef, type ComponentProps, type ComponentRef } from "react";
import SimpleBar from "simplebar-react";

export type ScrollAreaHandle = ComponentRef<typeof SimpleBar>;

/**
 * A scroll container with a thin overlay scrollbar that looks the same in every browser and OS
 * (SimpleBar draws it). Give it a height: className="min-h-0 flex-1" or "max-h-80".
 * The ref is SimpleBar's: ref.current?.getScrollElement() is the element that scrolls.
 * Don't use it around virtualised lists: use a plain overflow-auto element there.
 */
export const ScrollArea = forwardRef<ScrollAreaHandle, ComponentProps<typeof SimpleBar>>(function ScrollArea(props, ref) {
  return <SimpleBar ref={ref} {...props} />;
});
