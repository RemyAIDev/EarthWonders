import { describe, expect, it } from "vitest";
import { BUILTIN_WONDERS, WONDERS } from "../src/wonders";
import { loadLandmarkBuilder } from "../src/landmarks";
import {
  DISCOVERED_PACKS,
  INVALID_PACKS,
  defineLandmarkPack,
  filterValidPacks,
  packToHotspots,
  packToLocaleOverrides,
  packToWonder,
  validateLandmarkPack,
  type LandmarkPackManifest,
} from "../src/landmarks/pack";

const SAMPLE_EN_ONLY_PACK: LandmarkPackManifest = defineLandmarkPack({
  id: "sample-lighthouse",
  category: "infrastructure",
  color: "#5fa8ff",
  longitude: -4.1427,
  latitude: 50.181,
  flyDistance: 120,
  flyHeading: 35,
  flyPitch: -22,
  flyDuration: 2.2,
  labelHeight: 55,
  hasInspection: true,
  author: {
    name: "Community Contributor",
    url: "https://github.com/example",
  },
  locales: {
    en: {
      name: "Sample Offshore Lighthouse",
      place: "Cornwall, United Kingdom",
      completed: "1882",
      blurb: "A 49-meter granite offshore lighthouse guarding hazardous granite reefs with a rotating Fresnel lens.",
      specs: {
        Height: "49 m",
        Material: "Interlocking Cornish Granite",
      },
    },
  },
  photo: {
    image: "/photos/sample-lighthouse.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Example.jpg",
    credit: "Photo: Example Author / Wikimedia Commons · CC BY-SA 4.0",
    alt: "Sample offshore granite lighthouse",
  },
  hotspots: [
    {
      id: "sample-lighthouse-lantern",
      category: "engineering",
      position: [0, 44, 0],
      focusDistance: 32,
      locales: {
        en: {
          name: "Fresnel Lantern Room",
          summary: "Rotating first-order Fresnel lens projecting a beacon 22 nautical miles.",
          description: "The glazed lantern gallery houses a precision-ground glass Fresnel optic mounted on a mercury float bearing.",
          funFact: "Each granite block in the lower courses is dovetailed horizontally and vertically to resist Atlantic storm waves.",
        },
      },
    },
  ],
});

describe("Landmark Pack SDK & Auto-Discovery", () => {
  it("validates a well-formed English-only pack with zero errors", () => {
    const builtinIds = new Set(BUILTIN_WONDERS.map((w) => w.id));
    const errors = validateLandmarkPack(SAMPLE_EN_ONLY_PACK, {
      folderName: "sample-lighthouse",
      hasModelModule: true,
      existingIds: builtinIds,
    });
    expect(errors).toEqual([]);
  });

  it("falls back cleanly to English when zh-CN and ja translations are omitted", () => {
    const wonder = packToWonder(SAMPLE_EN_ONLY_PACK, 52);
    expect(wonder.index).toBe(52);
    expect(wonder.nameEn).toBe("Sample Offshore Lighthouse");
    expect(wonder.nameZh).toBe("Sample Offshore Lighthouse");
    expect(wonder.place).toBe("Cornwall, United Kingdom");

    const hotspots = packToHotspots(SAMPLE_EN_ONLY_PACK);
    expect(hotspots).toHaveLength(1);
    expect(hotspots[0].category).toBe("工程智慧");
    expect(hotspots[0].nameZh).toBe("Fresnel Lantern Room");

    const overrides = packToLocaleOverrides(SAMPLE_EN_ONLY_PACK);
    expect(overrides.wonders.en["sample-lighthouse"].place).toBe("Cornwall, United Kingdom");
    expect(overrides.wonders.ja["sample-lighthouse"].name).toBe("Sample Offshore Lighthouse");
    expect(overrides.hotspots.ja["sample-lighthouse-lantern"].summary).toContain("Fresnel");
  });

  it("rejects invalid IDs, mismatched folders, duplicate IDs, missing models, and bad coordinates", () => {
    const bad: LandmarkPackManifest = {
      ...SAMPLE_EN_ONLY_PACK,
      id: "giza",
      color: "blue",
      latitude: 120,
      longitude: -240,
      flyDistance: -10,
      locales: {
        en: {
          name: "",
          place: "",
          completed: "",
          blurb: "too short",
        },
      },
    };
    const errors = validateLandmarkPack(bad, {
      folderName: "different-folder",
      hasModelModule: false,
      existingIds: new Set(["giza"]),
    });
    expect(errors.length).toBeGreaterThanOrEqual(8);
    expect(errors.some((e) => e.includes("must match its folder name"))).toBe(true);
    expect(errors.some((e) => e.includes("Duplicate landmark id"))).toBe(true);
    expect(errors.some((e) => e.includes("missing its sibling model.ts"))).toBe(true);
  });

  it("validates every auto-discovered pack under src/landmarks/packs/", () => {
    const builtinIds = new Set(BUILTIN_WONDERS.map((w) => w.id));
    const seenPackIds = new Set<string>();

    for (const entry of DISCOVERED_PACKS) {
      const errors = validateLandmarkPack(entry.manifest, {
        folderName: entry.folderName,
        hasModelModule: Boolean(entry.modelLoader),
        existingIds: new Set([...builtinIds, ...seenPackIds]),
      });
      expect(errors, `Invalid pack "${entry.folderName}": ${errors.join("; ")}`).toEqual([]);
      seenPackIds.add(entry.manifest.id);
    }
  });

  it("isolates malformed or colliding packs at runtime via filterValidPacks without throwing", () => {
    const broken = { id: "broken-pack" } as unknown as LandmarkPackManifest;
    const colliding: LandmarkPackManifest = { ...SAMPLE_EN_ONLY_PACK, id: "giza" };
    const result = filterValidPacks(
      [
        { folderName: "broken-pack", manifest: broken, modelLoader: async () => ({}) },
        { folderName: "giza", manifest: colliding, modelLoader: async () => ({}) },
        { folderName: "sample-lighthouse", manifest: SAMPLE_EN_ONLY_PACK, modelLoader: async () => ({}) },
      ],
      new Set(["giza"]),
    );
    expect(result.valid.map((p) => p.manifest.id)).toEqual(["sample-lighthouse"]);
    expect(result.invalid.map((p) => p.folderName).sort()).toEqual(["broken-pack", "giza"]);
  });

  it("includes the live official example pack (pixel-coin) with zero invalid packs and working animation", async () => {
    expect(INVALID_PACKS).toEqual([]);
    const coinPack = DISCOVERED_PACKS.find((p) => p.manifest.id === "pixel-coin");
    expect(coinPack).toBeDefined();

    const coinWonder = WONDERS.find((w) => w.id === "pixel-coin");
    expect(coinWonder).toBeDefined();
    expect(coinWonder?.index).toBeGreaterThan(BUILTIN_WONDERS.length);

    const prevDoc = globalThis.document;
    try {
      globalThis.document = {
        createElement: () => ({
          width: 4,
          height: 4,
          getContext: () => ({ fillStyle: "", fillRect: () => {} }),
        }),
      } as any;
      const builder = await loadLandmarkBuilder("pixel-coin");
      expect(typeof builder).toBe("function");
      const group = builder!({} as any);
      expect(typeof group.userData.setNightMode).toBe("function");
      expect(typeof group.userData.updateAnimation).toBe("function");
      expect(() => {
        group.userData.setNightMode(true);
        group.userData.updateAnimation(0.05, true);
        group.userData.setNightMode(false);
        group.userData.updateAnimation(0.05, false);
      }).not.toThrow();
    } finally {
      globalThis.document = prevDoc;
    }
  });
});
