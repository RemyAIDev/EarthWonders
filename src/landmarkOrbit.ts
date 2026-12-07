import * as THREE from "three";
import type tellux from "tellux";
import { resetControlsInertia } from "./controlsCompat";
import type { Wonder } from "./wonders";

export type ViewPreset = "golden" | "topdown" | "eyelevel";

export interface LandmarkOrbitConfig {
  viewer: InstanceType<typeof tellux.Viewer>;
  container: HTMLElement;
  onViewChange?: (heading: number, pitch: number, distance: number) => void;
  onResetRequested?: () => void;
  onSpaceAlignNorth?: () => void;
}

export class LandmarkOrbitManager {
  private viewer: InstanceType<typeof tellux.Viewer>;
  private container: HTMLElement;
  private onViewChange?: (heading: number, pitch: number, distance: number) => void;
  private onResetRequested?: () => void;
  private onSpaceAlignNorth?: () => void;

  private currentWonder: Wonder | null = null;
  private pivotPos = new THREE.Vector3();
  private originalPivot = new THREE.Vector3();

  // Local coordinate basis vectors (local ellipsoid tangent plane ENU)
  private _up = new THREE.Vector3();
  private _north = new THREE.Vector3();
  private _east = new THREE.Vector3();

  // Current and target pose state
  private currentDist = 150;
  private targetDist = 150;
  private currentHeading = 0; // Degrees (0 = North, 90 = East, 180 = South, 270 = West)
  private targetHeading = 0;
  private currentPitch = -15; // Degrees (top-down typically -10 to -85)
  private targetPitch = -15;

  private minDistance = 20;
  private maxDistance = 1500;
  private minPitch = -88; // Straight top-down nadir
  private maxPitch = 5; // Slight upward tilt without clipping underground

  private isActiveState = false;
  private isPointerDown = false;
  private activePointerId: number | null = null;
  private activePointers = new Map<number, { x: number; y: number }>();
  private pointerButton = 0;
  private lastPointerPos = { x: 0, y: 0 };
  private initialPinchDist = 0;
  private initialPinchZoom = 150;

  // Scratch vectors
  private _camPos = new THREE.Vector3();
  private _dir = new THREE.Vector3();
  private _horiz = new THREE.Vector3();
  private _right = new THREE.Vector3();
  private _upCam = new THREE.Vector3();
  private _look = new THREE.Vector3();
  private _tempVec = new THREE.Vector3();

  // UI element references
  private uiRoot: HTMLElement | null = null;
  private compassDial: HTMLElement | null = null;
  private distLabel: HTMLElement | null = null;
  private presetButtons: Record<ViewPreset, HTMLElement | null> = {
    golden: null,
    topdown: null,
    eyelevel: null,
  };

  private _spaceNorth = new THREE.Vector3(0, 0, 6378137);
  private _spaceCenter = new THREE.Vector3(0, 0, 0);
  private _projNorth = new THREE.Vector3();
  private _projCenter = new THREE.Vector3();
  private abortCtrl: AbortController | null =
    typeof AbortController !== "undefined" ? new AbortController() : null;

  constructor(config: LandmarkOrbitConfig) {
    this.viewer = config.viewer;
    this.container = config.container;
    this.onViewChange = config.onViewChange;
    this.onResetRequested = config.onResetRequested;
    this.onSpaceAlignNorth = config.onSpaceAlignNorth;

    this.bindDOMEvents();
    this.createUI();
  }

  public get isActive(): boolean {
    return this.isActiveState;
  }

  public get heading(): number {
    return ((this.currentHeading % 360) + 360) % 360;
  }

  private setShortestTargetHeading(targetDeg: number): void {
    const delta = ((((targetDeg - this.currentHeading) % 360) + 540) % 360) - 180;
    this.targetHeading = this.currentHeading + delta;
  }

  public get pitch(): number {
    return this.currentPitch;
  }

