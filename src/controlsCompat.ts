import type * as THREE from "three";
import type tellux from "tellux";
import type { TelluxRawControls } from "./types/global";

function getRawControls(viewer: InstanceType<typeof tellux.Viewer> | null | undefined): TelluxRawControls | undefined {
  if (!viewer) return undefined;
  const ctrl = viewer.controls as unknown as { raw?: TelluxRawControls } & TelluxRawControls;
  return ctrl.raw ?? ctrl;
}

/**
 * Fully reset accumulated camera controller rotation, drag, and globe inertia to prevent camera jumps on flight handoff.
 */
export function resetControlsInertia(viewer: InstanceType<typeof tellux.Viewer> | null | undefined): void {
  const raw = getRawControls(viewer);
  if (!raw) return;
  try {
    raw.rotationInertia?.set(0, 0);
    raw.dragInertia?.set(0, 0, 0);
    raw.globeInertia?.identity();
    if (typeof raw.globeInertiaFactor === "number") raw.globeInertiaFactor = 0;
    if (typeof raw.zoomDelta === "number") raw.zoomDelta = 0;
    if (typeof raw.needsUpdate === "boolean") raw.needsUpdate = false;
    if (typeof raw.actionHeightOffset === "number") raw.actionHeightOffset = 0;
    raw.resetState?.();
  } catch (err) {
    console.debug("resetControlsInertia handled:", err);
  }
}

/**
 * Accurately sync the GlobeControls pivot point to the given 3D world coordinates.
 */
export function updateControlsPivot(
  viewer: InstanceType<typeof tellux.Viewer> | null | undefined,
  pivotPos: THREE.Vector3,
): void {
  const raw = getRawControls(viewer);
  if (!raw) return;
  try {
    if (raw.pivotPoint) {
      raw.pivotPoint.copy(pivotPos);
      raw.pivotMesh?.position.copy(pivotPos);
    }
  } catch (err) {
    console.debug("updateControlsPivot handled:", err);
  }
}

/**
 * Enable or disable the controller and clear residual momentum.
 */
export function setControlsEnabled(
  viewer: InstanceType<typeof tellux.Viewer> | null | undefined,
  enabled: boolean,
): void {
  if (!viewer) return;
  if (!enabled) {
    resetControlsInertia(viewer);
  }
  viewer.controls.enabled = enabled;
}

/**
 * Dynamically adjust camera near/far clip planes and suppress spurious raycast altitude offsets.
 */
export function keepCameraTuned(viewer: InstanceType<typeof tellux.Viewer> | null | undefined): void {
  if (!viewer) return;
  const raw = getRawControls(viewer);
  if (!raw) return;
  try {
    raw.adjustHeight = false;
    if (typeof raw.adjustCamera === "function") {
      raw.adjustCamera(viewer.camera.raw);
    }
  } catch (err) {
    console.debug("keepCameraTuned handled:", err);
  }
}

const patchedBlackscreenViewers = new WeakSet<object>();

/**
 * Suppress redundant post-processing passes that cause black screens on ANGLE/Windows (idempotent to avoid per-frame re-wrapping).
 */
export function suppressBlackscreenEffects(viewer: InstanceType<typeof tellux.Viewer> | null | undefined): void {
  if (!viewer || patchedBlackscreenViewers.has(viewer)) return;
  patchedBlackscreenViewers.add(viewer);
  try {
    const rawRenderer = viewer.renderer.raw as unknown as { setEffects?: (effects: unknown[]) => void };
    if (typeof rawRenderer.setEffects === "function") {
      const orig = rawRenderer.setEffects.bind(rawRenderer);
      rawRenderer.setEffects = () => orig([]);
      orig([]);
    }
    const pp = (viewer as unknown as { postProcessing?: { activeEffects?: unknown[]; applyEffects?: () => void } }).postProcessing;
    if (pp) {
      pp.activeEffects = [];
      pp.applyEffects = () => {
        pp.activeEffects = [];
        rawRenderer.setEffects?.([]);
      };
    }
  } catch (err) {
    console.debug("suppressBlackscreenEffects handled:", err);
  }
}
