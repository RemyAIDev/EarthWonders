import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import {
  computeSolarElevationDeg,
  DroneOrbitController,
  formatSolarHour,
  isNightHour,
  SolarController,
  SOLAR_PRESET_HOURS,
  type SolarState,
} from "../src/solarAndOrbit";
import { WONDERS } from "../src/wonders";

// Mock minimal tellux viewer
function createMockViewer() {
  const camera = {
    raw: new THREE.PerspectiveCamera(50, 1.5, 0.1, 10000),
  };
  camera.raw.position.set(100, 50, 100);
  camera.raw.lookAt(0, 0, 0);

  const clock = {
    currentTime: new Date("2026-12-01T12:00:00Z"),
    multiplier: 1,
    shouldAnimate: false,
    handlers: new Map<string, Array<() => void>>(),
    on(event: string, fn: () => void) {
      if (!this.handlers.has(event)) this.handlers.set(event, []);
      this.handlers.get(event)!.push(fn);
      return this;
    },
    off(event: string, fn: () => void) {
      const list = this.handlers.get(event);
      if (list) {
        this.handlers.set(
          event,
          list.filter((item) => item !== fn),
        );
      }
      return this;
    },
    emit(event: string) {
      this.handlers.get(event)?.forEach((fn) => fn());
    },
  };

  const domElement = {
    listeners: new Map<string, Array<() => void>>(),
    addEventListener(event: string, fn: () => void) {
      if (!this.listeners.has(event)) this.listeners.set(event, []);
      this.listeners.get(event)!.push(fn);
    },
    emit(event: string) {
      this.listeners.get(event)?.forEach((fn) => fn());
    },
  };

  const controls = {
    enabled: true,
    pivotPoint: new THREE.Vector3(0, 0, 0),
    pivotMesh: new THREE.Object3D(),
    rotationInertia: new THREE.Vector2(),
    dragInertia: new THREE.Vector3(),
    globeInertia: new THREE.Matrix4(),
    getUpDirection(pivot: THREE.Vector3, target: THREE.Vector3) {
      target.copy(pivot).normalize();
    },
  };

  const tilesetManager = {
    surfaceTileset: {
      errorTarget: 1.0,
      maxTilesProcessed: 250,
      downloadQueue: {
        maxJobs: 25,
        items: [],
        currJobs: 0,
        priorityCallback: null,
      },
      lruCache: {
        minSize: 6000,
        maxSize: 8000,
      },
    },
  };

  return {
    camera,
    clock,
    domElement,
    controls,
    tilesetManager,
  } as any;
}

