"use client";

import { useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";
import type { IconName } from "../../lib/icons";

export type TreeNode = {
  id: string;
  label: ReactNode;
  icon?: IconName | ReactNode;
  children?: TreeNode[];
  /** Right side of the row: a count, tags, a button. */
  trailing?: ReactNode;
  /** Start unfolded. */
  defaultOpen?: boolean;
  /** Unfold from outside (e.g. the section that holds the current page); follows changes. */
  open?: boolean;
  disabled?: boolean;
  /** Anything you want back in `onSelect` / `renderLabel`. */
  meta?: unknown;
};

export type TreeProps = {
  nodes: TreeNode[];
  selectedId?: string;
  /** Several rows highlighted at once (multi-select); combined with `selectedId`. */
  selectedIds?: string[];
  /** Row clicked (leaf or branch). Branches also fold/unfold. */
  onSelect?: (node: TreeNode) => void;
  onToggle?: (node: TreeNode, open: boolean) => void;
  /** Replace the row's label, e.g. with a router `<Link>` that fills the row. */
  renderLabel?: (node: TreeNode, depth: number) => ReactNode;
  className?: string;
};

const INDENT = 14;

function Row({ node, depth, selectedId, selectedIds, onSelect, onToggle, renderLabel }: { node: TreeNode; depth: number } & Omit<TreeProps, "nodes" | "className">) {
  const branch = !!node.children?.length;
  const [own, setOwn] = useState(node.defaultOpen ?? false);
  const open = node.open ?? own;
  const toggle = () => {
    if (node.disabled || !branch) return;
    setOwn(!open);
    onToggle?.(node, !open);
  };
  const selected = node.id === selectedId || !!selectedIds?.includes(node.id);
  return (
    <div role="treeitem" aria-expanded={branch ? open : undefined} aria-selected={selected} aria-disabled={node.disabled}>
      <div
        onClick={() => {
          if (node.disabled) return;
          onSelect?.(node);
          toggle();
        }}
        style={{ paddingLeft: 8 + depth * INDENT }}
        className={cn(
          "flex h-7 pointer-coarse:h-10 w-full cursor-pointer select-none items-center gap-2 pr-2 text-sm transition-colors",
          selected ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground active:bg-pressed active:transition-none",
          node.disabled && "cursor-not-allowed opacity-50",
        )}
      >
        {branch ? (
          <button
            type="button"
            aria-label={open ? "Collapse" : "Expand"}
            onClick={(e) => {
              e.stopPropagation();
              toggle();
            }}
            className="-ml-1 flex size-5 shrink-0 items-center justify-center"
          >
            <Icon name="chevron-right" size="sm" className={cn("transition-transform duration-150", open && "rotate-90")} />
          </button>
        ) : (
          <span className="-ml-1 size-5 shrink-0" />
        )}
        {typeof node.icon === "string" ? <Icon name={node.icon as IconName} /> : node.icon}
        <span className="min-w-0 flex-1 truncate">{renderLabel ? renderLabel(node, depth) : node.label}</span>
        {node.trailing}
      </div>
      {branch && (
        <div className={cn("grid transition-[grid-template-rows] duration-200 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")} inert={!open}>
          <div role="group" className="min-h-0 overflow-hidden">
            {node.children!.map((c) => (
              <Row key={c.id} node={c} depth={depth + 1} selectedId={selectedId} selectedIds={selectedIds} onSelect={onSelect} onToggle={onToggle} renderLabel={renderLabel} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** A folding tree (docs navigation, section outline, file tree). Rows look and size like `NavItem`. */
export function Tree({ nodes, className, ...rest }: TreeProps) {
  return (
    <div role="tree" className={cn("flex flex-col", className)}>
      {nodes.map((n) => (
        <Row key={n.id} node={n} depth={0} {...rest} />
      ))}
    </div>
  );
}
