import type { HotspotLocaleData, LocaleCode, WonderLocaleData } from "../i18n/types";
import type {
  HotspotCategoryKey,
  LandmarkPackBuilder,
  LandmarkPackCategory,
  LandmarkPackManifest,
  LandmarkPackModelModule,
  LandmarkPackPhoto,
  NormalizedPackHotspot,
  NormalizedPackWonder,
  RawHotspotCategory,
} from "./packTypes";

export * from "./packTypes";

const HOTSPOT_CATEGORY_MAP: Record<HotspotCategoryKey, RawHotspotCategory> = {
  wonder: "建筑奇观",
  engineering: "工程智慧",
  history: "历史传奇",
  secret: "隐秘空间",
  archaeology: "考古之谜",
  military: "军事奇迹",
};

const PACK_ID_RE = /^[a-z0-9][a-z0-9-]{1,47}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_CATEGORIES = new Set<LandmarkPackCategory>([
  "ancient",
  "megastructure",
  "skyline",
  "infrastructure",
  "scifi",
]);

/**
 * Validates a landmark pack manifest and returns a list of human-readable error strings (empty = valid).
 */
export function validateLandmarkPack(
  manifest: LandmarkPackManifest,
  opts?: { folderName?: string; hasModelModule?: boolean; existingIds?: ReadonlySet<string> },
): string[] {
  const errors: string[] = [];

  if (!manifest || typeof manifest !== "object") {
    return ["Manifest must be a non-null object."];
  }
  if (!PACK_ID_RE.test(manifest.id)) {
    errors.push(`Invalid pack id "${manifest.id}": must match ${PACK_ID_RE}.`);
  }
  if (opts?.folderName && opts.folderName !== manifest.id) {
    errors.push(`Pack id "${manifest.id}" must match its folder name "${opts.folderName}".`);
  }
  if (opts?.existingIds?.has(manifest.id)) {
    errors.push(`Duplicate landmark id "${manifest.id}" conflicts with an existing landmark.`);
  }
  if (opts?.hasModelModule === false) {
    errors.push(`Pack "${manifest.id}" is missing its sibling model.ts file.`);
  }
  if (!VALID_CATEGORIES.has(manifest.category)) {
    errors.push(`Invalid category "${manifest.category}" for pack "${manifest.id}".`);
  }
  if (!HEX_COLOR_RE.test(manifest.color)) {
    errors.push(`Invalid hex color "${manifest.color}" for pack "${manifest.id}" (expected #rrggbb).`);
  }
  if (typeof manifest.latitude !== "number" || manifest.latitude < -90 || manifest.latitude > 90) {
    errors.push(`Invalid latitude ${manifest.latitude} for pack "${manifest.id}" (must be in [-90, 90]).`);
  }
  if (typeof manifest.longitude !== "number" || manifest.longitude < -180 || manifest.longitude > 180) {
    errors.push(`Invalid longitude ${manifest.longitude} for pack "${manifest.id}" (must be in [-180, 180]).`);
  }
  if (typeof manifest.flyDistance !== "number" || manifest.flyDistance <= 0) {
    errors.push(`flyDistance must be > 0 for pack "${manifest.id}".`);
  }

  const en = manifest.locales?.en;
  if (!en) {
    errors.push(`Pack "${manifest.id}" must provide required English locale (locales.en).`);
  } else {
    if (!en.name?.trim()) errors.push(`Pack "${manifest.id}" is missing locales.en.name.`);
    if (!en.place?.trim()) errors.push(`Pack "${manifest.id}" is missing locales.en.place.`);
    if (!en.completed?.trim()) errors.push(`Pack "${manifest.id}" is missing locales.en.completed.`);
    if (!en.blurb?.trim() || en.blurb.trim().length < 15) {
      errors.push(`Pack "${manifest.id}" locales.en.blurb must be at least 15 characters.`);
    }
  }

  if (manifest.photo) {
    if (!manifest.photo.image?.trim()) errors.push(`Pack "${manifest.id}" photo.image must not be empty.`);
    if (!/^https?:\/\//.test(manifest.photo.page ?? "")) {
      errors.push(`Pack "${manifest.id}" photo.page must be a valid http(s) attribution URL.`);
    }
    if (!manifest.photo.credit?.trim()) errors.push(`Pack "${manifest.id}" photo.credit must not be empty.`);
    if (!manifest.photo.alt?.trim()) errors.push(`Pack "${manifest.id}" photo.alt must not be empty.`);
  }

  if (manifest.hotspots) {
    const hsIds = new Set<string>();
    for (const hs of manifest.hotspots) {
      if (!hs.id?.trim()) errors.push(`Pack "${manifest.id}" has a hotspot with empty id.`);
      if (hsIds.has(hs.id)) errors.push(`Pack "${manifest.id}" has duplicate hotspot id "${hs.id}".`);
      hsIds.add(hs.id);
      if (!HOTSPOT_CATEGORY_MAP[hs.category]) {
        errors.push(`Pack "${manifest.id}" hotspot "${hs.id}" has invalid category "${hs.category}".`);
      }
      if (!Array.isArray(hs.position) || hs.position.length !== 3 || hs.position.some((v) => !Number.isFinite(v))) {
        errors.push(`Pack "${manifest.id}" hotspot "${hs.id}" must have a finite [x, y, z] position.`);
      }
      if (typeof hs.focusDistance !== "number" || hs.focusDistance <= 0) {
        errors.push(`Pack "${manifest.id}" hotspot "${hs.id}" focusDistance must be > 0.`);
      }
      if (!hs.locales?.en?.name?.trim() || !hs.locales?.en?.summary?.trim() || !hs.locales?.en?.description?.trim()) {
        errors.push(`Pack "${manifest.id}" hotspot "${hs.id}" must provide locales.en (name, summary, description).`);
      }
    }
  }

  return errors;
}

