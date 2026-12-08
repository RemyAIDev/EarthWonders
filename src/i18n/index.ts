import { DEFAULT_LOCALE, LOCALE_MAP, LOCALE_REGISTRY, resolveLocaleCode } from "./registry";
import { UI_EN } from "./locales/en/ui";
import { UI_ZH_CN } from "./locales/zh-CN/ui";
import { UI_JA } from "./locales/ja/ui";
import type { LocaleCode, LocaleMeta, UiMessageKey, UiMessages, HotspotLocaleData, WonderLocaleData } from "./types";
import { PACK_HOTSPOT_LOCALES, PACK_WONDER_LOCALES } from "../landmarks/pack";

export { DEFAULT_LOCALE, LOCALE_MAP, LOCALE_REGISTRY, resolveLocaleCode };
export type { HotspotLocaleData, LocaleCode, LocaleMeta, UiMessageKey, UiMessages, WonderLocaleData };

const STORAGE_KEY = "ew_locale";

export const UI_DICTIONARIES: Record<LocaleCode, UiMessages> = {
  en: UI_EN,
  "zh-CN": UI_ZH_CN,
  ja: UI_JA,
};

type LocaleListener = (locale: LocaleCode, meta: LocaleMeta) => void;

const listeners = new Set<LocaleListener>();
let currentLocale: LocaleCode = DEFAULT_LOCALE;
let initialized = false;

const wonderBundles: Partial<Record<LocaleCode, Record<string, WonderLocaleData>>> = {};
const hotspotBundles: Partial<Record<LocaleCode, Record<string, HotspotLocaleData>>> = {};
const contentBundlePromises: Partial<Record<LocaleCode, Promise<void>>> = {};

export async function loadLocaleContent(locale: LocaleCode = getLocale()): Promise<void> {
  if (locale === "zh-CN" || (wonderBundles[locale] && hotspotBundles[locale])) return;
  if (!contentBundlePromises[locale]) {
    contentBundlePromises[locale] = (async () => {
      if (locale === "en") {
        const [wMod, hMod] = await Promise.all([
          import("./locales/en/wonders"),
          import("./locales/en/hotspots"),
        ]);
        wonderBundles.en = wMod.WONDERS_EN;
        hotspotBundles.en = hMod.HOTSPOTS_EN;
      } else if (locale === "ja") {
        const [wMod, hMod] = await Promise.all([
          import("./locales/ja/wonders"),
          import("./locales/ja/hotspots"),
        ]);
        wonderBundles.ja = wMod.WONDERS_JA;
        hotspotBundles.ja = hMod.HOTSPOTS_JA;
      }
    })();
  }
  await contentBundlePromises[locale];
  if (getLocale() === locale) {
    const meta = getLocaleMeta(locale);
    for (const fn of listeners) fn(locale, meta);
  }
}


export function detectInitialLocale(opts?: {
  search?: string;
  stored?: string | null;
  navigatorLanguages?: readonly string[];
}): LocaleCode {
  // 1. URL query (?lang=ja / ?lang=zh-CN / ?lang=en)
  const search = opts?.search ?? (typeof window !== "undefined" ? window.location.search : "");
  if (search) {
    const params = new URLSearchParams(search);
    const fromUrl = resolveLocaleCode(params.get("lang"));
    if (fromUrl) return fromUrl;
  }

  // 2. Persisted user choice in localStorage
  let stored = opts?.stored;
  if (stored === undefined && typeof window !== "undefined") {
    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      stored = null;
    }
  }
  const fromStorage = resolveLocaleCode(stored);
  if (fromStorage) return fromStorage;

  // 3. Browser language list (navigator.languages -> navigator.language)
  const navLangs =
    opts?.navigatorLanguages ??
    (typeof navigator !== "undefined"
      ? navigator.languages?.length
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : []);
  for (const candidate of navLangs) {
    const matched = resolveLocaleCode(candidate);
    if (matched) return matched;
  }

  // 4. Fallback to English
  return DEFAULT_LOCALE;
}

export function initI18n(pageTitleKey?: UiMessageKey): LocaleCode {
  currentLocale = detectInitialLocale();
  initialized = true;
  applyDocumentLocale(pageTitleKey);
  void loadLocaleContent(currentLocale);
  return currentLocale;
}

export function getLocale(): LocaleCode {
  if (!initialized) {
    currentLocale = detectInitialLocale();
    initialized = true;
  }
  return currentLocale;
}

export function getLocaleMeta(locale: LocaleCode = getLocale()): LocaleMeta {
  return LOCALE_MAP[locale] ?? LOCALE_MAP[DEFAULT_LOCALE];
}

