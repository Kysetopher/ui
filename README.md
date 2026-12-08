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

## Rules
- Colours, sizes, radii, type scale and icon size come from the tokens; no hard-coded values here.
- Variants carry meaning, not decoration: Button = default / primary / ghost / danger (+ icon-only size); Badge = neutral + status tones.
- Icons: `<Icon name="…" />` with a Lucide name from `scripts/icons.txt`. To add one: a line in `scripts/icons.txt`, then `npm run icons`.
- The same component serves the same job everywhere (a sidebar row is a `NavItem` in browse and in the harness).
