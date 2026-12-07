import * as THREE from "three";
import type tellux from "tellux";
import type { Wonder } from "./wonders";
import { setTilesetOrbitMode } from "./tileOptimization";
import { SkyEnvironmentManager } from "./envReflection";

export type SolarPreset = "realtime" | "dawn" | "noon" | "golden" | "night";
export type SolarPhase = "day" | "dawn" | "dusk" | "night";

export interface SolarState {
  hour: number;
  isRealtime: boolean;
  isPlaying: boolean;
  activePreset: SolarPreset | undefined;
  isNight: boolean;
  solarElevationDeg: number;
  phase: SolarPhase;
}

export const SOLAR_PRESET_HOURS: Record<Exclude<SolarPreset, "realtime">, number> = {
  dawn: 6.75,     // Dawn: ~30 min after sunrise, low warm golden rays across the horizon (equinox solar elevation ~ +7.5 deg)
  noon: 12.0,     // Noon: high sun with crisp architectural light and shadow
  golden: 17.75,  // Golden hour: low afternoon sun with warm orange glow and long shadows
  night: 22.5,    // Tranquil night: deep starry sky and calm silhouettes
};

/** Fixed spring equinox date as solar declination reference in non-realtime mode so polar landmarks still show normal day/night lighting */
const EQUINOX_UTC_MS = Date.UTC(2026, 2, 21, 0, 0, 0, 0);

/**
 * Compute true solar elevation angle (degrees) for a given UTC date and lat/lon.
 * Accounts for seasonal solar declination (e.g. Tokyo Dec 16:28 sunset, Arctic polar night),
 * keeping architectural night lighting, aurora effects, and Tellux's astronomical sky strictly in sync.
 */
export function computeSolarElevationDeg(date: Date, latitude: number, longitude: number): number {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1, 0, 0, 0, 0);
  const dayOfYear = (date.getTime() - startOfYear) / 86_400_000 + 1;
  // Solar declination (radians) and Equation of Time (minutes, correcting +/-16 min seasonal solar-time offset)
  const decRad = THREE.MathUtils.degToRad(-23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10)));
  const bRad = ((2 * Math.PI) / 365) * (dayOfYear - 81);
  const eotMinutes = 9.87 * Math.sin(2 * bRad) - 7.53 * Math.cos(bRad) - 1.5 * Math.sin(bRad);
  const latRad = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(latitude, -89.9, 89.9));

  const utcHour = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const localSolarHour = (utcHour + longitude / 15 + eotMinutes / 60 + 48) % 24;
  const hourAngleRad = THREE.MathUtils.degToRad((localSolarHour - 12) * 15);

  const sinElev =
    Math.sin(latRad) * Math.sin(decRad) +
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(hourAngleRad);
  return THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(sinElev, -1, 1)));
}

/**
 * Compute dawn/golden-hour twilight fill weight (0..1):
 * Between -7 deg and +11 deg solar elevation (sunrise, golden hour, civil twilight),
 * Tellux's direct light drops steeply without post-processing atmosphere, so warm orange fill prevents overly dark dusk.
 */
export function computeTwilightFactor(elevDeg: number): number {
  if (!Number.isFinite(elevDeg) || elevDeg <= -7 || elevDeg >= 11) return 0;
  if (elevDeg < 1.5) {
    const t = (elevDeg + 7) / 8.5;
    return t * t * (3 - 2 * t);
  }
  const t = (11 - elevDeg) / 9.5;
  return t * t * (3 - 2 * t);
}

/** Classify lighting phase into day / dawn / dusk twilight / deep night from true solar elevation and local solar time */
/**
 * Compute deep-night cool silver-blue moonlight/starlight weight (0..1):
 * Fades in below +1 deg solar elevation and reaches full strength below -8 deg, giving unlit ruins and highlands crisp nocturnal relief.
 */
export function computeNightFactor(elevDeg: number): number {
  if (!Number.isFinite(elevDeg) || elevDeg >= 1) return 0;
  if (elevDeg <= -8) return 1;
  const t = (1 - elevDeg) / 9;
  return t * t * (3 - 2 * t);
}

