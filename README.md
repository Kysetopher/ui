# @chris/ui

Shared React primitives for the desktop's apps (calendar, application-harness, browse). Tailwind v4 + `@chris/tokens`;
**Lucide icons only, through Iconify (bundled offline)**; one look, few variants. Source package: no build step.

    npm run gallery      # every component, the type scale and the icons, with a theme switcher
    npm run gallery:check  # which exported components no registry entry shows (exits 1 while any are missing)

## The gallery's registry
Every page of the gallery is drawn from a registry (`gallery/lib/registry.tsx`): one `entry({ id, page, title, shows,
demos })` per thing shown, where `shows` lists the exported components it draws and `demos` has one `{ state, render }`
for each state (default, disabled, loading, error…). A page is `<RegistryPage page="main" />`, which draws its entries
in the order they were declared; a page that draws its own frames passes `bare`, one the server render feeds data passes
`props`. To add a component: declare an entry on the page it belongs to, with `id`, `page`, `title` and `shows` first, as
plain literals (the check reads them without running TypeScript), and a demo per state. A demo that needs state is a
small component of its own (`render: () => <ThingDemo />`), so it can be rendered alone. `gallery:check` holds each
`shows` name to an exported component that the page really draws, and lists the exported components no entry shows.

## Use
```css
@import "tailwindcss";
@import "@chris/tokens/theme.css";
@import "@chris/ui/ui.css";   /* makes Tailwind scan these components' classes */
```
```tsx
import { Button, Icon, Input, NavItem, Badge, Separator } from "@chris/ui";
<Button variant="primary" icon="send">Apply</Button>
```

