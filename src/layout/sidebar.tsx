import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import { Icon } from "../icon";
import type { IconName } from "../icons";
import { NavItem, type NavItemProps } from "../nav-item";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../input-group";

/* The one sidebar every app uses. Same width default, background, borders and spacing everywhere:
   <Sidebar>
     <SidebarHeader>Settings</SidebarHeader>         title or a search box
     <SidebarSection title="Quick access">           optional title, collapsible
       <NavItem icon="home">Home</NavItem>
       <SidebarGroup icon="settings" label="Settings" open={...}> <NavItem>…</NavItem> </SidebarGroup>
     </SidebarSection>
     <SidebarFooter>Updated 10:42</SidebarFooter>
   </Sidebar>                                          */

export type SidebarProps = ComponentProps<"aside"> & {
  /** Width in px (or any CSS length). Default 224. */
  width?: number | string;
};

export function Sidebar({ width = 224, className, style, children, ...props }: SidebarProps) {
  return (
    <aside
      style={{ width, ...style }}
      className={cn("flex min-h-0 shrink-0 flex-col overflow-hidden border-r border-border bg-muted text-sm", className)}
      {...props}
    >
      {children}
    </aside>
  );
}

/** Top slot: a title, or a search box. */
export function SidebarHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground", className)} {...props} />;
}

export type SidebarSectionProps = Omit<ComponentProps<"section">, "title"> & {
  /** Section title. Without one the section is just a padded list. */
  title?: ReactNode;
  /** Small icon before the title. */
  icon?: IconName;
  /** Makes the title a button that folds the section. Controlled: pass open + onOpenChange. */
  collapsible?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Small control at the right of the title (add, refresh ...). */
  action?: ReactNode;
  /** Draw a line under the section. */
  divider?: boolean;
  /** Classes / inline style for the list of rows (e.g. a max height that scrolls). */
  bodyClassName?: string;
  bodyStyle?: CSSProperties;
  /** Shown under the rows while open (a resize handle ...). */
  footer?: ReactNode;
};

/** A list of rows with an optional (collapsible) title. */
export function SidebarSection({
  title,
  icon,
  collapsible,
  open = true,
  onOpenChange,
  action,
  divider,
  bodyClassName,
  bodyStyle,
  footer,
  className,
  children,
  ...props
}: SidebarSectionProps) {
  const titleClass = "flex h-7 pointer-coarse:h-10 flex-1 items-center gap-1 px-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground";
  const titleContent = (
    <>
      {collapsible && <Icon name={open ? "chevron-down" : "chevron-right"} size="sm" />}
      {icon && <Icon name={icon} size="sm" />}
      {title}
    </>
  );
  return (
    <section className={cn("flex flex-col py-1", divider && "border-b border-border", className)} {...props}>
      {title && (
        <div className="flex items-center pr-2">
          {collapsible ? (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => onOpenChange?.(!open)}
              className={cn(titleClass, "transition-colors hover:text-foreground")}
            >
              {titleContent}
            </button>
          ) : (
            <h2 className={titleClass}>{titleContent}</h2>
          )}
          {action}
        </div>
      )}
      {open && (
        <div className={cn("flex flex-col gap-0.5 px-2", bodyClassName)} style={bodyStyle}>
          {children}
        </div>
      )}
      {open && footer}
    </section>
  );
}

export type SidebarGroupProps = Omit<NavItemProps, "children"> & {
  label: ReactNode;
  /** Children (NavItems) show only while open, with a short slide. */
  open: boolean;
  children: ReactNode;
};

/** A parent row whose children show only while it, or one of them, is selected. */
export function SidebarGroup({ label, open, children, ...parent }: SidebarGroupProps) {
  return (
    <>
      <NavItem {...parent}>{label}</NavItem>
      {/* grid-rows 0fr -> 1fr animates the height without measuring it. */}
      <div
        className={cn("grid transition-[grid-template-rows,opacity] duration-200 ease-out", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
        aria-hidden={!open}
        inert={!open}
      >
        <div className="flex flex-col gap-0.5 overflow-hidden">{children}</div>
      </div>
    </>
  );
}

/** Bottom slot: status text, version, a sync note. */
export function SidebarFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mt-auto border-t border-border px-4 py-3 text-xs text-muted-foreground", className)} {...props} />;
}

export type SidebarSearchProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Called on Enter, e.g. to open the first result. */
  onSubmit?: () => void;
  "aria-label"?: string;
};

/** The search box at the top of a sidebar. Escape or the clear button empties it. While it has text, show results in place of the nav. */
export function SidebarSearch({ value, onChange, placeholder = "Search", onSubmit, "aria-label": ariaLabel }: SidebarSearchProps) {
  return (
    <div className="px-2 pb-1 pt-2">
      <InputGroup>
        <InputGroupAddon><Icon name="search" /></InputGroupAddon>
        <InputGroupInput
          value={value}
          placeholder={placeholder}
          aria-label={ariaLabel ?? placeholder}
          className="pl-0"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && value) {
              e.preventDefault();
              onChange("");
            } else if (e.key === "Enter") onSubmit?.();
          }}
        />
        {value && (
          <InputGroupAddon align="end">
            <InputGroupButton aria-label="Clear search" onClick={() => onChange("")}>
              <Icon name="x" />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
    </div>
  );
}