export function computeSolarPhase(elevDeg: number, localHour: number): SolarPhase {
  if (!Number.isFinite(elevDeg)) return "day";
  if (elevDeg >= 1.5) return "day";
  if (elevDeg >= -6.0) {
    const wrapped = Number.isFinite(localHour) ? ((localHour % 24) + 24) % 24 : 12;
    return wrapped < 12 ? "dawn" : "dusk";
  }
  return "night";
}

/**
 * Determine whether local night lighting should be active:
 * - When lat/lon and date are provided, use true astronomical solar elevation (< 2.0 deg = dusk/post-sunset);
 * - Otherwise fall back to the equinox heuristic (19:30 to 05:30).
 */
export function isNightHour(hour: number, date?: Date, latitude?: number, longitude?: number): boolean {
  if (date && Number.isFinite(latitude) && Number.isFinite(longitude)) {
    return computeSolarElevationDeg(date, latitude!, longitude!) < -0.2;
  }
  if (!Number.isFinite(hour)) return false;
  const wrapped = ((hour % 24) + 24) % 24;
  return wrapped >= 19.5 || wrapped < 5.5;
}

/** Safely format solar hours as HH:MM (normalizes out-of-range, negative, and NaN values; rounds to nearest minute to avoid 05:59 jitter) */
export function formatSolarHour(hour: number): string {
  if (!Number.isFinite(hour)) return "12:00";
  const wrapped = ((hour % 24) + 24) % 24;
  const totalMinutes = Math.round(wrapped * 60) % 1440;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export class SolarController {
  private viewer: InstanceType<typeof tellux.Viewer>;
  private currentWonder: Wonder | null = null;
  private isTimelapseRunning = false;
  private isRealtime = true;
  private activePreset: SolarPreset | undefined = "realtime";
  private lockedLocalHour = 12.0;
  private onTimeChanged?: (hour: number, isRealtime: boolean) => void;
  private onStateChange?: (state: SolarState) => void;
  private readonly handleClockTick: () => void;
  private twilightFillLight: THREE.HemisphereLight | null = null;
  private nightSkyLight: THREE.HemisphereLight | null = null;
  private lunarKeyLight: THREE.DirectionalLight | null = null;
  private lunarRimLight: THREE.DirectionalLight | null = null;
  private skyEnvManager: SkyEnvironmentManager | null = null;

  constructor(
    viewer: InstanceType<typeof tellux.Viewer>,
    onTimeChanged?: (hour: number, isRealtime: boolean) => void,
    onStateChange?: (state: SolarState) => void,
  ) {
    this.viewer = viewer;
    this.onTimeChanged = onTimeChanged;
    this.onStateChange = onStateChange;

    // Attach balanced twilight fill + deep-night cool silver-blue moonlight/starlight rig (avoids orange-tinted dusk and gives dark ruins moonlight relief)
    const rawScene = (viewer.scene as unknown as { raw?: THREE.Scene } | undefined)?.raw;
    if (rawScene && typeof rawScene.add === "function") {
      this.twilightFillLight = new THREE.HemisphereLight(0xffcfa3, 0x2f4668, 0);
      this.twilightFillLight.name = "SolarTwilightFillLight";
      rawScene.add(this.twilightFillLight);

      this.nightSkyLight = new THREE.HemisphereLight(0x476ea8, 0x0c1322, 0);
      this.nightSkyLight.name = "LunarNightSkyLight";
      rawScene.add(this.nightSkyLight);

      this.lunarKeyLight = new THREE.DirectionalLight(0xa6c8ff, 0);
      this.lunarKeyLight.name = "LunarKeyDirectionalLight";
      this.lunarKeyLight.position.set(1, 0.85, 0.65);
      rawScene.add(this.lunarKeyLight);

      this.lunarRimLight = new THREE.DirectionalLight(0x688ec9, 0);
      this.lunarRimLight.name = "StarlightRimDirectionalLight";
      this.lunarRimLight.position.set(-1, 0.45, -0.8);
      rawScene.add(this.lunarRimLight);
      const rawRenderer = (viewer.renderer as unknown as { raw?: THREE.WebGLRenderer } | undefined)?.raw;
      if (rawRenderer) {
        this.skyEnvManager = new SkyEnvironmentManager(rawRenderer, rawScene);
      }
    }

    // Default to real-time solar lighting reflecting live day/night conditions worldwide
    this.setRealtime();

    // Listen to clock ticks to sync slider, preset, night state, and time readout during timelapse or realtime tracking
    this.handleClockTick = () => {
      if (this.isTimelapseRunning || this.isRealtime) {
        this.emitUpdate(this.getLocalSolarHour());
      }
    };
    this.viewer.clock.on("tick", this.handleClockTick);
  }

  private computeCurrentElevationDeg(): number {
    if (this.currentWonder) {
      return computeSolarElevationDeg(
        this.viewer.clock.currentTime,
        this.currentWonder.latitude,
        this.currentWonder.longitude,
      );
    }
    return 45;
  }

  private computeCurrentIsNight(hour: number): boolean {
    if (this.currentWonder) {
      return isNightHour(
        hour,
        this.viewer.clock.currentTime,
        this.currentWonder.latitude,
        this.currentWonder.longitude,
      );
    }
    return isNightHour(hour);
  }

  /**
   * Compute the target landmark's exact zenith normal `up` in ECEF world space (preferring Tellux cartographicToMatrix4,
   * never relying on the stale pre-flight camPos, fixing cross-hemisphere/preset moonlight misalignment).
   */
  private computeWonderZenithUp(): THREE.Vector3 | null {
    if (this.currentWonder) {
      if (typeof this.viewer.cartographicToMatrix4 === "function") {
        try {
          const surfaceMat = new THREE.Matrix4();
          this.viewer.cartographicToMatrix4(
            [this.currentWonder.longitude, this.currentWonder.latitude, 0],
            {},
            surfaceMat,
          );
          const pos = new THREE.Vector3().setFromMatrixPosition(surfaceMat);
          if (pos.lengthSq() > 1) return pos.normalize();
        } catch {
          // Fall back to standard spherical normal
        }
      }
      const lat = THREE.MathUtils.degToRad(this.currentWonder.latitude);
      const lon = THREE.MathUtils.degToRad(this.currentWonder.longitude);
      return new THREE.Vector3(
        Math.cos(lat) * Math.cos(lon),
        Math.cos(lat) * Math.sin(lon),
        Math.sin(lat),
      ).normalize();
    }
    const camPos = (this.viewer.camera as unknown as { raw?: THREE.Camera })?.raw?.position;
    if (camPos && camPos.lengthSq() > 1) return camPos.clone().normalize();
    return null;
  }

  private applyTwilightLighting(elevDeg: number) {
    const twilight = this.currentWonder ? computeTwilightFactor(elevDeg) : 0;
    const nightF = this.currentWonder ? computeNightFactor(elevDeg) : 0;
    const up = this.computeWonderZenithUp();

    if (this.twilightFillLight) {
      this.twilightFillLight.intensity = twilight * 0.42;
      if (up) this.twilightFillLight.position.copy(up);
    }
    if (this.nightSkyLight) {
      this.nightSkyLight.intensity = nightF * 0.34;
      // Align night hemisphere light zenith strictly to the landmark's surface normal (fixes inverted sky/ground lighting in Southern Hemisphere)
      if (up) this.nightSkyLight.position.copy(up);
    }
    if (up) {
      const ref = Math.abs(up.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const east = new THREE.Vector3().crossVectors(ref, up).normalize();
      const north = new THREE.Vector3().crossVectors(up, east).normalize();
      if (this.lunarKeyLight) {
        // Cool silver-blue moonlight key light: ~43 deg high-side NE angle for crisp silver rims and dimensional shadows
        this.lunarKeyLight.intensity = nightF * 0.88;
        this.lunarKeyLight.position
          .copy(up)
          .multiplyScalar(0.68)
          .addScaledVector(east, 0.56)
          .addScaledVector(north, 0.48)
          .normalize()
          .multiplyScalar(1e7);
      }
      if (this.lunarRimLight) {
        // Opposite low-angle cool blue starlight rim fill: softly outlines shadow sides so unlit monuments aren't pitch black
        this.lunarRimLight.intensity = nightF * 0.28;
        this.lunarRimLight.position
          .copy(up)
          .multiplyScalar(0.45)
          .addScaledVector(east, -0.68)
          .addScaledVector(north, -0.58)
          .normalize()
          .multiplyScalar(1e7);
      }
    } else {
      if (this.lunarKeyLight) this.lunarKeyLight.intensity = nightF * 0.88;
      if (this.lunarRimLight) this.lunarRimLight.intensity = nightF * 0.28;
    }

    const fallback = (
      this.viewer.scene as unknown as {
        atmosphere?: { fallbackAmbientLight?: { intensity: number } };
      } | undefined
    )?.atmosphere?.fallbackAmbientLight;
    if (fallback && typeof fallback.intensity === "number") {
      // Keep a restrained 0.08 ambient floor at deep night so key moonlight and starlight rim drive tonal depth
      fallback.intensity = Math.max(0.08, 0.35 - nightF * 0.27 + twilight * 0.14);
    }
  }

  private emitUpdate(hour = this.getLocalSolarHour()) {
    const safeHour = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : 12;
    if (this.isTimelapseRunning) {
      this.lockedLocalHour = safeHour;
    }
    const elevDeg = this.computeCurrentElevationDeg();
    const phase = this.currentWonder ? computeSolarPhase(elevDeg, safeHour) : "day";
    this.applyTwilightLighting(elevDeg);
    this.skyEnvManager?.setPhase(phase);
    this.onTimeChanged?.(safeHour, this.isRealtime);
    this.onStateChange?.({
      hour: safeHour,
      isRealtime: this.isRealtime,
      isPlaying: this.isTimelapseRunning,
      activePreset: this.activePreset,
      isNight: this.computeCurrentIsNight(safeHour),
      solarElevationDeg: elevDeg,
      phase,
    });
  }

  public getState(): SolarState {
    const hour = this.getLocalSolarHour();
    const elevDeg = this.computeCurrentElevationDeg();
    return {
      hour,
      isRealtime: this.isRealtime,
      isPlaying: this.isTimelapseRunning,
      activePreset: this.activePreset,
      isNight: this.computeCurrentIsNight(hour),
      solarElevationDeg: elevDeg,
      phase: this.currentWonder ? computeSolarPhase(elevDeg, hour) : "day",
    };
  }

  public setWonder(wonder: Wonder | null, overridePreset?: SolarPreset) {
    this.currentWonder = wonder;
    if (this.skyEnvManager) {
      if (wonder && typeof this.viewer.cartographicToMatrix4 === "function") {
        try {
          const surfaceMat = new THREE.Matrix4();
          this.viewer.cartographicToMatrix4([wonder.longitude, wonder.latitude, 0], {}, surfaceMat);
          this.skyEnvManager.setSurfaceAlignment(surfaceMat);
        } catch {
          this.skyEnvManager.setSurfaceAlignment(null);
        }
      } else {
        this.skyEnvManager.setSurfaceAlignment(null);
      }
    }
    if (overridePreset) {
      this.setPreset(overridePreset);
      return;
    }
    // Preserve the user's selected time mode (realtime / preset / custom slider hour) instead of resetting to noon on landmark switch
    if (this.isRealtime) {
      this.setRealtime();
    } else if (this.activePreset && this.activePreset !== "realtime") {
      this.setPreset(this.activePreset);
    } else {
      this.setLocalSolarHourInternal(this.lockedLocalHour, undefined);
    }
  }

  public setRealtime() {
    this.stopTimelapseInternal();
    this.isRealtime = true;
    this.activePreset = "realtime";
    this.viewer.clock.currentTime = new Date();
    this.viewer.clock.multiplier = 1;
    this.viewer.clock.shouldAnimate = true;
    this.emitUpdate(this.getLocalSolarHour());
  }

  public setPreset(preset: SolarPreset) {
    if (preset === "realtime") {
      this.setRealtime();
      return;
    }
    const hour = SOLAR_PRESET_HOURS[preset];
    this.setLocalSolarHourInternal(hour, preset);
  }

  public setLocalSolarHour(localHour: number) {
    this.setLocalSolarHourInternal(localHour, undefined);
  }

  private setLocalSolarHourInternal(localHour: number, preset: SolarPreset | undefined) {
    if (!Number.isFinite(localHour)) return;
    const clampedLocal = ((localHour % 24) + 24) % 24;
    this.lockedLocalHour = clampedLocal;
    this.isRealtime = false;
    this.stopTimelapseInternal();
    this.activePreset = preset;

    const date = new Date(EQUINOX_UTC_MS);
    const lon = this.currentWonder?.longitude ?? 0;
    // Longitude time offset: 15 deg per hour
    const offsetHours = lon / 15.0;
    const utcHour = (clampedLocal - offsetHours + 48) % 24;

    const totalUtcMinutes = Math.round(utcHour * 60) % 1440;
    const hourPart = Math.floor(totalUtcMinutes / 60);
    const minPart = totalUtcMinutes % 60;
    date.setUTCHours(hourPart, minPart, 0, 0);

    this.viewer.clock.currentTime = date;
    this.viewer.clock.multiplier = 1;
    this.viewer.clock.shouldAnimate = false;

    this.emitUpdate(clampedLocal);
  }

  public getLocalSolarHour(): number {
    const date = this.viewer.clock.currentTime;
    const lon = this.currentWonder?.longitude ?? 0;
    const offsetHours = lon / 15.0;
    const utcHour = date.getUTCHours() + date.getUTCMinutes() / 60.0 + date.getUTCSeconds() / 3600.0;
    return (utcHour + offsetHours + 48) % 24;
  }

  public toggleTimelapse(): boolean {
    this.isTimelapseRunning = !this.isTimelapseRunning;
    if (this.isTimelapseRunning) {
      this.isRealtime = false;
      this.activePreset = undefined;
      this.viewer.clock.multiplier = 1800; // 1s = 30 min, full 24h cycle in 48s
      this.viewer.clock.shouldAnimate = true;
    } else {
      this.viewer.clock.shouldAnimate = false;
      this.viewer.clock.multiplier = 1;
    }
    this.emitUpdate(this.getLocalSolarHour());
    return this.isTimelapseRunning;
  }

  private stopTimelapseInternal(): boolean {
    if (this.isTimelapseRunning) {
      this.isTimelapseRunning = false;
      this.viewer.clock.shouldAnimate = this.isRealtime;
      this.viewer.clock.multiplier = 1;
      return true;
    }
    return false;
  }

  public stopTimelapse() {
    if (this.stopTimelapseInternal()) {
      this.emitUpdate(this.getLocalSolarHour());
    }
  }

  public get isPlaying(): boolean {
    return this.isTimelapseRunning;
  }

  public get isLive(): boolean {
    return this.isRealtime;
  }

  public dispose(): void {
    const clk = this.viewer.clock as unknown as {
      off?: (event: string, listener: () => void) => void;
    };
    clk.off?.("tick", this.handleClockTick);
    if (this.skyEnvManager) {
      this.skyEnvManager.dispose();
      this.skyEnvManager = null;
    }
    if (this.twilightFillLight) {
      this.twilightFillLight.parent?.remove(this.twilightFillLight);
      this.twilightFillLight.dispose();
      this.twilightFillLight = null;
    }
    this.stopTimelapseInternal();
  }
}

export class DroneOrbitController {
  private viewer: InstanceType<typeof tellux.Viewer>;
  private isOrbitingState = false;
  private currentWonder: Wonder | null = null;
  private pivotPos: THREE.Vector3 = new THREE.Vector3();
  private speedDegPerSec = 8.0; // Cinematic aerial orbit speed (~45s per full revolution, smooth and comfortable)
  private onStateChange?: (isOrbiting: boolean) => void;
  private _smoothedDt = 0.016;

  private _up = new THREE.Vector3();
  private _quat = new THREE.Quaternion();
  private _rotMat = new THREE.Matrix4();
  private _mQuat = new THREE.Matrix4();
  private _mTrans = new THREE.Matrix4();
  private _scale = new THREE.Vector3();

  constructor(
    viewer: InstanceType<typeof tellux.Viewer>,
    onStateChange?: (isOrbiting: boolean) => void,
  ) {
    this.viewer = viewer;
    this.onStateChange = onStateChange;

    // Immediately yield control and exit aerial orbit upon manual canvas interaction (pointer down, wheel, or touch)
    const dom = (viewer as any).domElement ?? viewer.renderer?.raw?.domElement;
    if (dom && typeof dom.addEventListener === "function") {
      const handleUserGesture = () => {
        if (this.isOrbitingState) {
          this.stop();
        }
      };
      dom.addEventListener("pointerdown", handleUserGesture, { capture: true });
      dom.addEventListener("wheel", handleUserGesture, { passive: true, capture: true });
      dom.addEventListener("touchstart", handleUserGesture, { passive: true, capture: true });
    }
  }

  public start(wonder: Wonder, pivot: THREE.Vector3) {
    this.currentWonder = wonder;
    this.pivotPos.copy(pivot);
    this.isOrbitingState = true;
    this._smoothedDt = 0.016;
    setTilesetOrbitMode(this.viewer, true);
    this.syncPivot();
    this.ensureSafeAerialElevation(wonder);
    this.onStateChange?.(true);
    // Take over camera matrix updates so native Tellux inertia doesn't drag the camera down toward the water
    if (this.viewer.controls) {
      this.viewer.controls.enabled = false;
    }
  }

  private ensureSafeAerialElevation(wonder: Wonder) {
    const camera = this.viewer.camera?.raw;
    if (!camera) return;
    const rawControls = (this.viewer.controls as unknown as {
      raw?: { getUpDirection?: (pt: THREE.Vector3, target: THREE.Vector3) => void };
      getUpDirection?: (pt: THREE.Vector3, target: THREE.Vector3) => void;
    });
    const ctrl = rawControls?.raw ?? rawControls;
    if (typeof ctrl?.getUpDirection === "function") {
      ctrl.getUpDirection(this.pivotPos, this._up);
    } else {
      this._up.copy(this.pivotPos).normalize();
    }

    const offset = new THREE.Vector3().subVectors(camera.position, this.pivotPos);
    const dist = offset.length();
    if (dist < 1) return;

    const currentElevRad = Math.asin(THREE.MathUtils.clamp(offset.dot(this._up) / dist, -1, 1));
    const minElevDeg = Math.max(16, Math.min(28, Math.abs(wonder.flyPitch ?? 20)));
    const minElevRad = THREE.MathUtils.degToRad(minElevDeg);

    if (currentElevRad < minElevRad) {
      const horiz = offset.clone().addScaledVector(this._up, -offset.dot(this._up));
      if (horiz.lengthSq() > 1e-4) {
        horiz.normalize();
      } else {
        horiz.set(1, 0, 0).addScaledVector(this._up, -this._up.x).normalize();
      }
      const safeDist = Math.max(dist, (wonder.flyDistance ?? 150) * 0.85);
      camera.position
        .copy(this.pivotPos)
        .addScaledVector(horiz, Math.cos(minElevRad) * safeDist)
        .addScaledVector(this._up, Math.sin(minElevRad) * safeDist);

      const look = new THREE.Vector3().subVectors(this.pivotPos, camera.position).normalize();
      const right = new THREE.Vector3().crossVectors(look, this._up).normalize();
      const upCam = new THREE.Vector3().crossVectors(right, look).normalize();
      const back = look.clone().negate();
      camera.matrix.makeBasis(right, upCam, back);
      camera.matrix.setPosition(camera.position);
      camera.quaternion.setFromRotationMatrix(camera.matrix);
      camera.updateMatrixWorld(true);
    }
  }

  public stop() {
    if (this.isOrbitingState) {
      this.isOrbitingState = false;
      setTilesetOrbitMode(this.viewer, false);
      if (this.viewer.controls) {
        this.viewer.controls.enabled = true;
      }
      this.onStateChange?.(false);
    }
  }

  public toggle(wonder: Wonder | null, pivot: THREE.Vector3 | null): boolean {
    if (this.isOrbitingState) {
      this.stop();
      return false;
    }
    if (wonder && pivot) {
      this.start(wonder, pivot);
      return true;
    }
    return false;
  }

  public get isOrbiting(): boolean {
    return this.isOrbitingState;
  }

  private syncPivot() {
    try {
      const rawControls = (this.viewer.controls as unknown as {
        raw?: { pivotPoint?: THREE.Vector3; pivotMesh?: THREE.Object3D };
        pivotPoint?: THREE.Vector3;
        pivotMesh?: THREE.Object3D;
      });
      const ctrl = rawControls.raw ?? rawControls;
      if (ctrl?.pivotPoint) {
        ctrl.pivotPoint.copy(this.pivotPos);
        ctrl.pivotMesh?.position.copy(this.pivotPos);
      }
    } catch {
      // Ignore non-fatal sync exceptions
    }
  }

  public update(deltaTime: number) {
    if (!this.isOrbitingState || !this.currentWonder) return;

    const camera = this.viewer.camera.raw;
    // Dynamic EMA smoothing: filters occasional GC or texture-upload hitches and caps max step to prevent sudden camera jumps
    const clampedDelta = Math.min(deltaTime, 0.04);
    this._smoothedDt = this._smoothedDt * 0.82 + clampedDelta * 0.18;
    const deltaAngleRad = THREE.MathUtils.degToRad(this.speedDegPerSec * this._smoothedDt);

    const rawControls = (this.viewer.controls as unknown as {
      raw?: {
        _applyRotation?: (x: number, y: number, pivotPoint: THREE.Vector3) => void;
        getUpDirection?: (point: THREE.Vector3, target: THREE.Vector3) => void;
        rotationSpeed?: number;
        pivotPoint?: THREE.Vector3;
        rotationInertia?: THREE.Vector2;
        dragInertia?: THREE.Vector3;
        globeInertia?: THREE.Matrix4;
      };
      _applyRotation?: (x: number, y: number, pivotPoint: THREE.Vector3) => void;
      getUpDirection?: (point: THREE.Vector3, target: THREE.Vector3) => void;
      rotationSpeed?: number;
      pivotPoint?: THREE.Vector3;
      rotationInertia?: THREE.Vector2;
      dragInertia?: THREE.Vector3;
      globeInertia?: THREE.Matrix4;
    });
    const ctrl = rawControls.raw ?? rawControls;

    // Rotate the camera strictly via a spatial quaternion around the local ellipsoid normal so native controls never dip toward the surface
    if (typeof ctrl?.getUpDirection === "function") {
      ctrl.getUpDirection(this.pivotPos, this._up);
    } else {
      this._up.copy(this.pivotPos).normalize();
    }

    this._quat.setFromAxisAngle(this._up, deltaAngleRad);

    this._rotMat.makeTranslation(-this.pivotPos.x, -this.pivotPos.y, -this.pivotPos.z);
    this._mQuat.makeRotationFromQuaternion(this._quat);
    this._rotMat.premultiply(this._mQuat);
    this._mTrans.makeTranslation(this.pivotPos.x, this.pivotPos.y, this.pivotPos.z);
    this._rotMat.premultiply(this._mTrans);

    camera.matrixWorld.premultiply(this._rotMat);
    camera.matrixWorld.decompose(camera.position, camera.quaternion, this._scale);
    camera.updateMatrixWorld(true);

    // Sync controller pivot and clear conflicting inertia for a seamless handoff whenever the user takes over
    if (ctrl) {
      if (ctrl.pivotPoint) {
        ctrl.pivotPoint.copy(this.pivotPos);
      }
      ctrl.rotationInertia?.set(0, 0);
      ctrl.dragInertia?.set(0, 0, 0);
      ctrl.globeInertia?.identity();
    }
  }
}
