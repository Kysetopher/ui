"use client";

import { useEffect, useState } from "react";
import { SPLASHES } from "./registry";

/** The theme's primary colour as rgb(), so splashes follow the theme. Updates when `data-theme` changes. */
export function useThemeColor(): string {
  const read = () => {
    const probe = document.createElement("span");
    probe.style.color = "var(--color-primary)";
    document.body.appendChild(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  };
  const [color, setColor] = useState("#38bdf8");
  useEffect(() => {
    setColor(read());
    const mo = new MutationObserver(() => setColor(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return color;
}

/** One splash by id, filling its parent (give the parent `relative` and a size). */
export function Splash({ name, color }: { name: string; color?: string }) {
  const theme = useThemeColor();
  const entry = SPLASHES.find((s) => s.id === name);
  if (!entry) return null;
  return <entry.Component color={color ?? theme} />;
}
