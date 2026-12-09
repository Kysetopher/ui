/** The chart series colours: five greys from the theme (`--color-chart-1..5`), so charts follow every theme. */
export const CHART_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

/** A colour at a given opacity (0..1), usable in SVG attributes and CSS. */
export const withAlpha = (color: string, alpha: number) => `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;
