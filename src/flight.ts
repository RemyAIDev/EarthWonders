import * as THREE from "three";
import type tellux from "tellux";
import { resetControlsInertia, setControlsEnabled, updateControlsPivot } from "./controlsCompat";
import { setTilesetFlightMode } from "./tileOptimization";
import { SPACE_VIEW, type Wonder } from "./wonders";

export interface FlightControllerConfig {
  viewer: InstanceType<typeof tellux.Viewer>;
  btnTour: HTMLButtonElement | null;
  btnSpace: HTMLButtonElement | null;
  viewerContainer: HTMLElement | null;
  onFlightStateChange?: (flying: boolean) => void;
  onLandmarkArrived?: (wonder: Wonder, pivotPos: THREE.Vector3) => void;
}

const FLIGHT_WATCHDOG_BUFFER_MS = 4_500;

export interface FlightProfile {
  duration: number;
  maximumHeight: number;
}

/**
 * Dynamically compute flight arc altitude and duration from the actual distance between camera and target:
 * - Same-city short hop (<= 15 km, e.g. La Defense <-> Arc de Triomphe / Eiffel, Burj Khalifa <-> Museum of the Future): low direct flight without pulling back to space
 * - Regional mid-range (15-500 km): smooth low-to-mid arc
 * - International / intercontinental (> 500 km): high-altitude arc with default cruise duration
 */
export function computeFlightProfile(
  cameraPos: THREE.Vector3 | null | undefined,
  targetPos: THREE.Vector3 | null | undefined,
  defaultDuration = 4.5,
): FlightProfile {
  if (!cameraPos || !targetPos) {
    return { duration: defaultDuration, maximumHeight: 8_500_000 };
  }
  const hopDist = cameraPos.distanceTo(targetPos);
  if (!Number.isFinite(hopDist) || hopDist <= 0) {
    return { duration: defaultDuration, maximumHeight: 8_500_000 };
  }
  if (hopDist <= 15_000) {
    const maximumHeight = Math.round(Math.max(450, hopDist * 0.35));
    const duration = Number((1.9 + (hopDist / 15_000) * 0.8).toFixed(2));
    return { duration, maximumHeight };
  }
  if (hopDist <= 500_000) {
    const t = (hopDist - 15_000) / 485_000;
    const maximumHeight = Math.round(Math.min(180_000, Math.max(5_250, hopDist * 0.4)));
    const duration = Number((2.7 + t * 0.9).toFixed(2));
    return { duration, maximumHeight };
  }
  const maximumHeight = Math.round(Math.min(8_500_000, Math.max(180_000, hopDist * 0.65)));
  return { duration: defaultDuration, maximumHeight };
}

export class FlightController {
  private viewer: InstanceType<typeof tellux.Viewer>;
  private btnTour: HTMLButtonElement | null;
  private btnSpace: HTMLButtonElement | null;
  private viewerContainer: HTMLElement | null;
  private onFlightStateChange?: (flying: boolean) => void;
  private onLandmarkArrived?: (wonder: Wonder, pivotPos: THREE.Vector3) => void;

  private _isFlying = false;
  private flightGeneration = 0;

  constructor(config: FlightControllerConfig) {
    this.viewer = config.viewer;
    this.btnTour = config.btnTour;
    this.btnSpace = config.btnSpace;
    this.viewerContainer = config.viewerContainer;
    this.onFlightStateChange = config.onFlightStateChange;
    this.onLandmarkArrived = config.onLandmarkArrived;
  }

  public get isFlying(): boolean {
    return this._isFlying;
  }

  public setFlying(flying: boolean, isTouring = false): void {
    this._isFlying = flying;
    if (this.btnTour) this.btnTour.disabled = flying && !isTouring;
    if (this.btnSpace) this.btnSpace.disabled = flying && !isTouring;
    if (this.viewerContainer) {
      this.viewerContainer.style.pointerEvents = flying ? "none" : "";
    }
    setTilesetFlightMode(this.viewer, flying);
    this.onFlightStateChange?.(flying);
  }