  public get distance(): number {
    return this.currentDist;
  }

  /**
   * Activate landmark inspection mode and lock onto the structure's centroid.
   */
  public activate(wonder: Wonder, pivot: THREE.Vector3): void {
    this.currentWonder = wonder;
    this.pivotPos.copy(pivot);
    this.originalPivot.copy(pivot);

    // Compute local basis vectors (Up, North, East)
    this.computeLocalBasis(pivot);

    // Back-solve current heading, pitch, and distance from the actual camera position
    const camera = this.viewer.camera.raw;
    this._camPos.copy(camera.position);
    this._dir.subVectors(this._camPos, this.pivotPos);
    const dist = this._dir.length();

    this.minDistance = Math.max(15, (wonder.flyDistance ?? 150) * 0.15);
    this.maxDistance = Math.min(2500, (wonder.flyDistance ?? 150) * 5.0);

    this.currentDist = THREE.MathUtils.clamp(dist, this.minDistance, this.maxDistance);
    this.targetDist = this.currentDist;

    // Back-solve pitch (elevation)
    const sinElev = THREE.MathUtils.clamp(this._dir.dot(this._up) / (dist || 1), -1, 1);
    const elevRad = Math.asin(sinElev);
    this.currentPitch = THREE.MathUtils.clamp(-THREE.MathUtils.radToDeg(elevRad), this.minPitch, this.maxPitch);
    this.targetPitch = this.currentPitch;

    // Back-solve heading
    this._horiz.copy(this._dir).addScaledVector(this._up, -this._dir.dot(this._up));
    if (this._horiz.lengthSq() > 1e-4) {
      this._horiz.normalize();
      const cosH = -this._horiz.dot(this._north);
      const sinH = -this._horiz.dot(this._east);
      let hDeg = THREE.MathUtils.radToDeg(Math.atan2(sinH, cosH));
      if (hDeg < 0) hDeg += 360;
      this.currentHeading = hDeg;
    } else {
      this.currentHeading = wonder.flyHeading ?? 0;
    }
    this.targetHeading = this.currentHeading;

    // Temporarily take over from native Tellux controls
    this.viewer.controls.enabled = false;
    resetControlsInertia(this.viewer);

    this.isActiveState = true;
    if (this.uiRoot) {
      this.uiRoot.classList.remove("hidden");
      this.uiRoot.classList.add("visible");
    }
    if (typeof document !== "undefined") {
      const dockPresets = document.getElementById("dock-camera-presets");
      const dockDivider = document.getElementById("dock-camera-divider");
      dockPresets?.classList.remove("hidden");
      dockDivider?.classList.remove("hidden");
    }

    this.updatePresetActiveState("golden");
  }

  /**
   * Exit landmark mode and smoothly hand control back to the global globe controller.
   */
  public deactivate(): void {
    if (!this.isActiveState) return;
    this.isActiveState = false;
    this.currentWonder = null;
    this.activePointers.clear();
    this.isPointerDown = false;

    if (this.uiRoot) {
      // Keep the compass visible in global space roaming view
      this.uiRoot.classList.remove("hidden");
      this.uiRoot.classList.add("visible");
    }
    if (typeof document !== "undefined") {
      const dockPresets = document.getElementById("dock-camera-presets");
      const dockDivider = document.getElementById("dock-camera-divider");
      dockPresets?.classList.add("hidden");
      dockDivider?.classList.add("hidden");
    }

    // Hand control back to native Tellux controls
    this.viewer.controls.enabled = true;
    resetControlsInertia(this.viewer);
  }

