import type { HotspotLocaleData } from "../../types";
import { HOTSPOTS_JA_PART1 } from "./hotspots_part1";
import { HOTSPOTS_JA_PART2 } from "./hotspots_part2";

export const HOTSPOTS_JA: Record<string, HotspotLocaleData> = {
  ...HOTSPOTS_JA_PART1,
  ...HOTSPOTS_JA_PART2,
};