export function applyDocumentLocale(pageTitleKey?: UiMessageKey): void {
  if (typeof document === "undefined") return;
  const meta = getLocaleMeta();
  const root = document.documentElement;
  root.lang = meta.htmlLang;
  root.dir = "ltr";
  root.dataset.script = meta.script;
  root.style.setProperty("--font-sans", meta.fontStack);
  if (pageTitleKey) {
    document.title = t(pageTitleKey);
  }
}

export function setLocale(next: LocaleCode, pageTitleKey?: UiMessageKey): void {
  const resolved = resolveLocaleCode(next) ?? DEFAULT_LOCALE;
  currentLocale = resolved;
  initialized = true;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, resolved);
    } catch {
      // ignore private-mode storage errors
    }
  }
  applyDocumentLocale(pageTitleKey);
  if (typeof document !== "undefined") {
    applyDomI18n(document);
  }
  const meta = getLocaleMeta(resolved);
  for (const fn of listeners) {
    fn(resolved, meta);
  }
  void loadLocaleContent(resolved);
}

export function onLocaleChange(listener: LocaleListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function t(
  key: UiMessageKey,
  params?: Record<string, string | number>,
  locale: LocaleCode = getLocale(),
): string {
  const dict = UI_DICTIONARIES[locale] ?? UI_DICTIONARIES[DEFAULT_LOCALE];
  let template = dict[key] ?? UI_DICTIONARIES[DEFAULT_LOCALE][key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      template = template.replaceAll(`{${k}}`, String(v));
    }
  }
  return template;
}

/**
 * Declarative DOM i18n refresh: scans data-i18n / data-i18n-title / data-i18n-aria-label / data-i18n-placeholder.
 */
export function applyDomI18n(root: ParentNode = document): void {
  if (typeof document !== "undefined") {
    delete document.documentElement.dataset.i18nPending;
  }
  root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n as UiMessageKey | undefined;
    if (key) el.textContent = t(key);
  });
  root.querySelectorAll<HTMLElement>("[data-i18n-title]").forEach((el) => {
    const key = el.dataset.i18nTitle as UiMessageKey | undefined;
    if (key) el.title = t(key);
  });
  root.querySelectorAll<HTMLElement>("[data-i18n-aria-label]").forEach((el) => {
    const key = el.dataset.i18nAriaLabel as UiMessageKey | undefined;
    if (key) el.setAttribute("aria-label", t(key));
  });
  root.querySelectorAll<HTMLInputElement>("[data-i18n-placeholder]").forEach((el) => {
    const key = el.dataset.i18nPlaceholder as UiMessageKey | undefined;
    if (key) el.placeholder = t(key);
  });
}

/**
 * Render lightweight language switcher pill (EN | ZH | JA), supporting multiple mount points with synced active state.
 */
export function mountLanguageSwitcher(
  container: HTMLElement | null,
  pageTitleKey?: UiMessageKey,
): void {
  if (!container) return;
  container.setAttribute("role", "group");
  container.setAttribute("aria-label", t("lang.switcherLabel"));
  container.innerHTML = "";

  const buttons = new Map<LocaleCode, HTMLButtonElement>();
  for (const meta of LOCALE_REGISTRY) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang-btn";
    btn.dataset.locale = meta.code;
    btn.textContent = meta.shortLabel;
    btn.title = meta.nativeLabel;
    btn.addEventListener("click", () => {
      if (getLocale() !== meta.code) {
        setLocale(meta.code, pageTitleKey);
      }
    });
    container.appendChild(btn);
    buttons.set(meta.code, btn);
  }

  const sync = (active: LocaleCode) => {
    container.setAttribute("aria-label", t("lang.switcherLabel"));
    for (const [code, btn] of buttons) {
      const isActive = code === active;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    }
  };

  sync(getLocale());
  onLocaleChange((next) => sync(next));
}

