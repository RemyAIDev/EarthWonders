import type { UiMessageKey } from "./i18n/types";
export interface LandmarkDimension {
  id: string;
  width: number;
  height: number;
  depth: number;
  minY: number;
  centerX: number;
  centerZ: number;
}

export interface LineupPlacement {
  id: string;
  x: number;
  yOffset: number;
  zOffset: number;
  width: number;
  height: number;
  depth: number;
}

export interface LineupLayout {
  placements: LineupPlacement[];
  totalWidth: number;
  maxHeight: number;
  maxDepth: number;
}

export interface ComparePreset {
  id: string;
  label: string;
  labelKey: UiMessageKey;
  description: string;
  ids: string[];
}

export const MAX_COMPARE_SLOTS = 4;

export const COMPARE_PRESETS: ComparePreset[] = [
  {
    id: "skyline-titans",
    label: "天际线巅峰",
    labelKey: "compare.preset.skylineTitans",
    description: "哈利法塔 · 默迪卡 118 · 东京晴空塔 · 复仇者大厦",
    ids: ["burj", "merdeka118", "skytree", "avengerstower"],
  },
  {
    id: "ancient-ruins",
    label: "古代遗迹同现",
    labelKey: "compare.preset.ancientRuins",
    description: "吉萨金字塔 · 罗马斗兽场 · 奇琴伊察 · 雅典帕特农神庙",
    ids: ["giza", "colosseum", "chichen", "parthenon"],
  },
  {
    id: "megastructures",
    label: "超级巨构横评",
    labelKey: "compare.preset.megastructures",
    description: "成都环球中心 · 五角大楼 · 苹果总部 · 罗马斗兽场",
    ids: ["globalcenter", "pentagon", "apple", "colosseum"],
  },
  {
    id: "great-bridges",
    label: "跨海桥梁之王",
    labelKey: "compare.preset.greatBridges",
    description: "金门大桥 · 明石海峡大桥 · 米约高架桥 · 伦敦塔桥",
    ids: ["goldengate", "akashi", "millau", "towerbridge"],
  },
  {
    id: "towers-and-sails",
    label: "高塔与地标",
    labelKey: "compare.preset.towersAndIcons",
    description: "加拿大电视塔 · 台北 101 · 迪拜帆船酒店 · 基督像",
    ids: ["cntower", "taipei101", "burjalarab", "christ"],
  },
];

/**
 * Arrange 1-4 measured 3D landmarks side-by-side at true 1:1 metric scale, centered on the y = 0 horizon.
 * Adjacent spacing accounts for model X width, Y height, and Z depth (e.g. multi-kilometer bridges along Z),
 * ensuring towers, wide megastructures, and long spans all have clear visual breathing room.
 */
export function computeLineupLayout(dimensions: LandmarkDimension[]): LineupLayout {
  if (dimensions.length === 0) {
    return { placements: [], totalWidth: 0, maxHeight: 0, maxDepth: 0 };
  }

  const sanitized = dimensions.map((d) => ({
    ...d,
    width: Math.max(1, Number.isFinite(d.width) ? d.width : 1),
    height: Math.max(1, Number.isFinite(d.height) ? d.height : 1),
    depth: Math.max(1, Number.isFinite(d.depth) ? d.depth : 1),
    minY: Number.isFinite(d.minY) ? d.minY : 0,
    centerX: Number.isFinite(d.centerX) ? d.centerX : 0,
    centerZ: Number.isFinite(d.centerZ) ? d.centerZ : 0,
  }));

  const visualSpan = (d: { width: number; height: number; depth: number }) =>
    Math.max(d.width, d.height * 0.42, d.depth * 0.24);

  const rawCenters: number[] = [];
  let cursor = 0;

  for (let i = 0; i < sanitized.length; i++) {
    const curr = sanitized[i];
    if (i === 0) {
      rawCenters.push(curr.width / 2);
      cursor = curr.width;
    } else {
      const prev = sanitized[i - 1];
      const pairSpan = visualSpan(prev) + visualSpan(curr);
      const adaptiveGap = Math.max(28, Math.min(620, pairSpan * 0.22));
      cursor += adaptiveGap;
      rawCenters.push(cursor + curr.width / 2);
      cursor += curr.width;
    }
  }

  const totalWidth = cursor;
  const shift = totalWidth / 2;
  let maxHeight = 0;
  let maxDepth = 0;

  const placements: LineupPlacement[] = sanitized.map((d, i) => {
    maxHeight = Math.max(maxHeight, d.height);
    maxDepth = Math.max(maxDepth, d.depth);
    return {
      id: d.id,
      x: rawCenters[i] - shift,
      yOffset: -d.minY,
      zOffset: -d.centerZ,
      width: d.width,
      height: d.height,
      depth: d.depth,
    };
  });

  return { placements, totalWidth, maxHeight, maxDepth };
}

