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

      // 超时保底：防止移动端 WebGL 降频或跨半球大跳转时 flyToTarget 回调丢失导致巡礼永久卡死
      const durationMs = Math.max(1500, (wonder.flyDuration || 4.5) * 1000);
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
            duration: wonder.flyDuration,
            maximumHeight: 8_500_000,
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