/**
 * Converts a pack manifest into the normalized `Wonder` record used by the app.
 * Falls back cleanly to English when `zh-CN` is not provided.
 */
export function packToWonder(manifest: LandmarkPackManifest, index: number): NormalizedPackWonder {
  const en = manifest.locales.en;
  const zh = manifest.locales["zh-CN"];
  return {
    id: manifest.id,
    index,
    category: manifest.category,
    nameZh: zh?.name?.trim() || en.name,
    nameEn: en.name,
    place: zh?.place?.trim() || en.place,
    completed: zh?.completed?.trim() || en.completed,
    color: manifest.color,
    longitude: manifest.longitude,
    latitude: manifest.latitude,
    flyDistance: manifest.flyDistance,
    flyHeading: manifest.flyHeading,
    flyPitch: manifest.flyPitch,
    flyDuration: manifest.flyDuration,
    labelHeight: manifest.labelHeight,
    lookHeight: manifest.lookHeight,
    modelHeight: manifest.modelHeight,
    modelHeading: manifest.modelHeading,
    blurb: zh?.blurb?.trim() || en.blurb,
    specs: zh?.specs ?? en.specs,
    hasInspection: manifest.hasInspection ?? true,
  };
}

/**
 * Converts a pack's hotspots into normalized `Hotspot` records (with English fallback for zh-CN base fields).
 */
export function packToHotspots(manifest: LandmarkPackManifest): NormalizedPackHotspot[] {
  if (!manifest.hotspots?.length) return [];
  return manifest.hotspots.map((hs) => {
    const en = hs.locales.en;
    const zh = hs.locales["zh-CN"];
    return {
      id: hs.id,
      wonderId: manifest.id,
      nameZh: zh?.name?.trim() || en.name,
      nameEn: en.name,
      category: HOTSPOT_CATEGORY_MAP[hs.category],
      position: hs.position,
      focusDistance: hs.focusDistance,
      focusHeading: hs.focusHeading,
      focusPitch: hs.focusPitch,
      summary: zh?.summary?.trim() || en.summary,
      description: zh?.description?.trim() || en.description,
      funFact: zh?.funFact?.trim() || en.funFact,
    };
  });
}

/**
 * Builds per-locale override maps for a pack so the i18n engine resolves `en`, `zh-CN`, and `ja`
 * seamlessly with English fallback when optional translations are omitted.
 */
export function packToLocaleOverrides(manifest: LandmarkPackManifest): {
  wonders: Record<LocaleCode, Record<string, WonderLocaleData>>;
  hotspots: Record<LocaleCode, Record<string, HotspotLocaleData>>;
} {
  const wonders: Record<LocaleCode, Record<string, WonderLocaleData>> = {
    en: {},
    "zh-CN": {},
    ja: {},
  };
  const hotspots: Record<LocaleCode, Record<string, HotspotLocaleData>> = {
    en: {},
    "zh-CN": {},
    ja: {},
  };

  const en = manifest.locales.en;
  wonders.en[manifest.id] = {
    name: en.name,
    place: en.place,
    completed: en.completed,
    blurb: en.blurb,
    specs: en.specs ?? {},
  };

  for (const loc of ["zh-CN", "ja"] as const) {
    const ov = manifest.locales[loc];
    wonders[loc][manifest.id] = {
      name: ov?.name?.trim() || en.name,
      place: ov?.place?.trim() || en.place,
      completed: ov?.completed?.trim() || en.completed,
      blurb: ov?.blurb?.trim() || en.blurb,
      specs: ov?.specs ?? en.specs ?? {},
    };
  }

  for (const hs of manifest.hotspots ?? []) {
    const hEn = hs.locales.en;
    hotspots.en[hs.id] = {
      name: hEn.name,
      summary: hEn.summary,
      description: hEn.description,
      funFact: hEn.funFact,
    };
    for (const loc of ["zh-CN", "ja"] as const) {
      const hOv = hs.locales[loc];
      hotspots[loc][hs.id] = {
        name: hOv?.name?.trim() || hEn.name,
        summary: hOv?.summary?.trim() || hEn.summary,
        description: hOv?.description?.trim() || hEn.description,
        funFact: hOv?.funFact?.trim() || hEn.funFact,
      };
    }
  }

  return { wonders, hotspots };
}

