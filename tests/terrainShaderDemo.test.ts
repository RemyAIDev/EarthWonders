import { describe, expect, it } from "vitest";
import {
  decodeTerrariumElevation,
  hypsometricColor,
  isTerrainDemoEnabled,
  renderElevationTile,
  terrainNightFactor,
  terrainTintForNightFactor,
} from "../src/terrainShaderDemo";

describe("terrainShaderDemo", () => {
  it("decodes terrarium elevation encoding", () => {
    // 0 m encodes as R=128, G=0, B=0; -44 m (Qiongzhou Strait) near R=127, G=212.
    expect(decodeTerrariumElevation(128, 0, 0)).toBe(0);
    expect(decodeTerrariumElevation(127, 212, 0)).toBe(-44);
    expect(decodeTerrariumElevation(129, 36, 0)).toBe(292);
  });

  it("gives shelf, deep ocean and snow line distinct colours", () => {
    const shelf = hypsometricColor(-100);
    const deep = hypsometricColor(-5000);
    const snow = hypsometricColor(6000);
    expect(shelf).not.toEqual(deep);
    expect(shelf[2]).toBeGreaterThan(deep[2]); // shelf is lighter blue
    expect(snow[0]).toBeGreaterThan(240);
    // Ramp is monotonic in brightness across the ocean band.
    expect(hypsometricColor(-200)[1]).toBeGreaterThan(hypsometricColor(-4000)[1]);
  });

  it("dims uniformly: full day, full night, smooth transitions", () => {
    expect(terrainNightFactor(12)).toBe(0);
    expect(terrainNightFactor(22.5)).toBe(1);
    expect(terrainNightFactor(0)).toBe(1);
    const dusk = terrainNightFactor(18.25);
    expect(dusk).toBeGreaterThan(0);
    expect(dusk).toBeLessThan(1);
    expect(terrainTintForNightFactor(0)).toBe("#ffffff");
    expect(terrainTintForNightFactor(1)).toBe("#222c44");
  });

  it("renders a tile with coastline darkening and opaque alpha", () => {
    const w = 4;
    const h = 1;
    // Elevations: -100 m shelf, 0 m coast, 500 m lowland, 5000 m peak.
    const px = new Uint8ClampedArray(w * h * 4);
    const set = (i: number, elev: number) => {
      const v = elev + 32768;
      px[i * 4] = Math.floor(v / 256);
      px[i * 4 + 1] = Math.floor(v % 256);
      px[i * 4 + 2] = Math.round((v % 1) * 256);
      px[i * 4 + 3] = 255;
    };
    set(0, -100);
    set(1, 0);
    set(2, 5000);
    set(3, 5000);
    const out = renderElevationTile(px, w, h);
    expect(out[3]).toBe(255);
    expect(out[2]).toBeGreaterThan(out[0]); // shelf reads blue
    expect(out[12]).toBeGreaterThan(150); // peak bright despite hillshade clamp
  });

  it("defaults on, ?terrain=satellite opts out", () => {
    expect(isTerrainDemoEnabled("")).toBe(true);
    expect(isTerrainDemoEnabled("?terrain=satellite")).toBe(false);
    expect(isTerrainDemoEnabled("?id=big-ben")).toBe(true);
  });
});