  /**
   * Compute the local tangent-space basis (ENU: East-North-Up) on the Earth ellipsoid at the given point.
   */
  private computeLocalBasis(point: THREE.Vector3): void {
    // Surface normal (Up)
    const rawControls = (this.viewer.controls as unknown as { raw?: { getUpDirection?: (pt: THREE.Vector3, res: THREE.Vector3) => void } })?.raw
      ?? (this.viewer.controls as unknown as { getUpDirection?: (pt: THREE.Vector3, res: THREE.Vector3) => void });

    if (typeof rawControls?.getUpDirection === "function") {
      rawControls.getUpDirection(point, this._up);
    } else {
      this._up.copy(point).normalize();
    }

    // Earth's rotation axis is world (0, 0, 1) [WGS84 Z-axis]
    const earthPolarAxis = new THREE.Vector3(0, 0, 1);
    // Use an alternate reference axis near the poles
    if (Math.abs(this._up.dot(earthPolarAxis)) > 0.999) {
      earthPolarAxis.set(0, 1, 0);
    }

    // North tangent vector: project the polar axis onto the local tangent plane
    this._north.copy(earthPolarAxis).addScaledVector(this._up, -earthPolarAxis.dot(this._up)).normalize();

    // East tangent vector: East = North x Up
    this._east.crossVectors(this._north, this._up).normalize();
  }

  /**
   * Quick camera composition preset switch.
   */
  public setPreset(preset: ViewPreset): void {
    if (!this.currentWonder) return;

    if (preset === "golden") {
      this.setShortestTargetHeading(this.currentWonder.flyHeading ?? this.currentHeading);
      this.targetPitch = this.currentWonder.flyPitch ?? -16;
      this.targetDist = this.currentWonder.flyDistance ?? 150;
      this.pivotPos.copy(this.originalPivot);
    } else if (preset === "topdown") {
      this.targetPitch = -88; // Straight top-down view
      this.targetDist = (this.currentWonder.flyDistance ?? 150) * 1.35;
    } else if (preset === "eyelevel") {
      this.targetPitch = -2; // Ground-level eye-height upward view
      this.targetDist = Math.max(this.minDistance, (this.currentWonder.flyDistance ?? 150) * 0.65);
    }

    this.updatePresetActiveState(preset);
  }

  /**
   * Reset orientation to due north on compass click.
   */
  public alignNorth(): void {
    if (!this.isActiveState) {
      this.onSpaceAlignNorth?.();
      return;
    }
    this.setShortestTargetHeading(0);
  }

  /**
   * Focus on a specific architectural hotspot (smooth transition without interrupting orbit state).
   */
  public focusOnHotspot(worldPos: THREE.Vector3, distance?: number, pitch?: number, heading?: number): void {
    if (!this.isActiveState) return;
    this.pivotPos.copy(worldPos);
    this.computeLocalBasis(worldPos);
    this.targetDist = THREE.MathUtils.clamp(distance ?? 60, this.minDistance, this.maxDistance);
    if (typeof pitch === "number") {
      this.targetPitch = THREE.MathUtils.clamp(pitch, this.minPitch, this.maxPitch);
    }
    if (typeof heading === "number") {
      this.setShortestTargetHeading(heading);
    }
    this.updatePresetActiveState(null);
  }

  /**
   * Exit hotspot close-up and reset to the full landmark overview.
   */
  public resetToOverview(): void {
    if (!this.isActiveState || !this.currentWonder) return;
    this.pivotPos.copy(this.originalPivot);
    this.computeLocalBasis(this.originalPivot);
    this.targetDist = this.currentWonder.flyDistance ?? 150;
    this.targetPitch = this.currentWonder.flyPitch ?? -16;
    this.setShortestTargetHeading(this.currentWonder.flyHeading ?? this.currentHeading);
    this.updatePresetActiveState("golden");
  }

  /**
   * Update the 3D compass heading in global space view (pointing toward geographic north).
   */
  public updateSpaceCompass(camera: THREE.Camera): void {
    if (this.isActiveState || !this.compassDial) return;
    this._projNorth.copy(this._spaceNorth).project(camera);
    this._projCenter.copy(this._spaceCenter).project(camera);

    const dx = this._projNorth.x - this._projCenter.x;
    const dy = this._projNorth.y - this._projCenter.y;
    let angleDeg = 0;
    if (Math.hypot(dx, dy) > 0.001) {
      // In NDC, +y is up and +x is right; screen angle rotates clockwise from top
      angleDeg = -THREE.MathUtils.radToDeg(Math.atan2(dx, dy));
    }
    this.compassDial.style.transform = `rotate(${angleDeg.toFixed(1)}deg)`;
  }