export function buildLocalizedHref(path: string, extraParams?: Record<string, string>): string {
  const params = new URLSearchParams(extraParams);
  params.set("lang", getLocale());
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

/**
 * Localize landmark primary/secondary names (auto-activates once Japanese landmark names are registered in Phase 2).
 */
export function getWonderDisplayName(
  wonder: { id: string; nameZh: string; nameEn: string },
  locale: LocaleCode = getLocale(),
): string {
  if (locale === "zh-CN") return wonder.nameZh;
  const localized = wonderBundles[locale]?.[wonder.id] ?? PACK_WONDER_LOCALES[locale]?.[wonder.id];
  if (localized?.name) return localized.name;
  return wonder.nameEn;
}

export function getWonderSecondaryName(
  wonder: { id: string; nameZh: string; nameEn: string },
  locale: LocaleCode = getLocale(),
): string {
  if (locale === "zh-CN" || locale === "ja") return wonder.nameEn;
  return "";
}

export function getLocalizedWonder<
  T extends {
    id: string;
    nameZh: string;
    nameEn: string;
    place: string;
    completed: string;
    blurb: string;
    specs?: Record<string, string>;
  },
>(wonder: T, locale: LocaleCode = getLocale()) {
  const override = locale === "zh-CN" ? PACK_WONDER_LOCALES["zh-CN"]?.[wonder.id] : (wonderBundles[locale]?.[wonder.id] ?? PACK_WONDER_LOCALES[locale]?.[wonder.id]);
  return {
    name: getWonderDisplayName(wonder, locale),
    secondaryName: getWonderSecondaryName(wonder, locale),
    place: override?.place ?? wonder.place,
    completed: override?.completed ?? wonder.completed,
    blurb: override?.blurb ?? wonder.blurb,
    specs: override?.specs ?? wonder.specs,
  };
}

export function formatPhotoCredit(credit: string, locale: LocaleCode = getLocale()): string {
  if (locale === "zh-CN") return credit;
  if (locale === "ja") {
    return credit
      .replace(/^照片：/, "写真：")
      .replace(/^影视原型图：/, "映画コンセプト：")
      .replace(/^概念图：/, "コンセプトアート：")
      .replace("Wikimedia Commons 贡献者", "Wikimedia Commons 投稿者");
  }
  return credit
    .replace(/^照片：/, "Photo: ")
    .replace(/^影视原型图：/, "Film Concept: ")
    .replace(/^概念图：/, "Concept Art: ")
    .replace("Wikimedia Commons 贡献者", "Wikimedia Commons contributors");
}

export function getHotspotDisplayName(
  hotspot: { id?: string; nameZh: string; nameEn: string },
  locale: LocaleCode = getLocale(),
): string {
  if (locale === "zh-CN") return hotspot.nameZh;
  if (hotspot.id) {
    const locName = hotspotBundles[locale]?.[hotspot.id]?.name ?? PACK_HOTSPOT_LOCALES[locale]?.[hotspot.id]?.name;
    if (locName) return locName;
  }
  return hotspot.nameEn;
}

export function getLocalizedHotspot<
  T extends {
    id: string;
    nameZh: string;
    nameEn: string;
    category: string;
    summary: string;
    description: string;
    funFact: string;
  },
>(hotspot: T, locale: LocaleCode = getLocale()) {
  const override = locale === "zh-CN" ? PACK_HOTSPOT_LOCALES["zh-CN"]?.[hotspot.id] : (hotspotBundles[locale]?.[hotspot.id] ?? PACK_HOTSPOT_LOCALES[locale]?.[hotspot.id]);
  return {
    name: getHotspotDisplayName(hotspot, locale),
    secondaryName: locale === "zh-CN" || locale === "ja" ? hotspot.nameEn : "",
    category: getHotspotCategoryLabel(hotspot.category, locale),
    summary: override?.summary ?? hotspot.summary,
    description: override?.description ?? hotspot.description,
    funFact: override?.funFact ?? hotspot.funFact,
  };
}

export function getHotspotCategoryLabel(rawCategory: string, locale: LocaleCode = getLocale()): string {
  switch (rawCategory) {
    case "建筑奇观":
      return t("hotspot.cat.wonder", undefined, locale);
    case "工程智慧":
      return t("hotspot.cat.engineering", undefined, locale);
    case "历史传奇":
      return t("hotspot.cat.history", undefined, locale);
    case "隐秘空间":
      return t("hotspot.cat.secret", undefined, locale);
    case "考古之谜":
      return t("hotspot.cat.archaeology", undefined, locale);
    case "军事奇迹":
      return t("hotspot.cat.military", undefined, locale);
    default:
      return rawCategory;
  }
}

export function getCategoryFullLabel(category: string, locale: LocaleCode = getLocale()): string {
  const map: Record<string, UiMessageKey> = {
    ancient: "cat.full.ancient",
    megastructure: "cat.full.megastructure",
    skyline: "cat.full.skyline",
    infrastructure: "cat.full.infrastructure",
    scifi: "cat.full.scifi",
  };
  return t(map[category] ?? "cat.full.fallback", undefined, locale);
}
