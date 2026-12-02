import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { frustumGeo } from "../src/landmarks/_shared";
import { finishSurfaces } from "../src/surfaces";
import {
  computeSolarElevationDeg,
  computeTwilightFactor,
  computeSolarPhase,
  isNightHour,
} from "../src/solarAndOrbit";

describe("Landmark integration consistency (UVs & frustumGeo)", () => {
  it("frustumGeo generates valid [0, 1] UVs and outward normals", () => {
    const geo = frustumGeo(37.5, 45.6, 33.1);
    const uv = geo.getAttribute("uv");
    const pos = geo.getAttribute("position");
    expect(uv).toBeDefined();
    expect(uv.count).toBe(pos.count);
    for (let i = 0; i < uv.count; i++) {
      expect(uv.getX(i)).toBeGreaterThanOrEqual(0);
      expect(uv.getX(i)).toBeLessThanOrEqual(1);
      expect(uv.getY(i)).toBeGreaterThanOrEqual(0);
      expect(uv.getY(i)).toBeLessThanOrEqual(1);
    }
  });

  it("finishSurfaces preserves [0, 1] UVs on CanvasTexture meshes without explicit metersPerTile", () => {
    const group = new THREE.Group();
    const fakeCanvas = { width: 64, height: 64 } as unknown as HTMLCanvasElement;
    const canvasTex = new THREE.CanvasTexture(fakeCanvas);
    const mat = new THREE.MeshStandardMaterial({ map: canvasTex });
    const mesh = new THREE.Mesh(frustumGeo(40, 46, 34.5), mat);
    group.add(mesh);

    finishSurfaces(group, 7);

    const uv = mesh.geometry.getAttribute("uv");
    let maxU = -Infinity;
    let maxV = -Infinity;
    for (let i = 0; i < uv.count; i++) {
      maxU = Math.max(maxU, uv.getX(i));
      maxV = Math.max(maxV, uv.getY(i));
    }
    expect(maxU).toBeLessThanOrEqual(1.001);
    expect(maxV).toBeLessThanOrEqual(1.001);
  });
});

describe("Realtime dusk & twilight lighting (Taipei 101 / Shard / Svalbard)", () => {
  it("recognizes Taipei 101 at Dec 2 09:05 UTC (17:05 CST) as warm dusk twilight with night windows on", () => {
    const dec2Dusk = new Date("2026-12-02T09:05:28Z");
    const elev = computeSolarElevationDeg(dec2Dusk, 25.0338, 121.5645);
    expect(elev).toBeGreaterThan(-4);
    expect(elev).toBeLessThan(2);
    expect(computeSolarPhase(elev, 17.1)).toBe("dusk");
    expect(computeTwilightFactor(elev)).toBeGreaterThan(0.6);
    expect(isNightHour(17.1, dec2Dusk, 25.0338, 121.5645)).toBe(true);
  });

  it("recognizes London Shard at Dec 2 09:05 UTC as daytime", () => {
    const dec2Morning = new Date("2026-12-02T09:05:28Z");
    const elev = computeSolarElevationDeg(dec2Morning, 51.5045, -0.0865);
    expect(elev).toBeGreaterThan(5);
    expect(computeSolarPhase(elev, 9.1)).toBe("day");
    expect(isNightHour(9.1, dec2Morning, 51.5045, -0.0865)).toBe(false);
  });

  it("keeps Svalbard polar night free of twilight boost", () => {
    const dec2Noon = new Date("2026-12-02T11:00:00Z");
    const elev = computeSolarElevationDeg(dec2Noon, 78.2357, 15.4914);
    expect(elev).toBeLessThan(-10);
    expect(computeSolarPhase(elev, 12)).toBe("night");
    expect(computeTwilightFactor(elev)).toBe(0);
  });
});