  /**
   * Step camera zoom distance in or out.
   */
  public zoomBy(deltaDist: number): void {
    this.targetDist = THREE.MathUtils.clamp(this.targetDist + deltaDist, this.minDistance, this.maxDistance);
  }

  /**
   * Per-frame update: smoothly interpolate camera position/orientation and sync UI.
   */
  public update(deltaTime: number): void {
    if (!this.isActiveState || !this.currentWonder) return;

    const dt = Math.min(deltaTime, 0.08);
    const lerpFactor = 1.0 - Math.exp(-12.0 * dt);

    // Smooth interpolation (EMA damping)
    this.currentDist = THREE.MathUtils.lerp(this.currentDist, this.targetDist, lerpFactor);
    this.currentHeading = THREE.MathUtils.lerp(this.currentHeading, this.targetHeading, lerpFactor);
    this.currentPitch = THREE.MathUtils.lerp(this.currentPitch, this.targetPitch, lerpFactor);

    // Compute local-space position from (Heading, Pitch, Dist)
    const hRad = THREE.MathUtils.degToRad(this.currentHeading);
    const elevDeg = -this.currentPitch;
    const elevRad = THREE.MathUtils.degToRad(elevDeg);

    // Horizontal direction vector (reverse view ray from target to camera)
    this._horiz
      .copy(this._north)
      .multiplyScalar(-Math.cos(hRad))
      .addScaledVector(this._east, -Math.sin(hRad));

    // Unit view direction combining pitch elevation
    this._dir
      .copy(this._horiz)
      .multiplyScalar(Math.cos(elevRad))
      .addScaledVector(this._up, Math.sin(elevRad))
      .normalize();

    // Compute camera world position and apply it
    const camera = this.viewer.camera.raw;
    camera.position.copy(this.pivotPos).addScaledVector(this._dir, this.currentDist);

    // Build an exact orthonormal rotation matrix to lock the local surface horizon
    this._look.subVectors(this.pivotPos, camera.position).normalize();
    this._right.crossVectors(this._look, this._up).normalize();
    this._upCam.crossVectors(this._right, this._look).normalize();

    camera.matrix.makeBasis(this._right, this._upCam, this._tempVec.copy(this._look).negate());
    camera.matrix.setPosition(camera.position);
    camera.quaternion.setFromRotationMatrix(camera.matrix);
    camera.updateMatrixWorld(true);

    // Refresh UI compass and distance readout
    if (this.compassDial) {
      const needleAngle = -this.currentHeading;
      this.compassDial.style.transform = `rotate(${needleAngle.toFixed(1)}deg)`;
    }
    if (this.distLabel) {
      this.distLabel.textContent = `${Math.round(this.currentDist)} m`;
    }

    this.onViewChange?.(this.heading, this.currentPitch, this.currentDist);
  }

  private updatePresetActiveState(activeKey: ViewPreset | null): void {
    for (const [key, el] of Object.entries(this.presetButtons)) {
      if (el) {
        el.classList.toggle("active", key === activeKey);
      }
    }
  }

