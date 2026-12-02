import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { computeFlightProfile, FlightController } from "../src/flight";
import { TourManager } from "../src/tour";
import { WONDERS } from "../src/wonders";

describe("FlightController & TourManager Anti-Freeze Resilience", () => {
  it("releases flight lock and resolves via watchdog if viewer.flyToTarget fails to invoke callbacks", async () => {
    vi.useFakeTimers();
    try {
      const mockViewer = {
        flyToTarget: vi.fn(), // intentionally never calls complete or cancel
        cartographicToMatrix4: vi.fn((_coords, _opts, mat) => mat.makeTranslation(1, 2, 3)),
        controls: { enabled: true },
      } as any;

      const onLandmarkArrived = vi.fn();
      const fc = new FlightController({
        viewer: mockViewer,
        btnTour: null,
        btnSpace: null,
        viewerContainer: { style: { pointerEvents: "" } } as any,
        onLandmarkArrived,
      });

      const burj = WONDERS.find((w) => w.id === "burj")!;
      const promise = fc.flyToWonder(burj, true);
      expect(fc.isFlying).toBe(true);

      await vi.advanceTimersByTimeAsync(12_000);
      const pivot = await promise;

      expect(pivot).not.toBeNull();
      expect(fc.isFlying).toBe(false);
      expect(onLandmarkArrived).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("advances past a throwing wonder step during Global Tour without hanging", async () => {
    vi.useFakeTimers();
    try {
      let stepCount = 0;
      const mockFlight = {
        isFlying: false,
        flyToWonder: vi.fn(async (wonder: any) => {
          stepCount += 1;
          if (wonder.id === "burj") {
            throw new Error("Simulated mobile WebGL error at Burj Khalifa");
          }
          return null;
        }),
      } as any;

      const onWonderStep = vi.fn();
      const onStatusChange = vi.fn();
      const onTourEnded = vi.fn();

      const tm = new TourManager({
        viewer: {} as any,
        flightController: mockFlight,
        btnTour: null,
        onWonderStep,
        onStatusChange,
        onTourEnded,
      });

      const tourPromise = tm.runTour("skyline"); // includes burj + 6 other skyline wonders
      await vi.advanceTimersByTimeAsync(120_000);
      await tourPromise;

      const skylineCount = WONDERS.filter((w) => w.category === "skyline").length;
      expect(stepCount).toBe(skylineCount);
      expect(tm.isTouring).toBe(false);
      expect(onTourEnded).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("uses low-altitude shortest-path flight for nearby landmarks (e.g. La Defense to Arc de Triomphe) and full arc for long-haul", () => {
    const origin = new THREE.Vector3(0, 0, 0);

    // Same-city short hop (~4.8 km: La Defense <-> Arc de Triomphe)
    const shortHop = computeFlightProfile(origin, new THREE.Vector3(4800, 0, 0), 4.2);
    expect(shortHop.maximumHeight).toBeLessThan(2_500);
    expect(shortHop.maximumHeight).toBeGreaterThanOrEqual(450);
    expect(shortHop.duration).toBeGreaterThanOrEqual(1.9);
    expect(shortHop.duration).toBeLessThan(2.7);

    // Regional hop (~120 km)
    const regional = computeFlightProfile(origin, new THREE.Vector3(120_000, 0, 0), 4.2);
    expect(regional.maximumHeight).toBeGreaterThan(10_000);
    expect(regional.maximumHeight).toBeLessThanOrEqual(180_000);
    expect(regional.duration).toBeLessThan(3.6);

    // Intercontinental hop (~9,000 km: Paris -> Sydney)
    const longHaul = computeFlightProfile(origin, new THREE.Vector3(9_000_000, 0, 0), 4.5);
    expect(longHaul.maximumHeight).toBeGreaterThan(5_000_000);
    expect(longHaul.duration).toBe(4.5);
  });
});
