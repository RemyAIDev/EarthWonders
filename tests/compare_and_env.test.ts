import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  COMPARE_PRESETS,
  MAX_COMPARE_SLOTS,
  computeCompareCameraFrame,
  computeLineupLayout,
  computeRulerHeights,
  parseCompareIds,
} from "../src/compareLayout";
import { SkyEnvironmentManager, getSkyEnvIntensity } from "../src/envReflection";
import { calibrateEnvReflections } from "../src/surfaces";
import { WONDERS } from "../src/wonders";

describe("1:1 Scale Comparison Layout & Presets", () => {
  it("all curated presets reference valid landmark IDs within slot limits", () => {
    const validIds = new Set(WONDERS.map((w) => w.id));
    expect(COMPARE_PRESETS.length).toBeGreaterThanOrEqual(4);
    for (const preset of COMPARE_PRESETS) {
      expect(preset.ids.length).toBeGreaterThanOrEqual(2);
      expect(preset.ids.length).toBeLessThanOrEqual(MAX_COMPARE_SLOTS);
      for (const id of preset.ids) {
        expect(validIds.has(id)).toBe(true);
      }
    }
  });

  it("grounds models on y=0 and spaces them without horizontal overlap", () => {
    const layout = computeLineupLayout([
      { id: "burj", width: 120, height: 828, depth: 120, minY: -2, centerX: 5, centerZ: -3 },
      { id: "giza", width: 230, height: 146, depth: 230, minY: 0.5, centerX: 0, centerZ: 4 },
      { id: "eiffel", width: 125, height: 330, depth: 125, minY: 0, centerX: -2, centerZ: 0 },
    ]);

    expect(layout.placements).toHaveLength(3);
    expect(layout.maxHeight).toBe(828);
    expect(layout.placements[0].yOffset).toBe(2);
    expect(layout.placements[1].yOffset).toBe(-0.5);
    expect(layout.placements[1].zOffset).toBe(-4);

    // Adjacent bounding boxes must not overlap along X
    for (let i = 1; i < layout.placements.length; i++) {
      const prev = layout.placements[i - 1];
      const curr = layout.placements[i];
      const prevRight = prev.x + prev.width / 2;
      const currLeft = curr.x - curr.width / 2;
      expect(currLeft).toBeGreaterThan(prevRight);
    }

    // Whole lineup centered around X = 0
    const leftEdge = layout.placements[0].x - layout.placements[0].width / 2;
    const rightEdge =
      layout.placements[layout.placements.length - 1].x +
      layout.placements[layout.placements.length - 1].width / 2;
    expect(leftEdge + rightEdge).toBeCloseTo(0, 5);
  });

  it("gives ultra-long Z-axis bridges generous horizontal breathing room", () => {
    const layout = computeLineupLayout([
      { id: "goldengate", width: 56, height: 227, depth: 2737, minY: 0, centerX: 0, centerZ: 0 },
      { id: "akashi", width: 48, height: 298, depth: 3911, minY: 0, centerX: 0, centerZ: 0 },
    ]);
    const gap =
      (layout.placements[1].x - layout.placements[1].width / 2) -
      (layout.placements[0].x + layout.placements[0].width / 2);
    expect(gap).toBeGreaterThanOrEqual(250);
  });

  it("computes valid camera frames for perspective, front, and top angles", () => {
    const layout = computeLineupLayout([
      { id: "burj", width: 120, height: 828, depth: 120, minY: 0, centerX: 0, centerZ: 0 },
      { id: "liberty", width: 55, height: 93, depth: 55, minY: 0, centerX: 0, centerZ: 0 },
    ]);
    const persp = computeCompareCameraFrame(layout, "perspective");
    const front = computeCompareCameraFrame(layout, "front");
    const top = computeCompareCameraFrame(layout, "top");

    expect(persp.position[2]).toBeGreaterThan(300);
    expect(front.position[0]).toBe(0);
    expect(top.position[1]).toBeGreaterThan(persp.position[1]);
  });

  it("computes clean metric ruler heights and parses URL ids safely", () => {
    const ticks800 = computeRulerHeights(828);
    expect(ticks800).toEqual([150, 300, 450, 600, 750, 900]);
    const ticks120 = computeRulerHeights(120);
    expect(ticks120).toEqual([25, 50, 75, 100, 125]);

    const validIds = new Set(WONDERS.map((w) => w.id));
    expect(parseCompareIds("burj,invalid,burj,giza,eiffel,liberty,taj", validIds, ["giza"])).toEqual([
      "burj",
      "giza",
      "eiffel",
      "liberty",
    ]);
    expect(parseCompareIds("nonexistent", validIds, ["burj", "giza"])).toEqual(["burj", "giza"]);
  });
});

