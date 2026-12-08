import { describe, expect, it } from "vitest";
import { BUILTIN_WONDERS, WONDERS } from "../src/wonders";
import { WONDERS_EN } from "../src/i18n/locales/en/wonders";
import { WONDERS_JA } from "../src/i18n/locales/ja/wonders";
import { BUILTIN_LANDMARK_HOTSPOTS, LANDMARK_HOTSPOTS } from "../src/hotspots";
import { HOTSPOTS_EN } from "../src/i18n/locales/en/hotspots";
import { HOTSPOTS_JA } from "../src/i18n/locales/ja/hotspots";
import {
  DEFAULT_LOCALE,
  formatPhotoCredit,
  getHotspotCategoryLabel,
  LOCALE_REGISTRY,
  UI_DICTIONARIES,
  detectInitialLocale,
  resolveLocaleCode,
  t,
  type LocaleCode,
  type UiMessageKey,
} from "../src/i18n";

describe("I18n Architecture & Multi-Script Layout Budgets", () => {
  it("resolves browser languages and falls back to English for unsupported locales", () => {
    expect(resolveLocaleCode("zh-CN")).toBe("zh-CN");
    expect(resolveLocaleCode("zh-TW")).toBe("zh-CN");
    expect(resolveLocaleCode("ja")).toBe("ja");
    expect(resolveLocaleCode("ja-JP")).toBe("ja");
    expect(resolveLocaleCode("en-US")).toBe("en");
    expect(resolveLocaleCode("fr-FR")).toBeNull();

    expect(detectInitialLocale({ search: "?lang=ja", stored: "zh-CN", navigatorLanguages: ["en-US"] })).toBe("ja");
    expect(detectInitialLocale({ search: "", stored: "zh-CN", navigatorLanguages: ["ja-JP"] })).toBe("zh-CN");
    expect(detectInitialLocale({ search: "", stored: null, navigatorLanguages: ["ja-JP", "en-US"] })).toBe("ja");
    expect(detectInitialLocale({ search: "", stored: null, navigatorLanguages: ["de-DE", "fr-FR"] })).toBe(
      DEFAULT_LOCALE,
    );
  });

  it("maintains 100% UI key parity and non-empty strings across en, zh-CN, and ja", () => {
    const baseKeys = Object.keys(UI_DICTIONARIES.en).sort() as UiMessageKey[];
    expect(baseKeys.length).toBeGreaterThan(80);

    for (const meta of LOCALE_REGISTRY) {
      const dict = UI_DICTIONARIES[meta.code];
      expect(dict).toBeDefined();
      const keys = Object.keys(dict).sort();
      expect(keys).toEqual(baseKeys);
      for (const k of baseKeys) {
        expect(dict[k].trim().length, `${meta.code}:${k} must not be empty`).toBeGreaterThan(0);
      }
    }
  });

  it("enforces compact UI slot length budgets to prevent overflow in tight HUD/dock controls", () => {
    const compactLimits: Partial<Record<UiMessageKey, number>> = {
      "cat.all": 14,
      "cat.ancient": 14,
      "cat.megastructure": 14,
      "cat.skyline": 14,
      "cat.infrastructure": 14,
      "cat.scifi": 14,
      "dock.realtime": 10,
      "dock.dawn": 10,
      "dock.noon": 10,
      "dock.golden": 10,
      "dock.night": 10,
      "dock.camGolden": 10,
      "dock.camTop": 10,
      "dock.camEye": 10,
      "dock.camReset": 10,
      "dock.zen": 10,
      "compare.preset.skylineTitans": 18,
      "compare.preset.ancientRuins": 18,
      "compare.preset.megastructures": 18,
      "compare.preset.greatBridges": 18,
      "compare.preset.towersAndIcons": 18,
    };

    for (const locale of Object.keys(UI_DICTIONARIES) as LocaleCode[]) {
      for (const [key, maxLen] of Object.entries(compactLimits)) {
        const val = t(key as UiMessageKey, undefined, locale);
        expect(val.length, `${locale}:${key}="${val}" exceeds compact budget ${maxLen}`).toBeLessThanOrEqual(
          maxLen!,
        );
      }
    }
  });

  it("interpolates template parameters cleanly across all locales", () => {
    expect(t("status.flyingTo", { name: "Burj Khalifa" }, "en")).toBe("Flying to Burj Khalifa");
    expect(t("status.flyingTo", { name: "哈利法塔" }, "zh-CN")).toBe("飞向 哈利法塔");
    expect(t("status.flyingTo", { name: "ブルジュ・ハリファ" }, "ja")).toBe("ブルジュ・ハリファ へ移動中");
  });

  it("provides 100% complete English and Japanese content translations for all built-in wonders", () => {
    expect(WONDERS.length).toBeGreaterThanOrEqual(BUILTIN_WONDERS.length);
    for (const w of BUILTIN_WONDERS) {
      const en = WONDERS_EN[w.id];
      expect(en, `Missing en wonder translation for ${w.id}`).toBeDefined();
      expect(en.place.trim().length).toBeGreaterThan(0);
      expect(en.completed.trim().length).toBeGreaterThan(0);
      expect(en.blurb.trim().length).toBeGreaterThan(15);
      expect(Object.keys(en.specs).length).toBeGreaterThanOrEqual(3);

      const ja = WONDERS_JA[w.id];
      expect(ja, `Missing ja wonder translation for ${w.id}`).toBeDefined();
      expect(ja.name?.trim().length, `Missing ja name for ${w.id}`).toBeGreaterThan(0);
      expect(ja.place.trim().length).toBeGreaterThan(0);
      expect(ja.completed.trim().length).toBeGreaterThan(0);
      expect(ja.blurb.trim().length).toBeGreaterThan(15);
      expect(Object.keys(ja.specs).length).toBeGreaterThanOrEqual(3);
    }
  });

  it("localizes Wikimedia photo credits cleanly across en, zh-CN, and ja", () => {
    const raw = "照片：Wikimedia Commons 贡献者 · CC BY 3.0";
    expect(formatPhotoCredit(raw, "zh-CN")).toBe(raw);
    expect(formatPhotoCredit(raw, "en")).toBe("Photo: Wikimedia Commons contributors · CC BY 3.0");
    expect(formatPhotoCredit(raw, "ja")).toBe("写真：Wikimedia Commons 投稿者 · CC BY 3.0");
    const concept = "概念图：EarthWonders Original Artwork · CC0";
    expect(formatPhotoCredit(concept, "en")).toBe("Concept Art: EarthWonders Original Artwork · CC0");
    expect(formatPhotoCredit(concept, "ja")).toBe("コンセプトアート：EarthWonders Original Artwork · CC0");
  });

  it("provides 100% complete English and Japanese translations for all built-in hotspots", () => {
    const allHotspots = Object.values(BUILTIN_LANDMARK_HOTSPOTS).flat();
    expect(allHotspots.length).toBeGreaterThanOrEqual(167);
    for (const hs of allHotspots) {
      const en = HOTSPOTS_EN[hs.id];
      expect(en, `Missing en hotspot translation for ${hs.id}`).toBeDefined();
      expect(en.summary.trim().length, `Empty en summary for ${hs.id}`).toBeGreaterThan(10);
      expect(en.description.trim().length, `Empty en description for ${hs.id}`).toBeGreaterThan(20);
      expect(en.funFact.trim().length, `Empty en funFact for ${hs.id}`).toBeGreaterThan(10);

      const ja = HOTSPOTS_JA[hs.id];
      expect(ja, `Missing ja hotspot translation for ${hs.id}`).toBeDefined();
      expect(ja.name?.trim().length, `Empty ja name for ${hs.id}`).toBeGreaterThan(0);
      expect(ja.summary.trim().length, `Empty ja summary for ${hs.id}`).toBeGreaterThan(8);
      expect(ja.description.trim().length, `Empty ja description for ${hs.id}`).toBeGreaterThan(15);
      expect(ja.funFact.trim().length, `Empty ja funFact for ${hs.id}`).toBeGreaterThan(8);
    }
  });

  it("translates every hotspot category (all 6 categories) cleanly into English and Japanese with zero CJK leaks in en", () => {
    const allHotspots = Object.values(LANDMARK_HOTSPOTS).flat();
    const uniqueCats = Array.from(new Set(allHotspots.map((h) => h.category)));
    expect(uniqueCats.length).toBeGreaterThanOrEqual(6);
    for (const cat of uniqueCats) {
      const en = getHotspotCategoryLabel(cat, "en");
      const ja = getHotspotCategoryLabel(cat, "ja");
      expect(/[\u4e00-\u9fff]/.test(en), `Unmapped hotspot category in en: ${cat} -> ${en}`).toBe(false);
      expect(en.trim().length).toBeGreaterThan(0);
      expect(ja.trim().length).toBeGreaterThan(0);
    }
  });
});
