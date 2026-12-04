import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { getVisibleMarkerBoxes, hitTestVisibleMarker, initLandmarkMarkers, updateMarkerOcclusion, type LandmarkMarkerInfo } from "../src/markerOcclusion";
import { WONDERS } from "../src/wonders";

describe("markerOcclusion - Backface Culling & Screen Collision", () => {
  it("should initialize markers with valid positions and normals", () => {
    const mockViewer = {
      cartographicToMatrix4: vi.fn((pos, _opts, mat: THREE.Matrix4) => {
        // Simple sphere mapping for test
        const [lon, lat] = pos;
        const phi = (lat * Math.PI) / 180;
        const theta = (lon * Math.PI) / 180;
        const r = 6378137;
        mat.makeTranslation(
          r * Math.cos(phi) * Math.sin(theta),
          r * Math.sin(phi),
          r * Math.cos(phi) * Math.cos(theta),
        );
      }),
    } as any;

    const list = initLandmarkMarkers(mockViewer, WONDERS.slice(0, 5));
    expect(list.length).toBe(5);
    for (const m of list) {
      expect(m.position.length()).toBeGreaterThan(6000000);
      expect(Math.abs(m.normal.length() - 1.0)).toBeLessThan(0.001);
    }
  });

  it("should cull backface markers when facing away from camera", () => {
    const camera = new THREE.PerspectiveCamera(50, 1.5, 0.1, 50000000);
    // Camera looking down +Z towards origin (Earth center)
    camera.position.set(0, 0, 20000000);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    // Front-facing marker (at +Z)
    const frontMarker: LandmarkMarkerInfo = {
      id: "front",
      index: 1,
      category: "ancient",
      nameZh: "正面地标",
      position: new THREE.Vector3(0, 0, 6378137),
      normal: new THREE.Vector3(0, 0, 1),
    };

    // Back-facing marker (at -Z, on opposite side of Earth)
    const backMarker: LandmarkMarkerInfo = {
      id: "back",
      index: 2,
      category: "ancient",
      nameZh: "背面地标",
      position: new THREE.Vector3(0, 0, -6378137),
      normal: new THREE.Vector3(0, 0, -1),
    };

    const visibilityMap = new Map<string, boolean>();
    updateMarkerOcclusion({
      camera,
      canvasWidth: 1440,
      canvasHeight: 900,
      markers: [frontMarker, backMarker],
      selectedId: null,
      activeCategory: "all",
      setEntityVisibility: (id, visible) => visibilityMap.set(id, visible),
    });

    expect(visibilityMap.get("front")).toBe(true);
    expect(visibilityMap.get("back")).toBe(false);
  });

  it("should cull overlapping markers in space view and preserve selected", () => {
    const camera = new THREE.PerspectiveCamera(50, 1.5, 0.1, 50000000);
    camera.position.set(0, 0, 20000000); // Space view (> 9500km)
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    // Two landmarks very close together in space (e.g. Paris Eiffel + Defense)
    const marker1: LandmarkMarkerInfo = {
      id: "paris1",
      index: 19,
      category: "skyline",
      nameZh: "拉德芳斯",
      position: new THREE.Vector3(100, 100, 6378137),
      normal: new THREE.Vector3(0, 0, 1),
    };
    const marker2: LandmarkMarkerInfo = {
      id: "paris2",
      index: 20,
      category: "skyline",
      nameZh: "埃菲尔铁塔",
      position: new THREE.Vector3(120, 110, 6378137),
      normal: new THREE.Vector3(0, 0, 1),
    };

    const visibilityMap = new Map<string, boolean>();
    updateMarkerOcclusion({
      camera,
      canvasWidth: 1440,
      canvasHeight: 900,
      markers: [marker1, marker2],
      selectedId: null,
      activeCategory: "all",
      setEntityVisibility: (id, visible) => visibilityMap.set(id, visible),
    });

    // One should be visible, and the overlapping one suppressed to prevent merging text
    const m1Visible = visibilityMap.get("paris1");
    const m2Visible = visibilityMap.get("paris2");
    expect((m1Visible ? 1 : 0) + (m2Visible ? 1 : 0)).toBe(1);

    // If marker2 is selected, marker2 MUST be visible
    updateMarkerOcclusion({
      camera,
      canvasWidth: 1440,
      canvasHeight: 900,
      markers: [marker1, marker2],
      selectedId: "paris2",
      activeCategory: "all",
      setEntityVisibility: (id, visible) => visibilityMap.set(id, visible),
    });
    expect(visibilityMap.get("paris2")).toBe(true);
  });

  it("should cull markers under right side panel when rightOcclusionWidth is specified", () => {
    const camera = new THREE.PerspectiveCamera(50, 1.5, 0.1, 50000000);
    camera.position.set(0, 0, 20000000);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    // Marker on the far right of the screen (projects to screenX > 1100 in 1440px width)
    const rightMarker: LandmarkMarkerInfo = {
      id: "right_edge",
      index: 10,
      category: "megastructure",
      nameZh: "右侧边缘地标",
      position: new THREE.Vector3(7000000, 0, 2100000),
      normal: new THREE.Vector3(0.94, 0, 0.33),
    };

    const visibilityMap = new Map<string, boolean>();
    updateMarkerOcclusion({
      camera,
      canvasWidth: 1440,
      canvasHeight: 900,
      markers: [rightMarker],
      selectedId: null,
      activeCategory: "all",
      setEntityVisibility: (id, visible) => visibilityMap.set(id, visible),
      rightOcclusionWidth: 350,
    });

    // Should be culled because screenX falls within the right panel zone
    expect(visibilityMap.get("right_edge")).toBe(false);
  });

  it("should hit-test visible marker text pills accurately and ignore culled/hidden markers", () => {
    const R = 6378137;
    const camera = new THREE.PerspectiveCamera(45, 1440 / 900, 10, 50_000_000);
    camera.position.set(0, 0, R + 12_000_000);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    const markers: LandmarkMarkerInfo[] = [
      {
        id: "giza",
        index: 1,
        category: "ancient",
        nameZh: "吉萨金字塔",
        position: new THREE.Vector3(0, 0, R),
        normal: new THREE.Vector3(0, 0, 1),
      },
      {
        id: "hidden-back",
        index: 2,
        category: "ancient",
        nameZh: "背面地标",
        position: new THREE.Vector3(0, 0, -R),
        normal: new THREE.Vector3(0, 0, -1),
      },
    ];

    updateMarkerOcclusion({
      camera,
      canvasWidth: 1440,
      canvasHeight: 900,
      markers,
      selectedId: null,
      activeCategory: "all",
      setEntityVisibility: () => {},
    });

    const boxes = getVisibleMarkerBoxes();
    expect(boxes.map((b) => b.id)).toEqual(["giza"]);
    const gizaBox = boxes[0];

    // Clicking inside the text pill above the anchor hits "giza"
    expect(hitTestVisibleMarker(gizaBox.x, gizaBox.y - 20)).toBe("giza");
    // Clicking far away misses
    expect(hitTestVisibleMarker(50, 50)).toBeNull();
    // Hidden backface marker is never hit
    expect(boxes.some((b) => b.id === "hidden-back")).toBe(false);
  });

  it("should NOT backface-cull nearby tall landmarks when viewed from a lower-altitude camera (e.g. Dubai cluster)", () => {
    const R = 6378137;
    const camera = new THREE.PerspectiveCamera(45, 1600 / 1000, 1, 50_000_000);
    // Camera hovering at ~250m above Future Museum, looking toward Burj Khalifa (2.7km away, 850m tall)
    camera.position.set(0, 0, R + 250);
    camera.lookAt(2700, 0, R + 850);
    camera.updateMatrixWorld(true);

    const burjPos = new THREE.Vector3(2700, 0, R + 850);
    const burjMarker: LandmarkMarkerInfo = {
      id: "burj",
      index: 11,
      category: "skyline",
      nameZh: "哈利法塔",
      position: burjPos,
      normal: burjPos.clone().normalize(),
    };
    const farBackMarker: LandmarkMarkerInfo = {
      id: "antipode",
      index: 99,
      category: "ancient",
      nameZh: "地球背面地标",
      position: new THREE.Vector3(0, 0, -R),
      normal: new THREE.Vector3(0, 0, -1),
    };

    const visibilityMap = new Map<string, boolean>();
    updateMarkerOcclusion({
      camera,
      canvasWidth: 1600,
      canvasHeight: 1000,
      markers: [burjMarker, farBackMarker],
      selectedId: "futuremuseum",
      activeCategory: "all",
      setEntityVisibility: (id, visible) => visibilityMap.set(id, visible),
    });

    expect(visibilityMap.get("burj")).toBe(true);
    expect(visibilityMap.get("antipode")).toBe(false);
    expect(getVisibleMarkerBoxes().some((b) => b.id === "burj")).toBe(true);
  });

  it("should cycle overlapping nearby landmarks in space view over time and pause while hovered", () => {
    const camera = new THREE.PerspectiveCamera(50, 1.5, 0.1, 50000000);
    camera.position.set(0, 0, 20000000);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    const dubaiMarkers: LandmarkMarkerInfo[] = [
      {
        id: "burj",
        index: 11,
        category: "skyline",
        nameZh: "哈利法塔",
        position: new THREE.Vector3(0, 0, 6378137),
        normal: new THREE.Vector3(0, 0, 1),
      },
      {
        id: "futuremuseum",
        index: 22,
        category: "megastructure",
        nameZh: "迪拜未来博物馆",
        position: new THREE.Vector3(120, 80, 6378137),
        normal: new THREE.Vector3(0, 0, 1),
      },
      {
        id: "burjalarab",
        index: 48,
        category: "skyline",
        nameZh: "迪拜帆船酒店",
        position: new THREE.Vector3(-140, -60, 6378137),
        normal: new THREE.Vector3(0, 0, 1),
      },
    ];

    const vis = new Map<string, boolean>();
    const runAt = (nowMs: number, pauseClusterCycle = false) => {
      vis.clear();
      updateMarkerOcclusion({
        camera,
        canvasWidth: 1440,
        canvasHeight: 900,
        markers: dubaiMarkers,
        selectedId: null,
        activeCategory: "all",
        setEntityVisibility: (id, v) => vis.set(id, v),
        nowMs,
        pauseClusterCycle,
        clusterCycleIntervalMs: 3000,
      });
    };

    runAt(0);
    expect(vis.get("burj")).toBe(true);
    expect(vis.get("futuremuseum")).toBe(false);

    runAt(3100);
    expect(vis.get("futuremuseum")).toBe(true);
    expect(vis.get("burj")).toBe(false);

    // Pausing on hover holds "futuremuseum" even past the next interval boundary
    runAt(6500, true);
    expect(vis.get("futuremuseum")).toBe(true);

    // Unpausing resumes cycling to #48
    runAt(6500, false);
    expect(vis.get("burjalarab")).toBe(true);
  });

  it("should keep nearby landmarks visible and stagger pixel offsets in local low-altitude view", () => {
    const R = 6378137;
    const camera = new THREE.PerspectiveCamera(45, 1600 / 1000, 1, 50_000_000);
    camera.position.set(0, -600, R + 220);
    camera.lookAt(0, 0, R + 160);
    camera.updateMatrixWorld(true);

    const markers: LandmarkMarkerInfo[] = [
      {
        id: "burjalarab",
        index: 48,
        category: "skyline",
        nameZh: "迪拜帆船酒店",
        position: new THREE.Vector3(0, 0, R + 350),
        normal: new THREE.Vector3(0, 0, 1),
      },
      {
        id: "futuremuseum",
        index: 22,
        category: "megastructure",
        nameZh: "迪拜未来博物馆",
        position: new THREE.Vector3(2, 10, R + 348),
        normal: new THREE.Vector3(0, 0, 1),
      },
    ];

    const vis = new Map<string, boolean>();
    const offsets = new Map<string, [number, number]>();
    updateMarkerOcclusion({
      camera,
      canvasWidth: 1600,
      canvasHeight: 1000,
      markers,
      selectedId: "burjalarab",
      activeCategory: "all",
      setEntityVisibility: (id, v) => vis.set(id, v),
      setEntityPixelOffset: (id, dx, dy) => offsets.set(id, [dx, dy]),
    });

    expect(vis.get("burjalarab")).toBe(true);
    expect(vis.get("futuremuseum")).toBe(true);
    expect(offsets.get("burjalarab")).toEqual([0, 8]);
    // Nearby overlapping label must be staggered away from [0, 8]
    expect(offsets.get("futuremuseum")).not.toEqual([0, 8]);
  });
});
