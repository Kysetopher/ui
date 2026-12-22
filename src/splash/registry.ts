// Every splash by id (plain module: a server page can list them; the splashes themselves are client components).
import type { ComponentType } from "react";
import { AtlasDriftSplash } from "./atlas-drift-splash";
import { BathymetrySplash } from "./bathymetry-splash";
import { CubeMoireTextureSplash } from "./cube-moire-texture-splash";
import { FloatstarSplash } from "./floatstar-splash";
import { HalftoneSplash } from "./halftone-splash";
import { HexMoireGridSplash } from "./hex-moire-grid-splash";
import { IridescenceSplash } from "./iridescence-splash";
import { LacroixSplash } from "./lacroix-splash";
import { LappetJellyfishSplash } from "./lappet-jellyfish-splash";
import { LappetsSplash } from "./lappets-splash";
import { LappetsVolumeSplash } from "./lappets-volume-splash";
import { PosturizeSplash } from "./posturize-splash";
import { StrataSplash } from "./strata-splash";
import { TessellateSplash } from "./tessellate-splash";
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
  { id: "atlas-drift", label: "Atlas Drift", Component: AtlasDriftSplash },
  { id: "bathymetry", label: "Bathymetry", Component: BathymetrySplash },
  { id: "cube-moire-texture", label: "Cube Moire Texture", Component: CubeMoireTextureSplash },
  { id: "floatstar", label: "Floatstar", Component: FloatstarSplash },
  { id: "halftone", label: "Halftone", Component: HalftoneSplash },
  { id: "hex-moire-grid", label: "Hex Moire Grid", Component: HexMoireGridSplash },
  { id: "iridescence", label: "Iridescence", Component: IridescenceSplash },
  { id: "lacroix", label: "Lacroix", Component: LacroixSplash },
  { id: "lappet-jellyfish", label: "Lappet Jellyfish", Component: LappetJellyfishSplash },
  { id: "lappets", label: "Lappets", Component: LappetsSplash },
  { id: "lappets-volume", label: "Lappets Volume", Component: LappetsVolumeSplash },
  { id: "posturize", label: "Posturize", Component: PosturizeSplash },
  { id: "strata", label: "Strata", Component: StrataSplash },
  { id: "tessellate", label: "Tessellate", Component: TessellateSplash },
  { id: "tideglass", label: "Tideglass", Component: TideglassSplash },
  { id: "undertow", label: "Undertow", Component: UndertowSplash },
  { id: "vertical-lappet-particle-field", label: "Vertical Lappet Particle Field", Component: VerticalLappetParticleFieldSplash },
  { id: "vertical-lappet-tornado", label: "Vertical Lappet Tornado", Component: VerticalLappetTornadoSplash },
  { id: "vertical-volumetric-field", label: "Vertical Volumetric Field", Component: VerticalVolumetricFieldSplash },
  { id: "waveform-silk", label: "Waveform Silk", Component: WaveformSilkSplash },
];

export const splashIds = SPLASHES.map((s) => s.id);
