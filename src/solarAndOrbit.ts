import * as THREE from "three";
import type tellux from "tellux";
import type { Wonder } from "./wonders";
import { setTilesetOrbitMode } from "./tileOptimization";

export type SolarPreset = "realtime" | "dawn" | "noon" | "golden" | "night";

export interface SolarState {
  hour: number;
  isRealtime: boolean;
  isPlaying: boolean;
  activePreset: SolarPreset | undefined;
  isNight: boolean;
}

export const SOLAR_PRESET_HOURS: Record<Exclude<SolarPreset, "realtime">, number> = {
  dawn: 6.75,     // 晨曦：日出后约半小时，低角度暖金晨光横扫地平线（春分太阳高度角约 +7.5°）
  noon: 12.0,     // 正午：阳光当空，建筑明暗分明
  golden: 17.75,  // 黄金时刻：斜阳夕照，暖橙与长影
  night: 22.5,    // 静谧夜景：深邃星空与宁静轮廓
};

/** 固定春分日作为非实时模式的太阳赤纬基准，保障南北高纬极地地标也能正常呈现昼夜光影 */
const EQUINOX_UTC_MS = Date.UTC(2026, 2, 21, 0, 0, 0, 0);

/**
 * 计算指定 UTC 日期与经纬度下的真实太阳高度角（度）。
 * 综合考虑全年太阳赤纬（冬夏昼夜长短差异，如东京 12 月 16:28 日落、北极冬季极夜），
 * 使建筑夜景灯光、极光特效与 Tellux 真实天文天空保持严格一致。
 */
export function computeSolarElevationDeg(date: Date, latitude: number, longitude: number): number {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1, 0, 0, 0, 0);
  const dayOfYear = (date.getTime() - startOfYear) / 86_400_000 + 1;
  // 太阳赤纬角（弧度）
  const decRad = THREE.MathUtils.degToRad(-23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10)));
  const latRad = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(latitude, -89.9, 89.9));

  const utcHour = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const localSolarHour = (utcHour + longitude / 15 + 48) % 24;
  const hourAngleRad = THREE.MathUtils.degToRad((localSolarHour - 12) * 15);

  const sinElev =
    Math.sin(latRad) * Math.sin(decRad) +
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(hourAngleRad);
  return THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(sinElev, -1, 1)));
}

/**
 * 判定当地是否进入夜间照明状态：
 * - 若传入经纬度与日期，按真实天文太阳高度角（< 1.5° 即民用暮光/日落后）精确判定；
 * - 否则回退至春分经验阈值 (19:30 ~ 次日 05:30)。
 */
export function isNightHour(hour: number, date?: Date, latitude?: number, longitude?: number): boolean {
  if (date && Number.isFinite(latitude) && Number.isFinite(longitude)) {
    return computeSolarElevationDeg(date, latitude!, longitude!) < 1.5;
  }
  if (!Number.isFinite(hour)) return false;
  const wrapped = ((hour % 24) + 24) % 24;
  return wrapped >= 19.5 || wrapped < 5.5;
}

/** 将太阳小时安全格式化为 HH:MM（自动规整越界、负数与 NaN，按分钟四舍五入避免 05:59 回跳） */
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

  constructor(
    viewer: InstanceType<typeof tellux.Viewer>,
    onTimeChanged?: (hour: number, isRealtime: boolean) => void,
    onStateChange?: (state: SolarState) => void,
  ) {
    this.viewer = viewer;
    this.onTimeChanged = onTimeChanged;
    this.onStateChange = onStateChange;

    // 默认开启现实实时光影，真实映射全球各地当前昼夜晨昏
    this.setRealtime();

    // 监听时钟 tick，若处于延时摄影或实时追踪状态，同步更新滑块、预设、夜景状态与时间显示
    this.handleClockTick = () => {
      if (this.isTimelapseRunning || this.isRealtime) {
        this.emitUpdate(this.getLocalSolarHour());
      }
    };
    this.viewer.clock.on("tick", this.handleClockTick);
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

  private emitUpdate(hour = this.getLocalSolarHour()) {
    const safeHour = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : 12;
    if (this.isTimelapseRunning) {
      this.lockedLocalHour = safeHour;
    }
    this.onTimeChanged?.(safeHour, this.isRealtime);
    this.onStateChange?.({
      hour: safeHour,
      isRealtime: this.isRealtime,
      isPlaying: this.isTimelapseRunning,
      activePreset: this.activePreset,
      isNight: this.computeCurrentIsNight(safeHour),
    });
  }

  public getState(): SolarState {
    const hour = this.getLocalSolarHour();
    return {
      hour,
      isRealtime: this.isRealtime,
      isPlaying: this.isTimelapseRunning,
      activePreset: this.activePreset,
      isNight: this.computeCurrentIsNight(hour),
    };
  }

  public setWonder(wonder: Wonder | null, overridePreset?: SolarPreset) {
    this.currentWonder = wonder;
    if (overridePreset) {
      this.setPreset(overridePreset);
      return;
    }
    // 保持用户已选时间状态（实时 / 预设 / 自定义滑块小时），切地标不再强行重置回正午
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
    // 经度与时差：经度每 15° 为 1 小时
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
      this.viewer.clock.multiplier = 1800; // 1秒 = 30分钟，48秒完成一日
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
    this.stopTimelapseInternal();
  }
}

export class DroneOrbitController {
  private viewer: InstanceType<typeof tellux.Viewer>;
  private isOrbitingState = false;
  private currentWonder: Wonder | null = null;
  private pivotPos: THREE.Vector3 = new THREE.Vector3();
  private speedDegPerSec = 8.0; // 黄金电影级航拍速率（一圈约 45 秒，流畅舒适）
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

    // 当用户在画布上手动交互（指针按下、滚轮滑动、移动端触控）时，即刻平滑交出控制权并退出航拍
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
    // 接管相机矩阵更新，避免 Tellux 原生控制器惯性把机位拉低贴近水面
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
      // 忽略非致命同步异常
    }
  }

  public update(deltaTime: number) {
    if (!this.isOrbitingState || !this.currentWonder) return;

    const camera = this.viewer.camera.raw;
    // 动态滤波平滑（EMA filter）：过滤偶发 GC 或单帧纹理上传卡顿，限制最大步长杜绝镜头突兀“瞬移”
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

    // 始终通过严格空间四元数沿当地椭球表面法线旋转相机，彻底避免原生控制器压低机位贴水面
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

    // 同步刷新控制器锚点并清空冲突惯性，确保用户随时接管时画面丝滑无跳跃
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