export interface CameraFrame {
  position: [number, number, number];
  target: [number, number, number];
}

export type CompareCameraAngle = "perspective" | "front" | "top";

/**
 * Compute the optimal framing camera view from the lineup's total width, max height, and depth.
 */
export function computeCompareCameraFrame(
  layout: LineupLayout,
  angle: CompareCameraAngle = "perspective",
  fovDeg = 40,
  aspect = 16 / 10,
): CameraFrame {
  const safeW = Math.max(layout.totalWidth, 40);
  const safeH = Math.max(layout.maxHeight, 30);
  const safeD = Math.max(layout.maxDepth, 40);
  const safeAspect = Math.max(0.6, Number.isFinite(aspect) ? aspect : 1.6);

  const vFovRad = (fovDeg * Math.PI) / 180;
  const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * safeAspect);

  const distForHeight = (safeH * 0.68) / Math.tan(vFovRad / 2);
  const distForWidth = (safeW * 0.62) / Math.tan(hFovRad / 2);
  const dist = Math.max(distForHeight, distForWidth, 120) + safeD * 0.55;

  const targetY = safeH * 0.42;

  if (angle === "front") {
    return {
      position: [0, Math.max(safeH * 0.36, 18), dist * 1.06],
      target: [0, targetY, 0],
    };
  }
  if (angle === "top") {
    const topDist = Math.max((safeW * 0.62) / Math.tan(hFovRad / 2), (safeD * 0.8) / Math.tan(vFovRad / 2), safeH * 1.4, 240);
    return {
      position: [0, topDist * 1.15, topDist * 0.28],
      target: [0, 0, 0],
    };
  }
  return {
    position: [dist * 0.3, Math.max(safeH * 0.48, dist * 0.24), dist * 0.98],
    target: [0, targetY, 0],
  };
}

/**
 * Generate clean integer metric ticks for the background height ruler (e.g. 50 / 100 / 200 / 400 / 800 m).
 */
export function computeRulerHeights(maxHeight: number): number[] {
  const safeMax = Math.max(40, Number.isFinite(maxHeight) ? maxHeight : 100);
  let step = 20;
  if (safeMax > 650) step = 150;
  else if (safeMax > 350) step = 100;
  else if (safeMax > 180) step = 50;
  else if (safeMax > 90) step = 25;

  const ticks: number[] = [];
  const ceiling = Math.ceil(safeMax / step) * step;
  for (let h = step; h <= ceiling; h += step) {
    ticks.push(h);
  }
  return ticks;
}

/**
 * Parse and validate the `?ids=a,b,c` comparison landmark list from the URL (deduplicate, cap at 4, drop invalid IDs).
 */
export function parseCompareIds(rawParam: string | null, validIds: Set<string>, fallbackIds: string[]): string[] {
  if (!rawParam) return fallbackIds.slice(0, MAX_COMPARE_SLOTS);
  const parsed: string[] = [];
  for (const token of rawParam.split(",")) {
    const id = token.trim();
    if (id && validIds.has(id) && !parsed.includes(id)) {
      parsed.push(id);
      if (parsed.length >= MAX_COMPARE_SLOTS) break;
    }
  }
  return parsed.length > 0 ? parsed : fallbackIds.slice(0, MAX_COMPARE_SLOTS);
}
