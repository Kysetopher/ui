/**
 * The app map's building blocks: what every view, surface and action of an app says about itself, next to its own
 * code. `ui-map-app` (scripts/ui-map-app.mjs, a bin of this package) reads these calls straight from the source (it
 * never runs them), checks them and writes the app's map (`share/ui-map/<app>.json` in its Nix package), which the
 * desktop's `ui-map` merges into the system map (~/system/docs/system-map.md). Adapted from relm's app map.
 *
 * Where they go: in a `*.help.ts` beside the component that renders the thing, or inline in that file.
 *
 * Rules the compiler enforces:
 * - The argument is a plain object literal: strings, numbers, booleans, arrays and nested objects of those. No
 *   variables, calls, spreads or `${…}` templates: the compiler reads the source, not the running app.
 * - Only these declared fields reach the map. Comments and code never do.
 * - Help ids are lowercase and dotted (`tasks.row-menu`), tool names camelCase (`sendTaskToClaude`), each unique in
 *   the app, and every reference (`actions`, `surfaces`, `parent`, `data-help="…"`) resolves.
 *
 * Safe to import anywhere: these functions only return their argument.
 */

/** A help id: lowercase words separated by dots, e.g. "tasks.row-menu". */
export type HelpId = string;

export type HelpKind =
  /** A screen the user can go to: an app's tab, page or main window. */
  | "view"
  /** A part of a view: a panel, menu, dialog, toolbar, table or sheet. */
  | "surface";

export type HelpEntry = {
  id: HelpId;
  kind: HelpKind;
  /** What the user calls it, e.g. "Tasks". */
  title: string;
  /** One or two sentences: what it is and what it's for, in the user's words. */
  description: string;
  /** How to get there when the tree alone doesn't say it, e.g. "right-click a task". */
  where?: string;
  /** When it's on screen, if not always, e.g. "while a task is selected". */
  appearsWhen?: string;
  /** Short steps for the common jobs done here. */
  howTo?: string[];
  /** Tool names (`defineTool`) of the things a user can do here. */
  actions?: string[];
  /** The view or surface this one sits inside. */
  parent?: HelpId;
};

/** Declare a view or surface. Put `entry.id` on its element as `data-help` so the two can be found together. */
export function defineHelp<const T extends HelpEntry>(entry: T): T {
  return entry;
}

/**
 * The system's risk tiers (~/system/docs/system-map.md → Risk tiers), the same words as the desktop commands':
 * - read: only looks and reports
 * - show: puts something in front of the user or asks them
 * - do: changes something on this machine that can be put back
 * - apply: hard to undo, or leaves the machine (rebuild, push, power off, accounts)
 * - pay: spends money or credits
 */
export type ToolTier = "read" | "show" | "do" | "apply" | "pay";

/** Sensitive things an action handles, separate from its tier (system-map.md → Touches). */
export type ToolTouch = "screen" | "mic" | "camera" | "secrets" | "network" | "money";

/**
 * Something an agent can do through the app (and later through WebMCP). The shape follows WebMCP's tool: name,
 * description, and (where it's implemented) an input schema and handler; the map carries only what's declared here.
 */
export type ToolDeclaration = {
  /** camelCase, unique in the app, e.g. "markTaskDone". */
  name: string;
  description: string;
  tier: ToolTier;
  touches?: ToolTouch[];
  /** The API it calls, e.g. "POST /api/personal/:id/done", or the command it runs. */
  api?: string;
  /** The help ids of the surfaces where a user can do the same by hand. */
  surfaces?: HelpId[];
  /** A control on screen runs it (`<Switch tool="name" />`): ui-map-app fails when no control does. */
  control?: boolean;
};

/** Declare a tool. */
export function defineTool<const T extends ToolDeclaration>(tool: T): T {
  return tool;
}
