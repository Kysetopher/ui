// Icons this library draws itself, for things Lucide has no icon for. Drawn in Lucide's style so they sit beside it:
// a 24×24 grid, a 2px stroke, round caps and joins, currentColor, no fill. Each is an SVG body (what goes inside
// <svg viewBox="0 0 24 24">). gen-icons.mjs adds them to the Lucide set, so <Icon name="…"> takes them like any other.
const stroke = (d) => `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${d}"/>`;

export const ownIcons = {
  // Open source: a ring opened at the bottom by a keyhole (after the well-known open-source keyhole, simplified and
  // monochrome as icon sets draw it; not the Open Source Initiative's trademarked logo).
  "open-source": stroke("M9.5 21.7A10 10 0 1 1 14.5 21.7L13.4 15.7A4 4 0 1 0 10.6 15.7Z"),
};
