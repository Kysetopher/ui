# @chris/ui

Shared React primitives for the desktop's apps (calendar, application-harness, browse). Tailwind v4 + `@chris/tokens`;
**Lucide icons only, through Iconify (bundled offline)**; one look, few variants. Source package: no build step.

    npm run gallery      # every component, the type scale and the icons, with a theme switcher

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
- `@chris/ui`: the primitives, layout and general widgets (inputs, cards, auth). Calendar and markdown are still exported here too, but new code should import them from the subpaths below; once every app has, they leave the main entry and their dependencies become optional.
- `@chris/ui/calendar`, `@chris/ui/markdown`: calendar views and pickers (date-fns); the Markdown renderer (react-markdown).
- `@chris/ui/chat`: chat log, messages, composer, suggestions, choices, diff review, plan card. No backend: the app supplies messages and `onSend`.
- `@chris/ui/billing`: plan badges and coins, credit donut, pricing cards, top-up card, payment method card, notice panel, and a `PaymentForm` shell. No payment-provider code: the app passes the provider's fields as children and `onSubmit`.
- `@chris/ui/charts`, `@chris/ui/splash`: as before.
- `@chris/ui/audio`: sound. `AudioScrubber` is the one seek control in three variants: `line` (plain bar), `bars` (compact waveform; a free pattern from the track id, or real peaks with `real`) and `waveform` (tall trace of the real audio, drag across to zoom in on a glitch). `AudioPlayer` = one sound inline (same variants). `AudioProvider` + `NowPlayingBar` + `TrackList`/`TrackRow` = an app-wide playlist; `useAudioPlayback` (controls, no per-frame re-renders), `useAudioProgress` (time), `useTrack(id)` (a play button elsewhere). Plain `<audio>` playback, peaks decoded with Web Audio; no extra dependency. Only one sound plays at a time. Gallery: `/audio.html`. Taken from worldmusic-landing (2026-12-09).

The library ships as source, so an app only bundles what it imports; the subpaths keep the main entry small and give a widget its own optional dependencies.

## Rules
- Colours, sizes, radii, type scale and icon size come from the tokens; no hard-coded values here.
- Variants carry meaning, not decoration: Button = default / primary / ghost / danger (+ icon-only size); Badge = neutral + status tones.
- Icons: `<Icon name="…" />` with a Lucide name from `scripts/icons.txt`. To add one: a line in `scripts/icons.txt`, then `npm run icons`.
- The same component serves the same job everywhere (a sidebar row is a `NavItem` in browse and in the harness).

## Source layout

```
src/lib/                 cn, selection, icons (generated)
src/primitives/          action, form, overlay, display, navigation, scroll
src/layout/              app shell, sidebar, header, page, sections
src/widgets/             audio, auth, billing, calendar, cards, chat, inputs, markdown (audio, billing, chat, calendar, markdown are subpath entries)
src/charts, src/splash   optional subpaths
```

Primitives import only primitives and lib; widgets import primitives; layout imports primitives. `src/index.ts` re-exports the main set, so app imports don't change.

`@chris/ui/table` holds `DataTable` (sortable, row selection, context menu); it needs `@tanstack/react-table`, an optional peer.
