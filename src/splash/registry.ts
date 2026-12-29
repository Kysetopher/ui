// Every splash by id (plain module: a server page can list them; the splashes themselves are client components).
import type { ComponentType } from "react";
import { AtlasDriftSplash } from "./atlas-drift-splash";
import { AttractorSplash } from "./attractor-splash";
import { BathymetrySplash } from "./bathymetry-splash";
import { CubeMoireTextureSplash } from "./cube-moire-texture-splash";
import { FloatstarSplash } from "./floatstar-splash";
import { HalftoneSplash } from "./halftone-splash";
import { HexMoireGridSplash } from "./hex-moire-grid-splash";
import { IridescenceSplash } from "./iridescence-splash";
import { JuliaSplash } from "./julia-splash";
import { LacroixSplash } from "./lacroix-splash";
import { LappetJellyfishSplash } from "./lappet-jellyfish-splash";
import { MercurySplash } from "./mercury-splash";
import { NebulaSplash } from "./nebula-splash";
import { PosturizeSplash } from "./posturize-splash";
import { QuasicrystalSplash } from "./quasicrystal-splash";
import { ShardsSplash } from "./shards-splash";
import { StrataSplash } from "./strata-splash";
import { TessellateSplash } from "./tessellate-splash";
import { TruchetSplash } from "./truchet-splash";
import { TuringSplash } from "./turing-splash";
import { UndertowSplash } from "./undertow-splash";
import { VerticalLappetTornadoSplash } from "./vertical-lappet-tornado-splash";
import { WaveformSilkSplash } from "./waveform-silk-splash";

export type SplashProps = { /** Any CSS colour the palette is built from. Default: the theme's primary colour. */ color?: string };
export type SplashEntry = { id: string; label: string; Component: ComponentType<SplashProps>; /** Handles light themes itself (the Splash wrapper does not invert it). */ themed?: boolean };

/** Every splash: animated canvas backgrounds that fill their (positioned) parent. */
export const SPLASHES: SplashEntry[] = [
  { id: "atlas-drift", label: "Atlas Drift", Component: AtlasDriftSplash },
  { themed: true, id: "attractor", label: "Attractor", Component: AttractorSplash },
  { id: "bathymetry", label: "Bathymetry", Component: BathymetrySplash },
  { id: "cube-moire-texture", label: "Cube Moire Texture", Component: CubeMoireTextureSplash },
  { id: "floatstar", label: "Floatstar", Component: FloatstarSplash },
  { id: "halftone", label: "Halftone", Component: HalftoneSplash },
  { id: "hex-moire-grid", label: "Hex Moire Grid", Component: HexMoireGridSplash },
  { id: "iridescence", label: "Iridescence", Component: IridescenceSplash },
  { themed: true, id: "julia", label: "Julia", Component: JuliaSplash },
  { id: "lacroix", label: "Lacroix", Component: LacroixSplash },
  { id: "lappet-jellyfish", label: "Lappet Jellyfish", Component: LappetJellyfishSplash },
  { id: "mercury", label: "Mercury", Component: MercurySplash },
  { id: "nebula", label: "Nebula", Component: NebulaSplash },
  { id: "posturize", label: "Posturize", Component: PosturizeSplash },
  { themed: true, id: "quasicrystal", label: "Quasicrystal", Component: QuasicrystalSplash },
  { id: "shards", label: "Shards", Component: ShardsSplash },
  { id: "strata", label: "Strata", Component: StrataSplash },
  { id: "tessellate", label: "Tessellate", Component: TessellateSplash },
  { themed: true, id: "truchet", label: "Truchet", Component: TruchetSplash },
  { themed: true, id: "turing", label: "Turing", Component: TuringSplash },
  { id: "undertow", label: "Undertow", Component: UndertowSplash },
  { id: "vertical-lappet-tornado", label: "Vertical Lappet Tornado", Component: VerticalLappetTornadoSplash },
  { id: "waveform-silk", label: "Waveform Silk", Component: WaveformSilkSplash },
];

export const splashIds = SPLASHES.map((s) => s.id);
