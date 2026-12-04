import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { LANDMARK_LOADERS, loadLandmarkBuilder } from "../src/landmarks";
import { WONDERS } from "../src/wonders";

function createMockCanvasEnv() {
  const prevDoc = globalThis.document;
  const mockGrad = { addColorStop: () => {} };
  const mockCtx = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "butt",
    lineJoin: "miter",
    shadowColor: "",
    shadowBlur: 0,
    font: "",
    textAlign: "left",
    textBaseline: "alphabetic",
    fillRect: () => {},
    clearRect: () => {},
    strokeRect: () => {},
    roundRect: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    setLineDash: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    ellipse: () => {},
    stroke: () => {},
    fill: () => {},
    fillText: () => {},
    strokeText: () => {},
    quadraticCurveTo: () => {},
    bezierCurveTo: () => {},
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

  const tex = new THREE.Texture();
  (tex as any).image = { width: 4, height: 4 };
  const stubKit = new Proxy({}, { get: () => tex }) as any;

  return {
    stubKit,
    restore: () => {
      globalThis.document = prevDoc;
    },
  };
}

describe("Dynamic Landmark Loaders", () => {
  it("should have a loader entry for all 49 wonders", () => {
    for (const w of WONDERS) {
      expect(LANDMARK_LOADERS[w.id], `Missing loader for wonder: ${w.id}`).toBeDefined();
    }
  });

  it("should dynamically import, build, and smoke-test all 49 landmarks without errors", async () => {
    const env = createMockCanvasEnv();
    try {
      for (const w of WONDERS) {
        const builder = await loadLandmarkBuilder(w.id);
        expect(typeof builder, `Builder for ${w.id} should be a function`).toBe("function");
        const group = builder!(env.stubKit);
        expect(group).toBeInstanceOf(THREE.Group);
        expect(group.children.length, `${w.id} should generate 3D children`).toBeGreaterThan(0);

        if (w.hasInspection) {
          expect(
            typeof group.userData.setNightMode,
            `${w.id} hasInspection=true and must expose setNightMode`,
          ).toBe("function");
          expect(() => {
            group.userData.setNightMode(true);
            group.userData.setNightMode(false);
          }).not.toThrow();
        }
      }
    } finally {
      env.restore();
    }
  });

  it("preserves custom normalized UVs (keepUv) on Shard and Sphere after finishSurfaces", async () => {
    const env = createMockCanvasEnv();
    try {
      for (const id of ["shard", "sphere"]) {
        const builder = await loadLandmarkBuilder(id);
        const group = builder!(env.stubKit);
        let checked = 0;
        group.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh || !mesh.userData.keepUv) return;
          const uv = mesh.geometry.getAttribute("uv");
          expect(uv).toBeDefined();
          let maxV = -Infinity;
          for (let i = 0; i < uv.count; i++) {
            maxV = Math.max(maxV, uv.getY(i));
          }
          expect(maxV, `${id} keepUv mesh should not be overwritten by 7m meter UVs`).toBeLessThanOrEqual(1.05);
          checked++;
        });
        expect(checked, `${id} must have keepUv custom-textured meshes`).toBeGreaterThan(0);
      }
    } finally {
      env.restore();
    }
  });
});