function extractFolderName(globPath: string): string {
  const match = globPath.match(/\/packs\/([^/]+)\//);
  return match ? match[1] : "";
}

// Auto-discover all self-contained landmark packs under `src/landmarks/packs/<id>/`.
// Manifests are loaded eagerly (tiny metadata); 3D models are loaded lazily as independent Vite chunks.
const discoveredManifestModules = import.meta.glob<{ default: LandmarkPackManifest }>(
  "./packs/*/manifest.ts",
  { eager: true },
);

const discoveredModelModules = import.meta.glob<LandmarkPackModelModule>("./packs/*/model.ts");

export interface DiscoveredPackEntry {
  folderName: string;
  manifest: LandmarkPackManifest;
  modelLoader?: () => Promise<LandmarkPackModelModule>;
}

const modelLoaderByFolder = new Map<string, () => Promise<LandmarkPackModelModule>>();
for (const [path, loader] of Object.entries(discoveredModelModules)) {
  const folder = extractFolderName(path);
  if (folder) modelLoaderByFolder.set(folder, loader);
}

export interface InvalidPackRecord {
  folderName: string;
  errors: string[];
}

export function filterValidPacks(
  rawEntries: DiscoveredPackEntry[],
  reservedIds?: ReadonlySet<string>,
): { valid: DiscoveredPackEntry[]; invalid: InvalidPackRecord[] } {
  const valid: DiscoveredPackEntry[] = [];
  const invalid: InvalidPackRecord[] = [];
  const seenIds = new Set<string>(reservedIds ?? []);

  const sorted = [...rawEntries].sort((a, b) =>
    (a.manifest?.id ?? a.folderName).localeCompare(b.manifest?.id ?? b.folderName),
  );

  for (const entry of sorted) {
    const errors = validateLandmarkPack(entry.manifest, {
      folderName: entry.folderName,
      hasModelModule: Boolean(entry.modelLoader),
      existingIds: seenIds,
    });
    if (errors.length > 0) {
      invalid.push({ folderName: entry.folderName, errors });
      console.error(`[LandmarkPack] Skipped invalid pack "${entry.folderName}": ${errors.join(" | ")}`);
      continue;
    }
    seenIds.add(entry.manifest.id);
    valid.push(entry);
  }

  return { valid, invalid };
}

const _rawDiscovered: DiscoveredPackEntry[] = Object.entries(discoveredManifestModules).map(([path, mod]) => {
  const folderName = extractFolderName(path);
  return {
    folderName,
    manifest: mod?.default,
    modelLoader: modelLoaderByFolder.get(folderName),
  };
});

const _filtered = filterValidPacks(_rawDiscovered);
export const DISCOVERED_PACKS: DiscoveredPackEntry[] = _filtered.valid;
export const INVALID_PACKS: InvalidPackRecord[] = _filtered.invalid;

export const PACK_MANIFESTS: LandmarkPackManifest[] = DISCOVERED_PACKS.map((p) => p.manifest);

export const PACK_IDS: ReadonlySet<string> = new Set(PACK_MANIFESTS.map((m) => m.id));

export const PACK_MODEL_LOADERS: Record<string, () => Promise<LandmarkPackBuilder>> = Object.fromEntries(
  DISCOVERED_PACKS.filter((p) => p.modelLoader).map((p) => [
    p.manifest.id,
    async () => {
      const mod = await p.modelLoader!();
      const builder = mod.default ?? mod.createLandmark;
      if (typeof builder !== "function") {
        throw new Error(
          `Landmark pack "${p.manifest.id}" model.ts must export default or named createLandmark(kit) function.`,
        );
      }
      return builder;
    },
  ]),
);

export const PACK_PREVIEW_FRAMES: Record<
  string,
  { pos: [number, number, number]; look: [number, number, number] }
> = Object.fromEntries(
  PACK_MANIFESTS.filter((m) => m.previewFrame).map((m) => [m.id, m.previewFrame!]),
);

export const PACK_REFERENCE_PHOTOS: Record<string, LandmarkPackPhoto> = Object.fromEntries(
  PACK_MANIFESTS.filter((m) => m.photo).map((m) => [m.id, m.photo!]),
);

export const PACK_HOTSPOTS: Record<string, NormalizedPackHotspot[]> = Object.fromEntries(
  PACK_MANIFESTS.filter((m) => m.hotspots && m.hotspots.length > 0).map((m) => [m.id, packToHotspots(m)]),
);

export const PACK_WONDER_LOCALES: Record<LocaleCode, Record<string, WonderLocaleData>> = {
  en: {},
  "zh-CN": {},
  ja: {},
};

export const PACK_HOTSPOT_LOCALES: Record<LocaleCode, Record<string, HotspotLocaleData>> = {
  en: {},
  "zh-CN": {},
  ja: {},
};

for (const manifest of PACK_MANIFESTS) {
  const overrides = packToLocaleOverrides(manifest);
  for (const loc of ["en", "zh-CN", "ja"] as const) {
    Object.assign(PACK_WONDER_LOCALES[loc], overrides.wonders[loc]);
    Object.assign(PACK_HOTSPOT_LOCALES[loc], overrides.hotspots[loc]);
  }
}
