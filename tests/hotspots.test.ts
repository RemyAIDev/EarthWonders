import { describe, expect, it } from "vitest";
import { LANDMARK_HOTSPOTS } from "../src/hotspots";
import { BUILTIN_WONDERS, WONDERS } from "../src/wonders";

describe("Landmark Hotspots Integrity", () => {
  it("every built-in wonder has >=3 hotspots and all defined hotspots have valid 3D positions", () => {
    const builtinIds = new Set(BUILTIN_WONDERS.map((w) => w.id));
    for (const w of WONDERS) {
      const spots = LANDMARK_HOTSPOTS[w.id];
      if (builtinIds.has(w.id)) {
        expect(spots, `Built-in wonder ${w.id} must have hotspots defined`).toBeDefined();
        expect(spots.length, `Built-in wonder ${w.id} should have at least 3 hotspots`).toBeGreaterThanOrEqual(3);
      }
      if (!spots) continue;

      for (const spot of spots) {
        expect(spot.wonderId).toBe(w.id);
        expect(spot.nameZh.length).toBeGreaterThan(0);
        expect(spot.nameEn.length).toBeGreaterThan(0);
        expect(spot.summary.length).toBeGreaterThan(0);
        expect(spot.description.length).toBeGreaterThan(0);
        expect(spot.funFact.length).toBeGreaterThan(0);
        expect(spot.position).toHaveLength(3);
        expect(spot.position.every((val) => typeof val === "number" && !Number.isNaN(val))).toBe(true);
        expect(spot.focusDistance).toBeGreaterThan(0);
      }
    }
  });

  it("hotspot IDs should be unique across the whole system", () => {
    const allIds = new Set<string>();
    for (const [, list] of Object.entries(LANDMARK_HOTSPOTS)) {
      for (const spot of list) {
        expect(allIds.has(spot.id), `Duplicate hotspot id: ${spot.id}`).toBe(false);
        allIds.add(spot.id);
      }
    }
    expect(allIds.size).toBeGreaterThanOrEqual(72);
  });
});
