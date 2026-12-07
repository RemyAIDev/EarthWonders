import type { LocaleCode, LocaleMeta } from "./types";

export const DEFAULT_LOCALE: LocaleCode = "en";

/**
 * 可扩展 LTR 语言注册表：
 * 后续扩展法语 / 德语 / 西班牙语 / 韩语等，只需新增语言目录并在此登记元数据。
 */
export const LOCALE_REGISTRY: readonly LocaleMeta[] = [
  {
    code: "en",
    htmlLang: "en",
    nativeLabel: "English",
    shortLabel: "EN",
    script: "latin",
    fontStack: '"Inter", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif',
    matchPrefixes: ["en"],
  },
  {
    code: "zh-CN",
    htmlLang: "zh-CN",
    nativeLabel: "简体中文",
    shortLabel: "中",
    script: "cjk",
    fontStack: '"Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
    matchPrefixes: ["zh"],
  },
  {
    code: "ja",
    htmlLang: "ja",
    nativeLabel: "日本語",
    shortLabel: "日",
    script: "cjk",
    fontStack: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Meiryo", "Noto Sans JP", sans-serif',
    matchPrefixes: ["ja"],
  },
] as const;

export const LOCALE_MAP: Record<LocaleCode, LocaleMeta> = Object.fromEntries(
  LOCALE_REGISTRY.map((meta) => [meta.code, meta]),
) as Record<LocaleCode, LocaleMeta>;

export function resolveLocaleCode(raw: string | null | undefined): LocaleCode | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return null;
  for (const meta of LOCALE_REGISTRY) {
    if (meta.code.toLowerCase() === normalized) return meta.code;
  }
  for (const meta of LOCALE_REGISTRY) {
    if (meta.matchPrefixes.some((p) => normalized === p || normalized.startsWith(`${p}-`) || normalized.startsWith(`${p}_`))) {
      return meta.code;
    }
  }
  return null;
}