describe("SolarController Unit Tests", () => {
  it("should initialize with default realtime mode", () => {
    const viewer = createMockViewer();
    const timeChanged = vi.fn();
    const states: SolarState[] = [];
    const sc = new SolarController(viewer, timeChanged, (s) => states.push(s));

    expect(sc.isPlaying).toBe(false);
    expect(sc.isLive).toBe(true);
    expect(viewer.clock.shouldAnimate).toBe(true);
    expect(states.at(-1)?.activePreset).toBe("realtime");
  });

  it("should switch correctly between dawn, noon, golden, and night presets", () => {
    const viewer = createMockViewer();
    const timeChanged = vi.fn();
    const sc = new SolarController(viewer, timeChanged);
    const giza = WONDERS[0];
    sc.setWonder(giza);

    sc.setPreset("dawn");
    expect(timeChanged).toHaveBeenCalledWith(SOLAR_PRESET_HOURS.dawn, false);

    sc.setPreset("golden");
    expect(timeChanged).toHaveBeenCalledWith(SOLAR_PRESET_HOURS.golden, false);

    sc.setPreset("night");
    expect(timeChanged).toHaveBeenCalledWith(SOLAR_PRESET_HOURS.night, false);
  });

  it("should toggle timelapse mode and adjust clock multipliers", () => {
    const viewer = createMockViewer();
    const sc = new SolarController(viewer);

    const playing = sc.toggleTimelapse();
    expect(playing).toBe(true);
    expect(viewer.clock.multiplier).toBe(1800);
    expect(viewer.clock.shouldAnimate).toBe(true);

    const paused = sc.toggleTimelapse();
    expect(paused).toBe(false);
    expect(viewer.clock.shouldAnimate).toBe(false);
  });

  it("should anchor moonlight and nightSkyLight to the target wonder zenith even in the Southern Hemisphere", () => {
    const viewer = createMockViewer();
    const rawScene = new THREE.Scene();
    viewer.scene = { raw: rawScene };
    // Stale camera stuck in Northern Hemisphere (opposite side of globe)
    viewer.camera.raw.position.set(0, 6_371_000, 0);
    // Mock cartographicToMatrix4 returning a Southern Hemisphere ECEF surface position
    const southSurface = new THREE.Vector3(2_000_000, -4_500_000, -4_000_000);
    viewer.cartographicToMatrix4 = (_c: unknown, _o: unknown, target?: THREE.Matrix4) => (target ?? new THREE.Matrix4()).makeTranslation(southSurface.x, southSurface.y, southSurface.z);

    const sc = new SolarController(viewer);
    const machu = WONDERS.find((w) => w.id === "machu")!;
    sc.setWonder(machu, "night");

    const nightSky = rawScene.getObjectByName("LunarNightSkyLight") as THREE.HemisphereLight;
    const lunarKey = rawScene.getObjectByName("LunarKeyDirectionalLight") as THREE.DirectionalLight;
    const starRim = rawScene.getObjectByName("StarlightRimDirectionalLight") as THREE.DirectionalLight;
    const expectedUp = southSurface.clone().normalize();

    expect(nightSky).toBeDefined();
    expect(lunarKey).toBeDefined();
    expect(starRim).toBeDefined();
    expect(nightSky.position.dot(expectedUp)).toBeGreaterThan(0.99);
    expect(lunarKey.position.clone().normalize().dot(expectedUp)).toBeGreaterThan(0.5);
    expect(starRim.position.clone().normalize().dot(expectedUp)).toBeGreaterThan(0.3);
    expect(lunarKey.intensity).toBeGreaterThan(0.7);
    expect(starRim.intensity).toBeGreaterThan(0.2);
  });
});

