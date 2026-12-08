import type * as THREE from "three";
import type { SurfaceKit } from "../surfaces";

export type LandmarkPackCategory = "ancient" | "megastructure" | "skyline" | "infrastructure" | "scifi";

export type HotspotCategoryKey =
  | "wonder"
  | "engineering"
  | "history"
  | "secret"
  | "archaeology"
  | "military";

export type RawHotspotCategory =
  | "建筑奇观"
  | "考古之谜"
  | "历史传奇"
  | "工程智慧"
  | "隐秘空间"
  | "军事奇迹";

export interface WonderPackLocale {
  name: string;
  place: string;
  completed: string;
  blurb: string;
  specs?: Record<string, string>;
}

export interface HotspotPackLocale {
  name: string;
  summary: string;
  description: string;
  funFact: string;
}

export interface LandmarkPackHotspot {
  id: string;
  category: HotspotCategoryKey;
  /** Coordinates in the landmark 3D Group's local space (meters, Y-up, ground y=0). */
  position: [number, number, number];
  /** Target camera distance for close-up inspection (meters). */
  focusDistance: number;
  /** Optional close-up camera heading (degrees). */
  focusHeading?: number;
  /** Optional close-up camera pitch (degrees). */
  focusPitch?: number;
  /** English (`en`) is required; `zh-CN` and `ja` are optional and fall back to English. */
  locales: {
    en: HotspotPackLocale;
    "zh-CN"?: Partial<HotspotPackLocale>;
    ja?: Partial<HotspotPackLocale>;
  };
}

export interface LandmarkPackPhoto {
  /** Path under `public/photos/` (e.g. `"/photos/my-tower.jpg"`) or an HTTPS image URL. */
  image: string;
  fallbackImage?: string;
  /** Canonical attribution page URL (e.g. Wikimedia Commons file page). */
  page: string;
  /** Author & license credit (e.g. `"Photo: Jane Doe / Wikimedia Commons · CC BY-SA 4.0"`). */
  credit: string;
  alt: string;
}

export interface LandmarkPackManifest {
  /** Optional Landmark Pack SDK schema version (currently 1). */
  sdkVersion?: 1;
  /** Unique lowercase slug matching the folder name under `src/landmarks/packs/<id>/`. */
  id: string;
  category: LandmarkPackCategory;
  /** Accent hex color (e.g. `"#6cb4ff"`). */
  color: string;
  longitude: number;
  latitude: number;
  /** Initial camera-to-target distance in meters. */
  flyDistance: number;
  flyHeading: number;
  flyPitch: number;
  flyDuration: number;
  labelHeight: number;
  lookHeight?: number;
  modelHeight?: number;
  /** True bearing (degrees) of local +Z: 0° = North (+Z=N, -Z=S, +X=W, -X=E), 90° = East, 180° = South (+X=E, +Z=S), 270° = West. */
  modelHeading?: number;
  /** Whether the model exposes `group.userData.setNightMode`. Defaults to `true`. */
  hasInspection?: boolean;
  /** Optional custom camera framing for `preview.html?id=<id>`. */
  previewFrame?: {
    pos: [number, number, number];
    look: [number, number, number];
  };
  /** Optional contributor attribution. */
  author?: {
    name: string;
    url?: string;
  };
  /** English (`en`) is required; `zh-CN` and `ja` are optional and fall back to English. */
  locales: {
    en: WonderPackLocale;
    "zh-CN"?: Partial<WonderPackLocale>;
    ja?: Partial<WonderPackLocale>;
  };
  /** Optional real-world reference photo with license attribution. */
  photo?: LandmarkPackPhoto;
  /** Optional 3D inspection hotspots (recommended: 3+ per landmark). */
  hotspots?: LandmarkPackHotspot[];
}

export type LandmarkPackBuilder = (kit: SurfaceKit) => THREE.Group;

export interface LandmarkPackModelModule {
  default?: LandmarkPackBuilder;
  createLandmark?: LandmarkPackBuilder;
}

export interface NormalizedPackWonder {
  id: string;
  index: number;
  category: LandmarkPackCategory;
  nameZh: string;
  nameEn: string;
  place: string;
  completed: string;
  color: string;
  longitude: number;
  latitude: number;
  flyDistance: number;
  flyHeading: number;
  flyPitch: number;
  flyDuration: number;
  labelHeight: number;
  lookHeight?: number;
  modelHeight?: number;
  modelHeading?: number;
  blurb: string;
  specs?: Record<string, string>;
  hasInspection?: boolean;
}

export interface NormalizedPackHotspot {
  id: string;
  wonderId: string;
  nameZh: string;
  nameEn: string;
  category: RawHotspotCategory;
  position: [number, number, number];
  focusDistance: number;
  focusHeading?: number;
  focusPitch?: number;
  summary: string;
  description: string;
  funFact: string;
}

/**
 * Type-safe identity helper for defining a self-contained landmark pack manifest.
 * Lives in a leaf module with zero glob imports to prevent ESM circular dependencies.
 */
export function defineLandmarkPack(manifest: LandmarkPackManifest): LandmarkPackManifest {
  return manifest;
}
