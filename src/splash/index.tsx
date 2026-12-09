import type { ComponentType } from "react";
import { useEffect, useState } from "react";
import { AbyssBloomSplash } from "./abyss-bloom-splash";
import { AtlasDriftSplash } from "./atlas-drift-splash";
import { BathymetrySplash } from "./bathymetry-splash";
import { CubeMoireTextureSplash } from "./cube-moire-texture-splash";
import { FloatstarSplash } from "./floatstar-splash";
import { HalftoneFieldSplash } from "./halftone-field-splash";
import { HexCurrentSplash } from "./hex-current-splash";
import { HexLatticeSplash } from "./hex-lattice-splash";
import { HexMoireGridSplash } from "./hex-moire-grid-splash";
import { LappetsSplash } from "./lappets-splash";
import { LappetsVolumeSplash } from "./lappets-volume-splash";
import { LappetsFieldSplash } from "./lappets-volume-study-splash";
import { MoireWaterSplash } from "./moire-water-splash";
import { PosturizeSplash } from "./posturize-splash";
import { StrataSplash } from "./strata-splash";
import { TideglassSplash } from "./tideglass-splash";
import { UndertowSplash } from "./undertow-splash";
import { VerticalLappetParticleFieldSplash } from "./vertical-lappet-particle-field-splash";
import { VerticalLappetTornadoSplash } from "./vertical-lappet-tornado-splash";
import { VerticalVolumetricFieldSplash } from "./vertical-volumetric-field-splash";
import { WaveformSilkSplash } from "./waveform-silk-splash";

export type SplashProps = { /** Any CSS colour the palette is built from. Default: the theme's primary colour. */ color?: string };
export type SplashEntry = { id: string; label: string; Component: ComponentType<SplashProps> };

/** Every splash: animated canvas backgrounds that fill their (positioned) parent. */
export const SPLASHES: SplashEntry[] = [
  { id: "abyss-bloom", label: "Abyss Bloom", Component: AbyssBloomSplash },
  { id: "atlas-drift", label: "Atlas Drift", Component: AtlasDriftSplash },
  { id: "bathymetry", label: "Bathymetry", Component: BathymetrySplash },
  { id: "cube-moire-texture", label: "Cube Moire Texture", Component: CubeMoireTextureSplash },
  { id: "floatstar", label: "Floatstar", Component: FloatstarSplash },
  { id: "halftone-field", label: "Halftone Field", Component: HalftoneFieldSplash },
  { id: "hex-current", label: "Hex Current", Component: HexCurrentSplash },
  { id: "hex-lattice", label: "Hex Lattice", Component: HexLatticeSplash },
  { id: "hex-moire-grid", label: "Hex Moire Grid", Component: HexMoireGridSplash },
  { id: "lappets", label: "Lappets", Component: LappetsSplash },
  { id: "lappets-volume", label: "Lappets Volume", Component: LappetsVolumeSplash },
  { id: "lappets-volume-study", label: "Lappets Volume Study", Component: LappetsFieldSplash },
  { id: "moire-water", label: "Moire Water", Component: MoireWaterSplash },
  { id: "posturize", label: "Posturize", Component: PosturizeSplash },
  { id: "strata", label: "Strata", Component: StrataSplash },
  { id: "tideglass", label: "Tideglass", Component: TideglassSplash },
  { id: "undertow", label: "Undertow", Component: UndertowSplash },
  { id: "vertical-lappet-particle-field", label: "Vertical Lappet Particle Field", Component: VerticalLappetParticleFieldSplash },
  { id: "vertical-lappet-tornado", label: "Vertical Lappet Tornado", Component: VerticalLappetTornadoSplash },
  { id: "vertical-volumetric-field", label: "Vertical Volumetric Field", Component: VerticalVolumetricFieldSplash },
  { id: "waveform-silk", label: "Waveform Silk", Component: WaveformSilkSplash },
];

export const splashIds = SPLASHES.map((s) => s.id);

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