describe("DroneOrbitController Unit Tests", () => {
  it("should toggle and start/stop orbiting with state callbacks", () => {
    const viewer = createMockViewer();
    const stateChange = vi.fn();
    const orbit = new DroneOrbitController(viewer, stateChange);

    expect(orbit.isOrbiting).toBe(false);

    const wonder = WONDERS[0];
    const pivot = new THREE.Vector3(10, 20, 30);

    orbit.start(wonder, pivot);
    expect(orbit.isOrbiting).toBe(true);
    expect(stateChange).toHaveBeenCalledWith(true);
    expect(viewer.controls.pivotPoint.x).toBe(10);

    orbit.stop();
    expect(orbit.isOrbiting).toBe(false);
    expect(stateChange).toHaveBeenCalledWith(false);
  });

  it("should smoothly rotate camera world matrix around local normal during update", () => {
    const viewer = createMockViewer();
    const orbit = new DroneOrbitController(viewer);
    const wonder = WONDERS[0];
    const pivot = new THREE.Vector3(0, 6378137, 0); // Surface near Earth's North Pole

    orbit.start(wonder, pivot);

    const initialPos = viewer.camera.raw.position.clone();
    const initialQuat = viewer.camera.raw.quaternion.clone();

    // Simulate a 1.0s update
    orbit.update(1.0);

    const nextPos = viewer.camera.raw.position;
    const nextQuat = viewer.camera.raw.quaternion;

    // Verify valid, finite positional and rotational displacement with no NaN or Infinity
    expect(Number.isFinite(nextPos.x)).toBe(true);
    expect(Number.isFinite(nextPos.y)).toBe(true);
    expect(Number.isFinite(nextPos.z)).toBe(true);

    expect(nextPos.distanceTo(initialPos)).toBeGreaterThan(0.1);
    expect(nextQuat.angleTo(initialQuat)).toBeGreaterThan(0.001);
  });

  it("should gracefully stop orbiting when user interacts with canvas", () => {
    const viewer = createMockViewer();
    const stateChange = vi.fn();
    const orbit = new DroneOrbitController(viewer, stateChange);
    const wonder = WONDERS[0];
    const pivot = new THREE.Vector3(0, 0, 0);

    orbit.start(wonder, pivot);
    expect(orbit.isOrbiting).toBe(true);

    // Simulate pointer down on the canvas
    viewer.domElement.emit("pointerdown");
    expect(orbit.isOrbiting).toBe(false);
    expect(stateChange).toHaveBeenCalledWith(false);

    // Re-enable and test wheel interruption
    orbit.start(wonder, pivot);
    expect(orbit.isOrbiting).toBe(true);
    viewer.domElement.emit("wheel");
    expect(orbit.isOrbiting).toBe(false);
  });

  it("should adaptively switch tileset errorTarget, maxTilesProcessed and download queue on orbit start/stop", () => {
    const viewer = createMockViewer();
    const orbit = new DroneOrbitController(viewer);
    const wonder = WONDERS[0];
    const pivot = new THREE.Vector3(0, 0, 0);

    const tileset = viewer.tilesetManager.surfaceTileset;
    expect(tileset.errorTarget).toBe(1.0);
    expect(tileset.maxTilesProcessed).toBe(250);
    expect(tileset.downloadQueue.maxJobs).toBe(25);

    // Enable orbit: relax errorTarget moderately while preserving traversal depth and download concurrency so distant tiles don't starve
    orbit.start(wonder, pivot);
    expect(tileset.errorTarget).toBe(5.5);
    expect(tileset.maxTilesProcessed).toBe(240);
    expect(tileset.downloadQueue.maxJobs).toBe(12);
    expect(tileset.lruCache.maxSize).toBe(6000);

    // Exit orbit: restore full crispness and initial concurrency
    orbit.stop();
    expect(tileset.errorTarget).toBe(1.0);
    expect(tileset.maxTilesProcessed).toBe(250);
    expect(tileset.downloadQueue.maxJobs).toBe(25);
  });
});

