# Complex component inventory (calendar / harness / browse)

Snapshot 2026-12-07. Usage = JSX uses outside the component's own file.

| Component | Calendar | Harness | Browse | Notes |
|---|---|---|---|---|
| Dialog / Sheet | Radix Dialog, near-full-screen, blur, rounded-3xl, hover-only close (3 uses) | `Sheet` on Radix Dialog: right panel or centred (5 uses) | Hand-written (focus trap, Escape, backdrop; 207 lines) (3 uses) | Same job. Radix gives focus trap, scroll lock, Escape for free |
| Select | Radix, wrapper API (`value`, `onValueChange`, "Any" item) (0 outside the file) | Radix via shadcn pieces (8 uses) | Radix via shadcn pieces, bordered trigger (10 uses) | 3 looks of the same Radix primitive |
| Tabs | Radix, pill list, also a vertical sidebar mode (1) | Radix, pill list (1) | Hand-written with cloneElement (126 lines) (1) | Calendar and harness are near-identical |
| Tooltip | Radix parts (`Tooltip`, `TooltipTrigger`, `TooltipContent`) (1) | One-component API `<Tooltip content>` (23) | none | Harness API is simpler and widely used |
| Switch | none | Hand-written button role=switch, `mixed` state, coloured green (2) | Own (1) | Could be Radix Switch |
| Checkbox | Radix (3) | none | Radix (0) | Same primitive |
| Toast | none | Context `useToast().push` (≈6) | Own store + 289-line component, red/neutral | Two systems |
| Menu | none | row context menu in data-table | `ContextMenu.tsx` 307 lines, submenus | Harness has Radix dropdown-menu installed |
| Popover | Radix (1) | none | none | |
| Card | 4 | 10 | 0 | Trivial div; share |
| Scroll area | Radix + SimpleBar | none | 10-line wrapper | Calendar-only |
| Segmented / ButtonGroup | ButtonGroup | Segmented | none | Same idea |

## Proposed merge order (simplest first)

1. **Card, Checkbox, Switch, Segmented** — thin wrappers, minimal variants.
2. **Tooltip** — adopt harness's `<Tooltip content>` API (most used); calendar's 1 use converts.
3. **Tabs** — Radix pill list; vertical mode only if calendar needs it.
4. **Select** — one Radix wrapper, flat trigger like Input (h-7, bg-secondary, no border).
5. **Dialog + Sheet** — one Radix Dialog with two placements (centre, right); replaces browse's hand-written one.
6. **Toast** — harness's `useToast().push` shape; replace browse's.
7. **Menu** — Radix dropdown/context menu; browse's submenus are the hard part, do last.

Radix is the common base (calendar and harness already use it; browse uses it for select/checkbox).
Adding `@radix-ui/*` to `@chris/ui` as dependencies keeps one copy per app.