## Entry points
- `@chris/ui`: the primitives, layout and general widgets (inputs, cards, auth). Calendar and markdown are not here: import them from their subpaths.
- Lists (in `@chris/ui`, 2026-12-19): `OutlineList` + `OutlineItem` = a bulleted or numbered list in the task tree's
  rows (same size and line height, a marker column, fold arrows and guide lines for nested lists in `sub`). An item's
  content is any element (text, a command, a chip, a card); `marker` takes any element (an icon, a status), `aside`
  quiet bits on the right. `Outline` builds one from data (`OutlineEntry`, any depth). Markdown lists are drawn with
  it (task-list items get the planner's circle / check).
- Tasks (in `@chris/ui`, 2026-12-19): the one way to show a task anywhere. `TaskItem` = one row (status icon as its
  checkbox, title that opens it, a line under it, then who, due date and priority chevrons; they wrap under the title
  when the row is narrow); a task with children shows a progress ring and "done/total" instead of a checkbox.
  `TaskTree` = a hierarchy (fold arrows, guide lines). `dense` fits one row at a fixed height (the Gantt's names are
  TaskItems: same checkbox, optimistic check, parent ring + done/total, guide lines); `rollup`, `parentMark` and
  `parentStatus` for data without `children`. `TaskWho` (who it's for) and `taskDueText` ("today", "tomorrow", overdue)
  for the same bits in a table column. `onToggle(task, done)` may be async: the new state shows at once
  and goes back, with "Couldn't save that", if it rejects. `TaskStatusButton` is the checkbox alone (the Gantt uses it).
  `TaskItemData` is plain JSON; `taskRollup` / `taskStatusOf` work on it. `PriorityBadge` / `PriorityMark`: a priority
  (0…1) as its tier's chevron stack.
  A task's `run` (TaskRun: model, account, working / waiting / idle, since, its latest steps) makes it live: TaskItem opens
  `TaskRunPanel` under the title (`TaskAgentChip` "Opus 5.5 · Main", how long, the last three steps with the newest
  sliding in; a build's steps and `TaskBuildBar`, five parts filled by Nix's counts); the Gantt gives the row a two-line
  band (`TASK_RUN_BAND`) and moves the rows below down. `modelName("claude-opus-5-5")` → "Opus 5.5".
- `@chris/ui/calendar`, `@chris/ui/markdown`: calendar views and pickers; the Markdown renderer. Their libraries are optional peers, so an app that uses one installs it: `date-fns` for calendar, `react-markdown` + `remark-gfm` for markdown.
- `@chris/ui/chat`: chat log, messages, composer, suggestions, choices, diff review, plan card. No backend: the app supplies messages and `onSend`.
- `@chris/ui/agent`: agent cards, what an agent attaches to a reply: `approval` (plan, tier, Approve/Deny, time left),
  `result`, `done` (with Undo), `table`, `status`, `diff`, `question`, `progress`, `show` (open an app there), `chart`,
  `tasks` (one task or a hierarchy to check off in the reply: `check` / `open` actions; `readOnly` for a summary),
  `list` (information as a list, bulleted or numbered, nested; an item is text with `code` / **bold**, a `command` to
  copy (`CommandLine`), or any other card), `action` (a common action like creating a task, shown as what it does:
  sent `running` it looks like a command running; sent again `done` the command folds away, the line says what was
  done and what it made slides in under it (its `card`, e.g. the new task), with Undo; the command is one click away),
  `build` (a system build, live: queued, its steps in a row with a bar while Nix builds, then the generation it switched
  to, what was restarted, apps still on the old version (`restart-apps`), a log out it needs, the tasks it was for, and
  Roll back (`rollback`); failed, what went wrong and whether it rolled back), `event` (calendar events added or
  changed: date tile, time, place, repeat, reminder; the title opens it), `agenda` (what's on over some days: each day's
  events by time with task deadlines among them, checkable), `sources` (the pages a web search answered from: numbered
  chips that open them, the search's own answer folded), `browser` (a browser task as one trail: a line per step,
  folded once done, with the page it ended on), `updates` (what's newer than what runs: the OS release with Upgrade, answer
  `upgrade`; app and library lines grouped), `generations` (the kept system versions with their tasks and Roll back,
  answer `rollback:N`), `drives` (each disk as a partition bar, then each partition's label, filesystem, size, how full
  and mount point, which opens in Files; health; the system disk marked). An approval may carry a partition `layout`
  (before / after bars) beside its text plan. `files` (files an action touched, as chips: icon, name, folder, size,
  Open (`open`, app `file`) and Show in folder (app `browse`); a trashed one struck through), and an action card can
  carry `progress` / `detail` while it runs (a bar under the command, for a big copy). `service` (a background service: state, since
  when, description, last log lines with errors marked, Restart / Start as answer `restart` / `start`) and `checks`
  (health checks one line each, pass / warn / fail; problems unfolded with their hint, passes folded under a count). `theme` (themes as
  swatches in their own colours: a change old → new, or every theme to pick, answer `theme:NAME`), `media` (a
  screenshot or recording: thumbnail, size, Copy as `open` app `copy`, Open, Show in folder; a timer and Stop, answer
  `stop`, while recording), `quote` (text read off the screen or heard, with Copy), `usage` (a ring per allowance
  window of each model and account; with `pick`, which one a task goes to and why not the others) and `handoff` (a
  task handed to a model or account: the task, where it went, how, its conversation as `open` app `assistant`). Links open through `onAction` (`open`, app `url`) when given one. The event line is `EventItem` / `EventDateTile` in the main
  entry (plain dates, no date library), the counterpart of `TaskItem` for things that happen at a time.
  A card is JSON with a `kind` and an `id` (`types.ts`); check JSON from elsewhere with `parseCards` (drops what
  doesn't fit, says why); draw with `<AgentCards cards onAction>`: every button press is one `AgentCardAction` for
  the app to answer. `AGENT_CARD_KINDS` lists them for an agent's prompt. Gallery: `agent.html`; tests:
  `npm run test:agent`.
- `@chris/ui/billing`: plan badges and coins, credit donut, pricing cards, top-up card, payment method card, notice panel, and a `PaymentForm` shell. No payment-provider code: the app passes the provider's fields as children and `onSubmit`.
- `@chris/ui/charts`, `@chris/ui/splash`: as before.
- `@chris/ui/charts` → `CycleChart`: use against an allowance over one cycle (a billing month, a weekly limit): stacked running levels across the whole cycle, its start and end labelled, a dashed limit line, a "now" line, dashed `marks` (an earlier reset), and an `estimate` part drawn hatched where the shape wasn't measured. Opt-in extras (2026-12-18): `resetAt` charts the cycle before and this one with the levels dropping straight to 0 at the reset (the earlier cycle faded); `pace` draws a dashed "on pace for ~X" projection from now to the cycle's end (`true` = the rate so far, a number = the total to draw); `ceiling` adds a second dashed line (an extra allowance); `deltas` shows each series' `+N` since the point before in the tooltip; hovering a section picks out the series whose band is under the pointer (others dim, its tooltip row highlights, series `marker`s show in the rows), `onSeriesClick(key)` fires on click and `selected` dims the others from outside. Past `limit` the stack is hatched in `--color-destructive` with a destructive edge and the limit line turns destructive; `overLimit={false}` turns that off. Needs `d3`. First used by Settings → Usage (2026-12-17).
- Chart tooltips (`GraphTooltip`) are plain HTML in a layer over the SVG (`ChartLayer`; `TimeSeriesFrame` takes them through its `tooltip` prop), never inside it: WebKitGTK, the Tauri apps' engine on Linux, leaves ghost copies of a moving SVG `foreignObject` (2026-12-17). They size to their content; `height` is ignored. `TooltipRow` takes an optional muted `note` after the value (a change, a unit) and `active` to highlight a row.
- `@chris/ui/gantt`: a Gantt chart (needs `date-fns`). `Gantt` = task tree + bars on a zoomable day axis (drag the dates or Ctrl + scroll; double-click / Fit to fit), summaries rolled up from their children, milestones, percent done, critical path, slack tails, FS/SS/FF/SF dependency arrows, today line, weekends shaded. Data only (plus `editing`: drag a bar to move it, its right edge to set its length, the handle at its end onto another row to link; the Gantt reports the gesture, the app snaps, saves and reschedules): the app maps its model to `GanttTask`/`GanttDependency`, adds `columns` (they sit in a details pane right of the names, with its own divider: a window onto them like a table: never wider than the columns, dragged narrower its edge cuts through a column and the rest scrolls sideways (its own scrollbar under the pane, or a sideways / Shift + wheel over it), a click on its line or dragging it far left folds it away (a click on the line where it was brings it back); `detailsWidth`/`detailsCollapsed` and their `on…Change` keep the owner's choice) and handles `onTaskClick`, `onStatusClick` (the status icon as a checkbox: check off, confirm a user check; async: ticked at once, back if it rejects), `renderParentMark` (a summary's mark by its name) and `onTaskContextMenu`. A task without a start has a row but no bar. Built from parts exported on their own (`GanttTaskCell`, `GanttTimeHeader`, `GanttBackground`, `GanttDependencies`, `GanttTaskBar`/`GanttSummaryBar`/`GanttMilestone`/`GanttSlackTail`, `GanttLegend`, `GanttZoomControls`, `useGanttZoom`, `useTaskTree`, `createScale`). Gallery: `/gantt.html`. Replaces the old d3 `GanttChart` (2026-12-11).
- `@chris/ui/audio`: sound. `AudioScrubber` is the one seek control in three variants: `line` (plain bar), `bars` (compact waveform; a free pattern from the track id, or real peaks with `real`) and `waveform` (tall trace of the real audio, drag across to zoom in on a glitch). `AudioPlayer` = one sound inline (same variants). `AudioProvider` + `NowPlayingBar` + `TrackList`/`TrackRow` = an app-wide playlist; `useAudioPlayback` (controls, no per-frame re-renders), `useAudioProgress` (time), `useTrack(id)` (a play button elsewhere). Plain `<audio>` playback, peaks decoded with Web Audio; no extra dependency. Only one sound plays at a time. Gallery: `/audio.html`. Taken from worldmusic-landing (2026-12-09).

The library ships as source, so an app only bundles what it imports; the subpaths keep the main entry small and give a widget its own optional dependencies.

## Drag and drop: refs
Anything with an id can be dragged anywhere that takes text: an input bar in any app, a terminal, Claude, the
assistant. A drag carries **refs** (`lib/drag-ref`) in two forms at once:
- `text/plain`: one line per ref, `task:5b54b2db "Job search: triage step stalls"` (`kind:id "title"`). Every text
  field, the terminal and other toolkits take this as typed text; an agent reading it looks the id up
  (`planner show 5b54b2db`). `parseRefs(text)` reads it back (only known kinds: `task`, `event`, `project`, plus any
  `registerRefKind`).
- `application/x-ui-ref+json`: `[{ kind, id, title, data }]`, lossless, for drops into our own apps.

`TaskItem` (so `TaskTree`, the Gantt's names, agent task cards) and `EventItem` are draggable by default
(`draggable={false}` turns it off; `dragRefs` drags a whole selection). The calendar's event chips (week, day, month,
upcoming) and `EventCard` are too; `CalendarDragProvider eventRef={…}` says what an app's event really is (a task's
deadline → `task:<id>`, or `null`: not draggable). Anything else: spread `dragRefProps({ kind, id, title })` on it.
A drop target uses `useRefDrop({ onDrop })` (`over` for its highlight). `ChatComposer` is one: a ref dropped on the
field goes in at the caret, beside it at the end; `onDropRefs` takes them instead (as attachments). With `passThrough`
`useRefDrop` types the text into the field itself (2026-12-22: WebKitGTK, the desktop's apps, inserts nothing from another
window once a drag-over was accepted, so a drop into the assistant's input did nothing).

### Kinds: one look per thing, everywhere
Every ref has a **kind** (`src/refs/kinds.tsx`) that says how it looks: a chip inline, a small card on hovering it,
a row in a list. `<RefChip value={ref} />` draws any of them from just `kind:id` (plus its data when it has it);
`<RefRow>` a list row; `<RefText>` running text with its refs as chips. `Markdown` (so agent replies) and
`ChatComposer` (the refs in a message, over the field, ✕ to take one out) draw them on their own. `RefProvider
onOpen resolve` says how a click opens one and how to fetch what a bare id doesn't carry. `defineKind` adds a kind
or restyles one.

An app gives `RefProvider` its two hands: `resolve={refResolver((r) => <run `ref show kind:id`>)}` (the `ref` command in
~/system/bin looks a kind up; `refDataFromRecord` turns its record into what the kind draws; a result is kept 8 s, so a
status is read again the next time a chip shows) and `onOpen={(r) => <run `ref open kind:id`>}`.

| kind | id | data (what Settings and the agent already use) |
|---|---|---|
| `task` / `project` | planner id | `TaskItemData` (a project: with `children` or `rollup`) |
| `event` | event id | `EventItemData` |
| `model` | usage surface (`claude:cli:main`, `local:qwen3:8b`, `groq:openai/gpt-oss-120b`) or a model id | `ModelData`; `modelFromSurface` (usage now / Settings → Usage), `modelFromCloud` (the agent's cloud counts) |
| `session` | transcript uuid, `thread:work`, a conversation id | `SessionData` (= TaskRun + id, title, task); `sessionFromLive` (`usage live --json`), `sessionFromRun` |
| `build` | sysbuild job id | `BuildJob`; `buildFromJob` (`sysbuild log --json`); a live bar while it builds |
| `commit` | `repo@sha` (`system@15b3555`) | `CommitInfo` (`commitRef`) |
| `generation` | its number | `BuildVersion` |
| `file` / `media` | the absolute path | `FileRef` / `MediaRef` (a thumbnail); their drags also carry the file (`text/uri-list`) |
| `service` | unit name (`agentd`) | `ServiceRef` (a state dot) |

Draggable as such already: TaskItem, EventItem, calendar chips, CommitChip, VersionChip, the task's agent chip (its
session), and the agent's usage, files, media, service and build cards.

## Next.js (server components)
The library works in Next.js (App Router) as well as in the Vite apps. Next.js compiles it like its own code:
```ts
// next.config.ts
const config = { transpilePackages: ["@chris/ui", "@chris/tokens"] };
```
- Every interactive module starts with `"use client"`, so a server page can import any component from `@chris/ui`
  (Vite ignores the directive). A server page can pass plain props (text, numbers, names); handlers like `onClick`
  need a client component of your own.
- Plain helpers live in plain modules, so a server can call them too: `buttonClass` (a `Link` styled as a button),
  `tableRowClass`, `passwordMeetsRules` / `DEFAULT_PASSWORD_RULES` (the same rules on the server), `diffLines`,
  `formatTime`, `TOPUP_AMOUNTS`, `SPLASHES`. `confirm` / `prompt` open a dialog, so they are browser-only.
- Icons are drawn on the first render (also on the server), so they don't pop in after the page loads.
- Forms with a Server Action: `<SubmitButton>` is a submit `Button` that shows its spinner while the form is pending
  (`useFormStatus`).

`npm run check` keeps it that way: `scripts/check-client.mjs` fails on an interactive module without `"use client"` (or
a client module that exports a plain helper), and `scripts/check-ssr.mjs` renders every gallery page on the server
(a component that touches `window` / `document` while rendering fails it). Each gallery page exports `GalleryPage` for
this. Tested in a real Next.js 16 build (server page + client island, prerendered, hydrated in Chrome) on 2026-12-14.

## Rules
- Colours, sizes, radii, type scale and icon size come from the tokens; no hard-coded values here.
- Server-safe (Next.js): an interactive module starts with `"use client"`; a plain helper goes in a plain module (see above).
- Variants carry meaning, not decoration: Button = default / primary / ghost / danger (+ icon-only size); Badge = neutral + status tones.
- Icons: `<Icon name="…" />` with a Lucide name from `scripts/icons.txt`. To add one: a line in `scripts/icons.txt`, then `npm run icons`.
- The same component serves the same job everywhere (a sidebar row is a `NavItem` in browse and in the harness).

## Source layout

```
src/lib/                 cn, selection, icons (generated)
src/primitives/          action, form, overlay, display, navigation, scroll
src/layout/              app shell, sidebar, header, page, sections
src/widgets/             audio, auth, billing, calendar, agent, cards, chat, gantt, inputs, markdown, table (agent, audio, billing, chat, calendar, gantt, markdown, table are subpath entries)
src/charts, src/splash   optional subpaths
```

Primitives import only primitives and lib; widgets import primitives; layout imports primitives. `src/index.ts` re-exports the main set, so app imports don't change.

`@chris/ui/table` holds `DataTable` (sortable, row selection, context menu); it needs `@tanstack/react-table`, an optional peer.

## Licence

MIT, see [LICENSE](LICENSE).
