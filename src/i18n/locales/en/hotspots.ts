import type { HotspotLocaleData } from "../../types";
import { HOTSPOTS_EN_PART1 } from "./hotspots_part1";
import { HOTSPOTS_EN_PART2 } from "./hotspots_part2";

export const HOTSPOTS_EN: Record<string, HotspotLocaleData> = {
  ...HOTSPOTS_EN_PART1,
  ...HOTSPOTS_EN_PART2,
};