describe("Procedural PMREM Sky Environment Manager", () => {
  it("defines balanced environment intensities for all 4 lighting phases", () => {
    expect(getSkyEnvIntensity("day")).toBeGreaterThan(0.5);
    expect(getSkyEnvIntensity("dawn")).toBeGreaterThan(0.5);
    expect(getSkyEnvIntensity("dusk")).toBeGreaterThan(0.5);
    expect(getSkyEnvIntensity("night")).toBeLessThan(getSkyEnvIntensity("day"));
  });

  it("degrades gracefully in non-WebGL test environments and disposes cleanly", () => {
    const fakeRenderer = {} as unknown as THREE.WebGLRenderer;
    const scene = new THREE.Scene();
    const env = new SkyEnvironmentManager(fakeRenderer, scene);
    expect(() => env.setPhase("day")).not.toThrow();
    expect(() => env.setPhase("night")).not.toThrow();
    const rotMat = new THREE.Matrix4().makeRotationX(Math.PI / 3);
    expect(() => env.setSurfaceAlignment(rotMat)).not.toThrow();
    expect(scene.environmentRotation.x).toBeCloseTo(Math.PI / 3, 4);
    expect(() => env.setSurfaceAlignment(null)).not.toThrow();
    expect(scene.environmentRotation.x).toBeCloseTo(0, 5);
    expect(() => env.dispose()).not.toThrow();
    expect(scene.environment).toBeNull();
  });
});

describe("Global Glass & Metal PMREM Material Calibration", () => {
  it("boosts glass and polished metal while leaving matte stone and emissive lights untouched", () => {
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(1, 1, 1);

    const glass = new THREE.MeshPhysicalMaterial({ metalness: 0.2, roughness: 0.18, clearcoat: 0.9 });
    const transparentGlass = new THREE.MeshStandardMaterial({
      metalness: 0.2,
      roughness: 0.15,
      transparent: true,
      opacity: 0.6,
    });
    const metal = new THREE.MeshStandardMaterial({ metalness: 0.7, roughness: 0.25 });
    const stone = new THREE.MeshStandardMaterial({ metalness: 0.05, roughness: 0.88 });
    const neon = new THREE.MeshStandardMaterial({ metalness: 0.2, roughness: 0.15, emissive: 0x00ffff, emissiveIntensity: 1.5 });
    const custom = new THREE.MeshPhysicalMaterial({ metalness: 0.42, roughness: 0.08, envMapIntensity: 1.85 });

    for (const mat of [glass, transparentGlass, metal, stone, neon, custom]) {
      group.add(new THREE.Mesh(geo, mat));
    }

    calibrateEnvReflections(group);

    expect(glass.envMapIntensity).toBe(1.75);
    expect(glass.metalness).toBe(0.34);
    expect(glass.roughness).toBeLessThanOrEqual(0.12);

    expect(transparentGlass.envMapIntensity).toBe(1.65);
    expect(transparentGlass.metalness).toBe(0.2);

    expect(metal.envMapIntensity).toBe(1.55);
    expect(stone.envMapIntensity).toBeLessThanOrEqual(0.25);
    expect(neon.envMapIntensity).toBe(1);
    expect(custom.envMapIntensity).toBe(1.85);
  });
});
