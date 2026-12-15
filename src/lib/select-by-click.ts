// Click-to-select rules (plain, also usable on a server); the hook is in ./selection.

export type ClickModifiers = { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean };

export type ClickSelection = { selected: Set<string>; anchor: number };

/**
 * The rules for clicking a row in a list. Pure: give it the ordered ids, the clicked index, the current
 * selection and anchor (the row of the last plain/Ctrl click), and it returns the new selection and anchor.
 *   plain click   select only that row
 *   Ctrl/Cmd      toggle that row
 *   Shift         select the range from the anchor (replaces the selection)
 *   Shift+Ctrl    add the range from the anchor to the selection
 */
export function selectByClick(opts: {
  ids: readonly string[];
  index: number;
  anchor: number;
  current: ReadonlySet<string>;
  modifiers?: ClickModifiers;
}): ClickSelection {
  const { ids, index, anchor, current, modifiers = {} } = opts;
  const toggle = modifiers.ctrlKey || modifiers.metaKey;
  if (modifiers.shiftKey && anchor >= 0) {
    const range = ids.slice(Math.min(anchor, index), Math.max(anchor, index) + 1);
    return { selected: new Set(toggle ? [...current, ...range] : range), anchor };
  }
  const id = ids[index];
  if (toggle) {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return { selected: next, anchor: index };
  }
  return { selected: new Set([id]), anchor: index };
}
