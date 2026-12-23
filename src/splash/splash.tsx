"use client";

import { useEffect, useState } from "react";
import { SPLASHES } from "./registry";
import { isLight, readDesktop, setInvertMode } from "./lib/ground";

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

/** True while the theme's desktop colour is light. Updates when `data-theme` changes. */
function useLightTheme(): boolean {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const read = () => setLight(isLight(readDesktop()));
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return light;
}

/**
 * One splash by id, filling its parent (give the parent `relative` and a size). It sits on the theme's desktop
 * colour: on a light theme a splash designed for a dark ground is inverted (hues kept) so it still matches.
 */
export function Splash({ name, color }: { name: string; color?: string }) {
  const theme = useThemeColor();
  const light = useLightTheme();
  const entry = SPLASHES.find((s) => s.id === name);
  if (!entry) return null;
  const invert = light && !entry.themed;
  setInvertMode(invert);
  const view = <entry.Component key={invert ? "inv" : "std"} color={color ?? theme} />;
  if (!invert) return view;
  return (
    <div className="absolute inset-0" style={{ filter: "invert(1) hue-rotate(180deg)" }}>
      {view}
    </div>
  );
}
