// Icons this library draws itself, for things Lucide has no icon for. Drawn in Lucide's style so they sit beside it:
// a 24×24 grid, a 2px stroke, round caps and joins, currentColor. A mark (a symbol people know by its solid shape,
// like open source's keyhole) is filled instead. Each is an SVG body (what goes inside
// <svg viewBox="0 0 24 24">). gen-icons.mjs adds them to the Lucide set, so <Icon name="…"> takes them like any other.
const fill = (d) => `<path fill="currentColor" d="${d}"/>`;
const stroke = (d) => `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${d}"/>`;

export const ownIcons = {
  // Open source: a ring opened at the bottom by a keyhole (after the well-known open-source keyhole, simplified and
  // monochrome as icon sets draw it; not the Open Source Initiative's trademarked logo).
  "open-source": fill("M9.3 23.1A11.5 11.5 0 1 1 14.7 23.1L13.6 16.4A4.3 4.3 0 1 0 10.4 16.4Z"),
};