describe("SolarController Deep Regression Tests", () => {
  it("computes accurate UTC time across positive/negative longitudes without truncation drift", () => {
    const viewer = createMockViewer();
    const sc = new SolarController(viewer);

    // East longitude: Sydney Opera House (lon ~ 151.2153)
    const sydney = WONDERS.find((w) => w.id === "sydney")!;
    sc.setWonder(sydney);
    sc.setPreset("dawn"); // 06:45
    expect(sc.getLocalSolarHour()).toBeCloseTo(6.75, 1);
    expect(formatSolarHour(sc.getLocalSolarHour())).toBe("06:45");

    // West longitude: Golden Gate Bridge (lon ~ -122.4783)
    const gg = WONDERS.find((w) => w.id === "goldengate")!;
    sc.setWonder(gg);
    sc.setPreset("golden"); // 17:45
    expect(sc.getLocalSolarHour()).toBeCloseTo(17.75, 1);
    expect(formatSolarHour(sc.getLocalSolarHour())).toBe("17:45");
  });

  it("uses vernal equinox date in non-realtime modes so polar landmarks stay lit at noon", () => {
    const viewer = createMockViewer();
    const svalbard = WONDERS.find((w) => w.id === "svalbard")!;
    const sc = new SolarController(viewer);
    sc.setWonder(svalbard);
    sc.setPreset("noon");

    expect(viewer.clock.currentTime.getUTCMonth()).toBe(2); // March (0-indexed)
    expect(viewer.clock.currentTime.getUTCDate()).toBe(21);
    expect(sc.getLocalSolarHour()).toBeCloseTo(12.0, 1);
  });

  it("preserves realtime mode across wonder switches, syncs state transitions, and stops timelapse cleanly", () => {
    const viewer = createMockViewer();
    const states: SolarState[] = [];
    const sc = new SolarController(viewer, undefined, (s) => states.push(s));

    expect(sc.toggleTimelapse()).toBe(true);
    expect(states.at(-1)?.isPlaying).toBe(true);

    sc.setPreset("golden");
    expect(sc.isPlaying).toBe(false);
    expect(viewer.clock.shouldAnimate).toBe(false);
    expect(viewer.clock.multiplier).toBe(1);
    expect(states.at(-1)?.isPlaying).toBe(false);
    expect(states.at(-1)?.activePreset).toBe("golden");

    sc.setRealtime();
    expect(sc.isLive).toBe(true);
    expect(viewer.clock.shouldAnimate).toBe(true);
    sc.setWonder(WONDERS[1]);
    expect(sc.isLive).toBe(true);
    expect(states.at(-1)?.activePreset).toBe("realtime");
  });

  it("triggers automatic night state transitions from slider and timelapse hours and disposes clock listener", () => {
    const viewer = createMockViewer();
    const states: SolarState[] = [];
    const timeChanged = vi.fn();
    const sc = new SolarController(viewer, timeChanged, (s) => states.push(s));

    // In default realtime mode, tick should trigger a time update
    timeChanged.mockClear();
    viewer.clock.emit("tick");
    expect(timeChanged).toHaveBeenCalledTimes(1);

    // After switching to a static preset mode, tick should no longer trigger updates
    sc.setPreset("noon");
    timeChanged.mockClear();
    viewer.clock.emit("tick");
    expect(timeChanged).not.toHaveBeenCalled();

    sc.setLocalSolarHour(23.0);
    expect(states.at(-1)?.isNight).toBe(true);
    expect(states.at(-1)?.activePreset).toBeUndefined();

    sc.setLocalSolarHour(11.0);
    expect(states.at(-1)?.isNight).toBe(false);

    sc.toggleTimelapse();
    timeChanged.mockClear();
    viewer.clock.emit("tick");
    expect(timeChanged).toHaveBeenCalledTimes(1);

    sc.dispose();
    expect(sc.isPlaying).toBe(false);
    viewer.clock.emit("tick");
    expect(timeChanged).toHaveBeenCalledTimes(1);
  });

  it("guards against NaN, negative values, and wrap-around boundary formatting", () => {
    const viewer = createMockViewer();
    const sc = new SolarController(viewer);
    const before = viewer.clock.currentTime.getTime();

    sc.setLocalSolarHour(Number.NaN);
    expect(Number.isNaN(viewer.clock.currentTime.getTime())).toBe(false);
    expect(viewer.clock.currentTime.getTime()).toBe(before);

    sc.setLocalSolarHour(-2);
    expect(sc.getLocalSolarHour()).toBeGreaterThanOrEqual(0);
    expect(sc.getLocalSolarHour()).toBeLessThan(24);

    expect(formatSolarHour(-0.5)).toBe("23:30");
    expect(formatSolarHour(Number.NaN)).toBe("12:00");
    expect(formatSolarHour(5.998)).toBe("06:00");
    expect(formatSolarHour(23.998)).toBe("00:00");
    expect(isNightHour(22.5)).toBe(true);
    expect(isNightHour(4.5)).toBe(true);
    expect(isNightHour(12.0)).toBe(false);
    expect(isNightHour(Number.NaN)).toBe(false);
  });

  it("preserves user-selected night preset and custom hour across landmark switches (no forced reset to noon)", () => {
    const viewer = createMockViewer();
    const sc = new SolarController(viewer);
    const giza = WONDERS[0];
    const petra = WONDERS[2];

    sc.setWonder(giza);
    sc.setPreset("night");
    expect(sc.getState().activePreset).toBe("night");
    expect(sc.getState().isNight).toBe(true);

    // Switching landmark must keep "night" instead of resetting to "noon"
    sc.setWonder(petra);
    expect(sc.getState().activePreset).toBe("night");
    expect(sc.getState().isNight).toBe(true);
    expect(Math.abs(sc.getState().hour - SOLAR_PRESET_HOURS.night)).toBeLessThan(0.05);

    // Custom slider hour must also be preserved across landmark switches
    sc.setLocalSolarHour(20.5);
    sc.setWonder(giza);
    expect(sc.getState().activePreset).toBeUndefined();
    expect(Math.abs(sc.getState().hour - 20.5)).toBeLessThan(0.05);

    // Deep-link overridePreset must apply with the target wonder longitude
    sc.setWonder(petra, "dawn");
    expect(sc.getState().activePreset).toBe("dawn");
    expect(Math.abs(sc.getState().hour - SOLAR_PRESET_HOURS.dawn)).toBeLessThan(0.05);
  });

  it("DroneOrbitController lifts low-horizon camera elevation and disables native controls while orbiting", () => {
    const viewer = createMockViewer();
    const pivot = new THREE.Vector3(6378137, 0, 0);
    // Simulate a dangerously low camera skimming the water/horizon (only 2 deg elevation)
    viewer.camera.raw.position.set(6378137 + 5, 200, 0);
    const drone = new DroneOrbitController(viewer);

    drone.start(WONDERS[2], pivot);
    expect(viewer.controls.enabled).toBe(false);

    const up = pivot.clone().normalize();
    const offset = viewer.camera.raw.position.clone().sub(pivot);
    const elevDeg = THREE.MathUtils.radToDeg(Math.asin(offset.dot(up) / offset.length()));
    expect(elevDeg).toBeGreaterThanOrEqual(15.5);

    drone.stop();
    expect(viewer.controls.enabled).toBe(true);
  });

  it("dawn preset sits clearly above the equinox sunrise horizon and is not treated as night", () => {
    expect(SOLAR_PRESET_HOURS.dawn).toBeGreaterThanOrEqual(6.5);
    expect(isNightHour(SOLAR_PRESET_HOURS.dawn)).toBe(false);
  });

  it("computes true winter sunset in Tokyo (Dec 2 16:56 JST) and polar night in Svalbard so night lights match Tellux sky", () => {
    // 2026-12-02 07:56 UTC = Tokyo 16:56 JST (28 min past winter sunset ~16:28 JST)
    const dec2TokyoEvening = new Date("2026-12-02T07:56:00Z");
    const tokyoElev = computeSolarElevationDeg(dec2TokyoEvening, 35.7101, 139.8107);
    expect(tokyoElev).toBeLessThan(0);
    expect(isNightHour(16.93, dec2TokyoEvening, 35.7101, 139.8107)).toBe(true);

    // Same date in Svalbard (78.23°N) at local noon = polar night
    const dec2SvalbardNoon = new Date("2026-12-02T11:00:00Z");
    expect(computeSolarElevationDeg(dec2SvalbardNoon, 78.2357, 15.4914)).toBeLessThan(0);
    expect(isNightHour(12.0, dec2SvalbardNoon, 78.2357, 15.4914)).toBe(true);

    // Equinox morning (March 21, 06:45 local solar in Tokyo) = clearly above horizon (daylight dawn)
    const mar21TokyoDawn = new Date("2026-03-20T21:26:00Z");
    expect(computeSolarElevationDeg(mar21TokyoDawn, 35.7101, 139.8107)).toBeGreaterThan(5);
    expect(isNightHour(6.75, mar21TokyoDawn, 35.7101, 139.8107)).toBe(false);
  });
});
