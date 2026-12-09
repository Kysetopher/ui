import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";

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

/**
 * Row selection for a list: click, Ctrl-click, Shift-click, drag across rows, Esc to clear.
 * Rows that leave `ids` drop out of the selection. Wire it to each row:
 *   onMouseDown={(e) => sel.onRowMouseDown(e, i)}  onMouseEnter={() => sel.onRowMouseEnter(i)}
 *   onClick={() => { if (!sel.consumeClick()) openRow(); }}  onContextMenu={() => sel.selectForMenu(i)}
 */
export function useRowSelection(ids: readonly string[], opts: { enabled?: boolean; onEscape?: () => void } = {}) {
  const { enabled = true, onEscape } = opts;
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const drag = useRef<number | null>(null); // the row a drag started on
  const anchor = useRef(-1);
  const suppressClick = useRef(false); // a drag or modifier click ends in a click event: don't treat it as "open"
  const idsRef = useRef(ids);
  idsRef.current = ids;

  const range = (a: number, b: number) => new Set(idsRef.current.slice(Math.min(a, b), Math.max(a, b) + 1));

  useEffect(() => {
    if (!enabled) return;
    const up = () => (drag.current = null);
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSelected(new Set());
      onEscape?.();
    };
    window.addEventListener("mouseup", up);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("mouseup", up);
      window.removeEventListener("keydown", key);
    };
  }, [enabled, onEscape]);

  useEffect(() => {
    const present = new Set(ids);
    setSelected((s) => (s.size && [...s].some((id) => !present.has(id)) ? new Set([...s].filter((id) => present.has(id))) : s));
  }, [ids]);

  const onRowMouseDown = useCallback(
    (e: MouseEvent, index: number) => {
      if (!enabled || e.button !== 0 || (e.target as HTMLElement).closest("button, a, input")) return;
      suppressClick.current = false; // a drag that ended on another row never fired its click to clear this
      if (e.shiftKey || e.ctrlKey || e.metaKey) {
        setSelected((cur) => {
          const r = selectByClick({ ids: idsRef.current, index, anchor: anchor.current, current: cur, modifiers: e });
          anchor.current = r.anchor;
          return r.selected;
        });
        suppressClick.current = true;
      } else {
        drag.current = index;
        anchor.current = index;
      }
      e.preventDefault(); // no text selection while dragging
    },
    [enabled],
  );

  const onRowMouseEnter = useCallback((index: number) => {
    if (drag.current === null) return;
    suppressClick.current = true;
    setSelected(range(drag.current, index));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Call from the row's onClick: true means "this click ended a drag or a modifier click, don't open the row". */
  const consumeClick = useCallback(() => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return true;
    }
    setSelected(new Set());
    return false;
  }, []);

  /** Call on right-click: keeps a multi-selection if the row is in it, otherwise selects just that row. */
  const selectForMenu = useCallback((index: number) => {
    const id = idsRef.current[index];
    setSelected((s) => (s.has(id) ? s : new Set([id])));
  }, []);

  const clear = useCallback(() => setSelected(new Set()), []);

  return { selected, setSelected, clear, onRowMouseDown, onRowMouseEnter, consumeClick, selectForMenu };
}