  public flyToSpace(isTouring = false): Promise<void> {
    const flight = ++this.flightGeneration;
    this.setFlying(true, isTouring);
    setControlsEnabled(this.viewer, false);

    return new Promise((resolve) => {
      let settled = false;
      const finish = (updateOrigin: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(watchdog);
        if (flight === this.flightGeneration) {
          if (updateOrigin) {
            updateControlsPivot(this.viewer, new THREE.Vector3(0, 0, 0));
          }
          resetControlsInertia(this.viewer);
          this.setFlying(false, isTouring);
          setControlsEnabled(this.viewer, true);
        }
        resolve();
      };

      const watchdog = setTimeout(() => {
        console.warn("flyToSpace watchdog triggered; releasing flight lock");
        finish(true);
      }, 3200 + FLIGHT_WATCHDOG_BUFFER_MS);

      try {
        this.viewer.camera.flyTo({
          destination: {
            longitude: SPACE_VIEW.longitude,
            latitude: SPACE_VIEW.latitude,
            height: SPACE_VIEW.height,
          },
          orientation: {
            heading: SPACE_VIEW.heading,
            pitch: SPACE_VIEW.pitch,
            roll: SPACE_VIEW.roll,
          },
          duration: 3.2,
          maximumHeight: 20_000_000,
          complete: () => finish(true),
          cancel: () => finish(false),
        });
      } catch (err) {
        console.warn("flyToSpace error:", err);
        finish(false);
      }
    });
  }

  public flyToWonder(wonder: Wonder, isTouring = false): Promise<THREE.Vector3 | null> {
    const flight = ++this.flightGeneration;
    this.setFlying(true, isTouring);
    setControlsEnabled(this.viewer, false);

    return new Promise((resolve) => {
      let settled = false;

      const computePivot = (): THREE.Vector3 | null => {
        try {
          const targetMat = new THREE.Matrix4();
          this.viewer.cartographicToMatrix4(
            [wonder.longitude, wonder.latitude, wonder.lookHeight ?? 24],
            {},
            targetMat,
          );
          return new THREE.Vector3().setFromMatrixPosition(targetMat);
        } catch (err) {
          console.debug("Cartographic conversion error:", err);
          return null;
        }
      };

      const finish = (arrived: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(watchdog);
        let activePivot: THREE.Vector3 | null = null;
        if (flight === this.flightGeneration) {
          if (arrived) {
            activePivot = computePivot();
            if (activePivot) {
              updateControlsPivot(this.viewer, activePivot);
              this.onLandmarkArrived?.(wonder, activePivot);
            }
          }
          resetControlsInertia(this.viewer);
          this.setFlying(false, isTouring);
          setControlsEnabled(this.viewer, true);
        }
        resolve(activePivot);
      };

      const targetPivot = computePivot();
      const camPos = (this.viewer.camera as { raw?: THREE.Camera } | undefined)?.raw?.position ?? null;
      const profile = computeFlightProfile(camPos, targetPivot, wonder.flyDuration || 4.5);

      // Timeout fallback: prevents tour stalls if flyToTarget callback is dropped during mobile WebGL throttling or cross-hemisphere hops
      const durationMs = Math.max(1500, profile.duration * 1000);
      const watchdog = setTimeout(() => {
        console.warn(`flyToWonder(${wonder.id}) watchdog triggered after ${durationMs + FLIGHT_WATCHDOG_BUFFER_MS}ms`);
        finish(true);
      }, durationMs + FLIGHT_WATCHDOG_BUFFER_MS);

      try {
        this.viewer.flyToTarget(
          {
            longitude: wonder.longitude,
            latitude: wonder.latitude,
            height: wonder.lookHeight ?? 24,
          },
          {
            offset: {
              heading: wonder.flyHeading,
              pitch: wonder.flyPitch,
              distance: wonder.flyDistance,
            },
            duration: profile.duration,
            maximumHeight: profile.maximumHeight,
            complete: () => finish(true),
            cancel: () => finish(false),
          },
        );
      } catch (err) {
        console.warn(`flyToWonder(${wonder.id}) error:`, err);
        finish(false);
      }
    });
  }
}
