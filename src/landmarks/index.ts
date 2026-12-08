import * as THREE from "three";
import { finishSurfaces, type SurfaceKit } from "../surfaces";
import { attachLandmarkLines } from "./_lines";

export { attachLandmarkLines } from "./_lines";
import { PACK_MODEL_LOADERS } from "./pack";
export * from "./_shared";
export * from "./pack";

export type LandmarkBuilder = (kit: SurfaceKit) => THREE.Group;

export function withMeterUvs(id: string, build: (kit: SurfaceKit) => THREE.Group): LandmarkBuilder {
  return (kit: SurfaceKit) => {
    const group = build(kit);
    finishSurfaces(group, 7);
    attachLandmarkLines(group, id);
    return group;
  };
}

/**
 * Dynamic import loaders for 43 landmarks.
 * Each landmark is split into an independent code chunk downloaded and executed on demand.
 */
export const LANDMARK_LOADERS: Record<string, () => Promise<LandmarkBuilder>> = {
  giza: async () => withMeterUvs("giza", (await import("./giza")).createGiza),
  wall: async () => withMeterUvs("wall", (await import("./wall")).createGreatWall),
  petra: async () => withMeterUvs("petra", (await import("./petra")).createPetra),
  colosseum: async () => withMeterUvs("colosseum", (await import("./colosseum")).createColosseum),
  chichen: async () => withMeterUvs("chichen", (await import("./chichen")).createChichenItza),
  machu: async () => withMeterUvs("machu", (await import("./machu")).createMachuPicchu),
  taj: async () => withMeterUvs("taj", (await import("./taj")).createTajMahal),
  christ: async () => withMeterUvs("christ", (await import("./christ")).createChrist),
  pentagon: async () => withMeterUvs("pentagon", (await import("./pentagon")).createPentagon),
  fast: async () => withMeterUvs("fast", (await import("./fast")).createFastTelescope),
  burj: async () => withMeterUvs("burj", (await import("./burj")).createBurjKhalifa),
  apple: async () => withMeterUvs("apple", (await import("./apple")).createApplePark),
  sydney: async () => withMeterUvs("sydney", (await import("./sydney")).createSydneyOperaHouse),
  globalcenter: async () => withMeterUvs("globalcenter", (await import("./globalcenter")).createChengduGlobalCenter),
  hzmb: async () => withMeterUvs("hzmb", (await import("./hzmb")).createHZMB),
  goldengate: async () => withMeterUvs("goldengate", (await import("./goldengate")).createGoldenGateBridge),
  svalbard: async () => withMeterUvs("svalbard", (await import("./svalbard")).createSvalbardSeedVault),
  liberty: async () => withMeterUvs("liberty", (await import("./liberty")).createStatueOfLiberty),
  defense: async () => withMeterUvs("defense", (await import("./defense")).createGrandeArche),
  eiffel: async () => withMeterUvs("eiffel", (await import("./eiffel")).createEiffelTower),
  parthenon: async () => withMeterUvs("parthenon", (await import("./parthenon")).createParthenon),
  futuremuseum: async () => withMeterUvs("futuremuseum", (await import("./futuremuseum")).createMuseumOfTheFuture),
  sagrada: async () => withMeterUvs("sagrada", (await import("./sagrada")).createSagradaFamilia),
  himeji: async () => withMeterUvs("himeji", (await import("./himeji")).createHimeji),
  triomphe: async () => withMeterUvs("triomphe", (await import("./triomphe")).createArcDeTriomphe),
  elisabeth: async () => withMeterUvs("elisabeth", (await import("./elisabeth")).createPrincessElisabethStation),
  djenne: async () => withMeterUvs("djenne", (await import("./djenne")).createGreatMosqueOfDjenne),
  akashi: async () => withMeterUvs("akashi", (await import("./akashi")).createAkashiKaikyoBridge),
  neuschwanstein: async () => withMeterUvs("neuschwanstein", (await import("./neuschwanstein")).createNeuschwansteinCastle),
  stonehenge: async () => withMeterUvs("stonehenge", (await import("./stonehenge")).createStonehenge),
  alma: async () => withMeterUvs("alma", (await import("./alma")).createAlmaObservatory),
  sphere: async () => withMeterUvs("sphere", (await import("./sphere")).createSphereLasVegas),
  taipei101: async () => withMeterUvs("taipei101", (await import("./taipei101")).createTaipei101),
  shard: async () => withMeterUvs("shard", (await import("./shard")).createTheShard),
  cntower: async () => withMeterUvs("cntower", (await import("./cntower")).createCnTower),
  lc39a: async () => withMeterUvs("lc39a", (await import("./lc39a")).createLaunchComplex39A),
  summitcamp: async () => withMeterUvs("summitcamp", (await import("./summitcamp")).createSummitCamp),
  skytree: async () => withMeterUvs("skytree", (await import("./skytree")).createTokyoSkytree),
  millau: async () => withMeterUvs("millau", (await import("./millau")).createMillauViaduct),
  towerbridge: async () => withMeterUvs("towerbridge", (await import("./towerbridge")).createTowerBridge),
  marinabaysands: async () => withMeterUvs("marinabaysands", (await import("./marinabaysands")).createMarinaBaySands),
  moai: async () => withMeterUvs("moai", (await import("./moai")).createMoaiTongariki),
  stbasil: async () => withMeterUvs("stbasil", (await import("./stbasil")).createSaintBasilsCathedral),
  kansai: () => import("./kansai").then((m) => m.createKansaiAirport),
  merdeka118: () => import("./merdeka118").then((m) => m.createMerdeka118),
  angkorwat: () => import("./angkorwat").then((m) => m.createAngkorWat),
  potala: () => import("./potala").then((m) => m.createPotalaPalace),
  burjalarab: () => import("./burjalarab").then((m) => m.createBurjAlArab),
  goryokaku: () => import("./goryokaku").then((m) => m.createGoryokaku),
  bourtange: () => import("./bourtange").then((m) => m.createBourtange),
  avengerstower: () => import("./avengerstower").then((m) => m.createAvengersTower),
  ...Object.fromEntries(
    Object.entries(PACK_MODEL_LOADERS).map(([id, loadBuilder]) => [
      id,
      async () => withMeterUvs(id, await loadBuilder()),
    ]),
  ),
};

const _builderCache = new Map<string, LandmarkBuilder>();

/**
 * Lazily loads a single landmark builder on demand (with in-memory caching)
 */
export async function loadLandmarkBuilder(id: string): Promise<LandmarkBuilder | undefined> {
  if (_builderCache.has(id)) {
    return _builderCache.get(id);
  }
  const loader = LANDMARK_LOADERS[id];
  if (!loader) return undefined;
  const builder = await loader();
  _builderCache.set(id, builder);
  return builder;
}

/**
 * Preloads all landmark modules
 */
export async function preloadAllLandmarks(): Promise<void> {
  const ids = Object.keys(LANDMARK_LOADERS);
  await Promise.all(ids.map((id) => loadLandmarkBuilder(id)));
}
