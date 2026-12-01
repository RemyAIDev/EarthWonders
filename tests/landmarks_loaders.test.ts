import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { LANDMARK_LOADERS, loadLandmarkBuilder } from "../src/landmarks";
import { WONDERS } from "../src/wonders";

describe("Dynamic Landmark Loaders", () => {
  it("should have a loader entry for all 27 wonders", () => {
    for (const w of WONDERS) {
      expect(LANDMARK_LOADERS[w.id], `Missing loader for wonder: ${w.id}`).toBeDefined();
    }
  });

  it("should dynamically import and return a builder function for sample landmarks", async () => {
    // 抽取几个代表性建筑进行动态加载验证
    const testIds = ["giza", "hzmb", "eiffel", "sagrada", "defense", "futuremuseum", "himeji", "triomphe", "elisabeth", "djenne"];

    for (const id of testIds) {
      const builder = await loadLandmarkBuilder(id);
      expect(typeof builder, `Builder for ${id} should be a function`).toBe("function");
    }
  });

  it("should provide working setNightMode handlers for newly covered inspection landmarks (colosseum, fast, goldengate, triomphe)", async () => {
    const prevDoc = globalThis.document;
    const mockGrad = { addColorStop: () => {} };
    const mockCtx = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      lineCap: "butt",
      font: "",
      textAlign: "left",
      fillRect: () => {},
      clearRect: () => {},
      strokeRect: () => {},
      beginPath: () => {},
      closePath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      arc: () => {},
      ellipse: () => {},
      stroke: () => {},
      fill: () => {},
      fillText: () => {},
      quadraticCurveTo: () => {},
      createLinearGradient: () => mockGrad,
      createRadialGradient: () => mockGrad,
      getImageData: (_x: number, _y: number, w: number, h: number) => ({
        data: new Uint8ClampedArray(Math.max(1, w * h * 4)),
      }),
      putImageData: () => {},
      drawImage: () => {},
    };
    globalThis.document = {
      createElement: () => ({ width: 4, height: 4, getContext: () => mockCtx }),
    } as any;

    try {
      const tex = new THREE.Texture();
      (tex as any).image = { width: 4, height: 4 };
      const stubKit = new Proxy({}, { get: () => tex }) as any;

      for (const id of ["colosseum", "fast", "goldengate", "triomphe", "elisabeth", "djenne"]) {
        const w = WONDERS.find((item) => item.id === id);
        expect(w?.hasInspection).toBe(true);
        const builder = await loadLandmarkBuilder(id);
        const group = builder!(stubKit);
        expect(typeof group.userData.setNightMode, `${id} should expose setNightMode`).toBe("function");
        expect(() => {
          group.userData.setNightMode(true);
          group.userData.setNightMode(false);
        }).not.toThrow();
      }
    } finally {
      globalThis.document = prevDoc;
    }
  });
});