  /**
   * Bind gesture events: left-drag 360-deg orbit, wheel linear zoom, right-drag tangent pan, and mobile multi-touch.
   */
  private bindDOMEvents(): void {
    if (typeof window === "undefined" || !this.container || typeof this.container.addEventListener !== "function") return;
    const el = this.container;
    const signal = this.abortCtrl?.signal;

    const clearPointerState = () => {
      this.activePointers.clear();
      this.isPointerDown = false;
      this.activePointerId = null;
    };

    // Wheel zoom
    el.addEventListener(
      "wheel",
      (e) => {
        if (!this.isActiveState) return;
        e.preventDefault();
        e.stopPropagation();

        const zoomDelta = e.deltaY;
        const speed = Math.max(0.04, this.targetDist * 0.001);
        const delta = Math.sign(zoomDelta) * Math.min(Math.abs(zoomDelta), 100) * speed * 2.0;

        this.targetDist = THREE.MathUtils.clamp(this.targetDist + delta, this.minDistance, this.maxDistance);
        this.updatePresetActiveState(null);
      },
      { passive: false, signal },
    );

    // Suppress right-click context menu in orbit mode so it doesn't interrupt dragging
    el.addEventListener(
      "contextmenu",
      (e) => {
        if (!this.isActiveState) return;
        e.preventDefault();
      },
      { signal },
    );

    // PointerDown
    el.addEventListener(
      "pointerdown",
      (e) => {
        if (!this.isActiveState) return;

        // Do not intercept clicks on UI overlays
        if ((e.target as HTMLElement).closest(".viewport-controls") || (e.target as HTMLElement).closest(".hud") || (e.target as HTMLElement).closest(".solar-dock")) {
          return;
        }

        try {
          el.setPointerCapture?.(e.pointerId);
        } catch {
          // Ignore simulated or non-standard pointer capture errors
        }

        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (this.activePointers.size === 1) {
          this.isPointerDown = true;
          this.activePointerId = e.pointerId;
          this.pointerButton = e.button;
          this.lastPointerPos.x = e.clientX;
          this.lastPointerPos.y = e.clientY;
        } else if (this.activePointers.size === 2) {
          // Two-finger touch start (Pinch / Pan)
          const pts = Array.from(this.activePointers.values());
          this.initialPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          this.initialPinchZoom = this.targetDist;
        }
      },
      { signal },
    );

    // PointerMove
    window.addEventListener(
      "pointermove",
      (e) => {
        if (!this.isActiveState || !this.isPointerDown) return;

        // Clean up if mouse button was released outside the canvas to avoid sticky drags on re-entry
        if (e.pointerType === "mouse" && e.buttons === 0) {
          clearPointerState();
          return;
        }

        if (this.activePointers.has(e.pointerId)) {
          this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        // Two-finger touch: pinch zoom + pan
        if (this.activePointers.size === 2) {
          const pts = Array.from(this.activePointers.values());
          const currentPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this.initialPinchDist > 5) {
            const ratio = currentPinchDist / this.initialPinchDist;
            this.targetDist = THREE.MathUtils.clamp(this.initialPinchZoom / ratio, this.minDistance, this.maxDistance);
          }
          return;
        }

        // Single-finger / single-button mouse move
        if (e.pointerId !== this.activePointerId) return;

        const dx = e.clientX - this.lastPointerPos.x;
        const dy = e.clientY - this.lastPointerPos.y;
        this.lastPointerPos.x = e.clientX;
        this.lastPointerPos.y = e.clientY;

        if (Math.abs(dx) > 0 || Math.abs(dy) > 0) {
          this.updatePresetActiveState(null);
        }

        // Right (2) or middle (1) mouse button -> tangent-plane pan
        if (this.pointerButton === 2 || this.pointerButton === 1) {
          const panSpeed = this.currentDist * 0.0016;
          this.pivotPos.addScaledVector(this._right, -dx * panSpeed);
          this.pivotPos.addScaledVector(this._upCam, dy * panSpeed);
          return;
        }

        // Default (left mouse or single-finger touch) -> continuous 360-deg orbit (no % 360 wrap to avoid reverse snap across 0/360 deg)
        const rotSpeed = 0.35;
        this.targetHeading -= dx * rotSpeed;
        this.targetPitch = THREE.MathUtils.clamp(this.targetPitch - dy * rotSpeed, this.minPitch, this.maxPitch);
      },
      { signal },
    );

    // PointerUp / PointerCancel
    const handlePointerUp = (e: PointerEvent) => {
      try {
        if (el.hasPointerCapture?.(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size === 0) {
        this.isPointerDown = false;
        this.activePointerId = null;
      } else if (this.activePointers.size === 1) {
        const remaining = this.activePointers.keys().next().value;
        if (remaining !== undefined) {
          this.activePointerId = remaining;
          const pos = this.activePointers.get(remaining)!;
          this.lastPointerPos.x = pos.x;
          this.lastPointerPos.y = pos.y;
        }
      }
    };

    window.addEventListener("pointerup", handlePointerUp, { signal });
    window.addEventListener("pointercancel", handlePointerUp, { signal });
    window.addEventListener("blur", clearPointerState, { signal });

    // Keyboard shortcuts (F to reset view, N to align north)
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "n" || e.key === "N") {
          this.alignNorth();
          return;
        }
        if (!this.isActiveState) return;
        if (e.key === "f" || e.key === "F") {
          e.preventDefault();
          this.setPreset("golden");
          this.onResetRequested?.();
        }
      },
      { signal },
    );
  }

  /**
   * Build and inject viewport floating control DOM (standalone compass gizmo + bottom dock camera presets).
   */
  private createUI(): void {
    if (typeof document === "undefined") return;
    let controlsDiv = document.getElementById("viewport-controls");
    if (!controlsDiv) {
      controlsDiv = document.createElement("aside");
      controlsDiv.id = "viewport-controls";
      controlsDiv.className = "viewport-controls visible";
      controlsDiv.innerHTML = `
        <!-- Standalone viewport 3D compass gizmo -->
        <button id="compass-gizmo" class="compass-gizmo" type="button" title="点击罗盘回正正北朝上 (North) [N]">
          <div class="compass-dial" id="compass-dial">
            <div class="compass-needle-n">N</div>
            <div class="compass-arrow-north"></div>
            <div class="compass-needle-s">S</div>
            <div class="compass-needle-w">W</div>
            <div class="compass-needle-e">E</div>
            <div class="compass-axis"></div>
          </div>
        </button>
      `;
      const appEl = document.getElementById("app");
      if (appEl) {
        appEl.appendChild(controlsDiv);
      } else {
        document.body.appendChild(controlsDiv);
      }
    }
    this.uiRoot = controlsDiv;
    this.uiRoot.classList.remove("hidden");
    this.uiRoot.classList.add("visible");
    this.compassDial = document.getElementById("compass-dial");
    this.distLabel = document.getElementById("zoom-dist-label");

    // Bind bottom unified dock camera preset buttons
    this.presetButtons.golden = document.getElementById("dock-preset-golden") ?? document.getElementById("btn-preset-golden");
    this.presetButtons.topdown = document.getElementById("dock-preset-top") ?? document.getElementById("btn-preset-top");
    this.presetButtons.eyelevel = document.getElementById("dock-preset-eye") ?? document.getElementById("btn-preset-eye");

    // Bind compass click event
    document.getElementById("compass-gizmo")?.addEventListener("click", () => this.alignNorth());

    // Bind bottom camera preset events
    this.presetButtons.golden?.addEventListener("click", () => this.setPreset("golden"));
    this.presetButtons.topdown?.addEventListener("click", () => this.setPreset("topdown"));
    this.presetButtons.eyelevel?.addEventListener("click", () => this.setPreset("eyelevel"));

    document.getElementById("dock-preset-reset")?.addEventListener("click", () => {
      this.setPreset("golden");
      this.onResetRequested?.();
    });
    document.getElementById("btn-reset-view")?.addEventListener("click", () => {
      this.setPreset("golden");
      this.onResetRequested?.();
    });
  }

  public destroy(): void {
    this.deactivate();
    this.abortCtrl?.abort();
    this.uiRoot?.remove();
  }
}
