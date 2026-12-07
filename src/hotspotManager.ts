import * as THREE from "three";
import type tellux from "tellux";
import { LANDMARK_HOTSPOTS, type Hotspot } from "./hotspots";
import { getHotspotCategoryLabel, getHotspotDisplayName, getLocalizedHotspot, onLocaleChange } from "./i18n";
import type { Wonder } from "./wonders";

export class HotspotManager {
  private viewer: InstanceType<typeof tellux.Viewer>;
  private layerEl: HTMLElement;
  private cardEl: HTMLElement | null;
  private currentWonder: Wonder | null = null;
  private landmarkGroups: Map<string, THREE.Group>;
  private pinElements: Map<string, HTMLElement> = new Map();
  private activeHotspot: Hotspot | null = null;
  private onReturnToOverview?: () => void;
  private onSelectHotspot?: (hotspot: Hotspot, worldPos: THREE.Vector3) => void;
  private onCloseHotspot?: () => void;

  private _tempVec = new THREE.Vector3();
  private _camPos = new THREE.Vector3();
  private _dirToHotspot = new THREE.Vector3();
  private _projected = new THREE.Vector3();
  private _isOrbiting = false;
  private _dummyTarget = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));

  constructor(
    viewer: InstanceType<typeof tellux.Viewer>,
    landmarkGroups: Map<string, THREE.Group>,
    layerEl: HTMLElement,
    cardEl: HTMLElement | null,
    onReturnToOverview?: () => void,
    onSelectHotspot?: (hotspot: Hotspot, worldPos: THREE.Vector3) => void,
    onCloseHotspot?: () => void,
  ) {
    this.viewer = viewer;
    this.landmarkGroups = landmarkGroups;
    this.layerEl = layerEl;
    this.cardEl = cardEl;
    this.onReturnToOverview = onReturnToOverview;
    this.onSelectHotspot = onSelectHotspot;
    this.onCloseHotspot = onCloseHotspot;

    this.bindCardEvents();
    onLocaleChange(() => this.refreshLocalizedLabels());
  }

  private bindCardEvents() {
    if (!this.cardEl) return;
    const handleDismiss = () => {
      const hadWonder = Boolean(this.currentWonder);
      this.closeCard(true);
      if (hadWonder) {
        if (this.onReturnToOverview) {
          this.onReturnToOverview();
        } else {
          this.onCloseHotspot?.();
        }
      }
    };

    const closeBtn = this.cardEl.querySelector<HTMLButtonElement>(".hotspot-card-close");
    closeBtn?.addEventListener("click", handleDismiss);

    const returnBtn = this.cardEl.querySelector<HTMLButtonElement>("#btn-hotspot-return");
    returnBtn?.addEventListener("click", handleDismiss);
  }

  public setActiveWonder(wonder: Wonder | null) {
    if (this.currentWonder?.id === wonder?.id) return;
    this.currentWonder = wonder;
    // Silently close stale hotspot cards on landmark switch or clear so they don't trigger resetToOverview on the previous landmark
    this.closeCard(true);
    this.clearPins();

    if (!wonder) return;
    const list = LANDMARK_HOTSPOTS[wonder.id];
    if (!list || list.length === 0) return;

    for (const hotspot of list) {
      this.createPinElement(hotspot);
    }
  }

  private clearPins() {
    for (const [, el] of this.pinElements) {
      el.remove();
    }
    this.pinElements.clear();
  }

  private createPinElement(hotspot: Hotspot) {
    const pin = document.createElement("button");
    pin.className = "hotspot-pin";
    pin.setAttribute("type", "button");
    pin.setAttribute("title", getHotspotDisplayName(hotspot));

    const glow = document.createElement("div");
    glow.className = "hotspot-pin-glow";

    const dot = document.createElement("div");
    dot.className = "hotspot-pin-dot";
    dot.innerHTML = `
      <svg class="hotspot-pin-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
    `;

    const label = document.createElement("div");
    label.className = "hotspot-pin-label";

    const badge = document.createElement("span");
    badge.className = "hotspot-pin-badge";
    badge.textContent = getHotspotCategoryLabel(hotspot.category);

    const title = document.createElement("span");
    title.className = "hotspot-pin-title";
    title.textContent = getHotspotDisplayName(hotspot);

    label.appendChild(badge);
    label.appendChild(title);
    pin.appendChild(glow);
    pin.appendChild(dot);
    pin.appendChild(label);

    let pinDownPos: { x: number; y: number } | null = null;
    pin.addEventListener("pointerdown", (e) => {
      pinDownPos = { x: e.clientX, y: e.clientY };
    });
    pin.addEventListener("click", (e) => {
      e.stopPropagation();
      if (pinDownPos) {
        const moved = Math.hypot(e.clientX - pinDownPos.x, e.clientY - pinDownPos.y);
        pinDownPos = null;
        if (moved > 6) return;
      }
      this.selectHotspot(hotspot);
    });

    this.layerEl.appendChild(pin);
    this.pinElements.set(hotspot.id, pin);
  }

  public selectHotspot(hotspot: Hotspot) {
    this.activeHotspot = hotspot;
    this.showCard(hotspot);

    const wonder = this.currentWonder;
    const group = wonder ? this.landmarkGroups.get(wonder.id) : undefined;
    if (!wonder || !group) return;

    // Compute hotspot position in world space
    this._tempVec.set(...hotspot.position);
    this._tempVec.applyMatrix4(group.matrix);

    if (this.onSelectHotspot) {
      this.onSelectHotspot(hotspot, this._tempVec);
      return;
    }

    this._dummyTarget.position.copy(this._tempVec);
    this._dummyTarget.updateMatrixWorld(true);

    // Smoothly fly to a close-up of this architectural feature
    this.viewer.flyToTarget(
      this._dummyTarget,
      {
        offset: {
          heading: hotspot.focusHeading ?? wonder.flyHeading,
          pitch: hotspot.focusPitch ?? -16,
          distance: hotspot.focusDistance,
        },
        duration: 2.2,
        complete: () => {
          this.updateControlsPivot(this._tempVec);
        },
      },
    );
  }

  private updateControlsPivot(pos: THREE.Vector3) {
    try {
      const rawControls = (this.viewer.controls as { raw?: { pivotPoint?: THREE.Vector3; pivotMesh?: THREE.Object3D } })?.raw ?? (this.viewer.controls as { pivotPoint?: THREE.Vector3; pivotMesh?: THREE.Object3D });
      if (rawControls?.pivotPoint) {
        rawControls.pivotPoint.copy(pos);
        rawControls.pivotMesh?.position.copy(pos);
      }
    } catch {
      // Ignore non-fatal exceptions
    }
  }


  private refreshLocalizedLabels(): void {
    if (this.currentWonder) {
      const hotspots = LANDMARK_HOTSPOTS[this.currentWonder.id] ?? [];
      for (const hs of hotspots) {
        const el = this.pinElements.get(hs.id);
        if (!el) continue;
        const badge = el.querySelector(".hotspot-pin-badge");
        const title = el.querySelector(".hotspot-pin-title");
        const name = getHotspotDisplayName(hs);
        el.setAttribute("title", name);
        if (badge) badge.textContent = getHotspotCategoryLabel(hs.category);
        if (title) title.textContent = name;
      }
    }
    if (this.activeHotspot && this.cardEl && !this.cardEl.classList.contains("hidden")) {
      this.showCard(this.activeHotspot);
    }
  }

  private showCard(hotspot: Hotspot) {
    if (!this.cardEl) return;
    const badgeEl = this.cardEl.querySelector(".hotspot-card-badge");
    const titleZhEl = this.cardEl.querySelector(".hotspot-card-title-zh");
    const titleEnEl = this.cardEl.querySelector(".hotspot-card-title-en");
    const summaryEl = this.cardEl.querySelector(".hotspot-card-summary");
    const descEl = this.cardEl.querySelector(".hotspot-card-desc");
    const factEl = this.cardEl.querySelector(".hotspot-card-fact-text");

    const loc = getLocalizedHotspot(hotspot);
    if (badgeEl) badgeEl.textContent = loc.category;
    if (titleZhEl) titleZhEl.textContent = loc.name;
    if (titleEnEl) {
      titleEnEl.textContent = loc.secondaryName;
      (titleEnEl as HTMLElement).style.display = loc.secondaryName ? "" : "none";
    }
    if (summaryEl) summaryEl.textContent = loc.summary;
    if (descEl) descEl.textContent = loc.description;
    if (factEl) factEl.textContent = loc.funFact;

    this.cardEl.classList.remove("hidden");
    this.cardEl.classList.add("visible");
  }

  public closeCard(silent = false) {
    const wasOpen = this.activeHotspot !== null || Boolean(this.cardEl?.classList.contains("visible"));
    this.activeHotspot = null;
    if (this.cardEl) {
      this.cardEl.classList.remove("visible");
      this.cardEl.classList.add("hidden");
    }
    if (!silent && wasOpen) {
      this.onCloseHotspot?.();
    }
  }

  /**
   * Orbit-mode adaptation: hide all 3D floating pins during aerial orbit to avoid per-frame DOM transforms and frustum checks for a cinematic view.
   */
  public setOrbitMode(isOrbiting: boolean) {
    this._isOrbiting = isOrbiting;
    if (isOrbiting) {
      for (const [, pin] of this.pinElements) {
        if (pin.style.display !== "none") {
          pin.style.display = "none";
        }
      }
    }
  }

  /**
   * Update screen-space projected coordinates and visibility of floating hotspot pins each frame.
   */
  public update(rightOcclusionWidth = 0) {
    if (this._isOrbiting) return;

    if (!this.currentWonder) {
      if (this.pinElements.size > 0) this.clearPins();
      return;
    }

    const group = this.landmarkGroups.get(this.currentWonder.id);
    if (!group) return;

    const camera = this.viewer.camera.raw;
    camera.getWorldPosition(this._camPos);
    const width = this.layerEl.clientWidth;
    const height = this.layerEl.clientHeight;
    const maxVisibleX = rightOcclusionWidth > 0 ? width - rightOcclusionWidth - 20 : width + 60;

    const list = LANDMARK_HOTSPOTS[this.currentWonder.id] ?? [];
    const placedBoxes: Array<{ left: number; right: number; top: number; bottom: number }> = [];

    // Reserve a keep-out zone around the main landmark title label so hotspot labels never overlap it
    this._tempVec.set(0, this.currentWonder.labelHeight ?? 40, 0);
    this._tempVec.applyMatrix4(group.matrix);
    this._projected.copy(this._tempVec).project(camera);
    if (this._projected.z >= -1.0 && this._projected.z <= 1.0) {
      const lx = (this._projected.x * 0.5 + 0.5) * width;
      const ly = (-this._projected.y * 0.5 + 0.5) * height;
      const mainHalfW = Math.max(76, this.currentWonder.nameZh.length * 8 + 36);
      placedBoxes.push({ left: lx - mainHalfW, right: lx + mainHalfW, top: ly - 24, bottom: ly + 22 });
    }

    const baseDist = Math.max(80, this.currentWonder.flyDistance || 400);
    const COMPACT_RATIO = 1.35;
    const FADE_START_RATIO = 1.95;
    const MAX_VISIBLE_RATIO = 2.45;

    const candidates: Array<{
      hotspot: Hotspot;
      pin: HTMLElement;
      x: number;
      y: number;
      labelW: number;
      labelH: number;
      scale: number;
      opacity: number;
      forceCompact: boolean;
      isActive: boolean;
      dist: number;
    }> = [];

    for (const hotspot of list) {
      const pin = this.pinElements.get(hotspot.id);
      if (!pin) continue;

      this._tempVec.set(...hotspot.position);
      this._tempVec.applyMatrix4(group.matrix);

      this._dirToHotspot.copy(this._tempVec).sub(this._camPos);
      const dist = this._dirToHotspot.length();
      this._dirToHotspot.normalize();

      this._projected.copy(this._tempVec).project(camera);

      const ratio = dist / baseDist;
      if (this._projected.z > 1.0 || ratio > MAX_VISIBLE_RATIO) {
        if (pin.style.display !== "none") pin.style.display = "none";
        continue;
      }

      const screenX = (this._projected.x * 0.5 + 0.5) * width;
      const screenY = (-this._projected.y * 0.5 + 0.5) * height;

      if (screenX < -20 || screenX > maxVisibleX || screenY < -20 || screenY > height + 20) {
        if (pin.style.display !== "none") pin.style.display = "none";
        continue;
      }

      const isActive = this.activeHotspot?.id === hotspot.id;
      const forceCompact = !isActive && ratio > COMPACT_RATIO;
      let scale: number;
      let opacity = 1;
      if (ratio <= COMPACT_RATIO) {
        scale = Math.min(1.04, Math.max(0.86, 1.06 - ratio * 0.14));
      } else if (ratio <= FADE_START_RATIO) {
        scale = Math.min(0.86, Math.max(0.72, 0.86 - (ratio - COMPACT_RATIO) * 0.22));
        opacity = 0.92;
      } else {
        scale = 0.7;
        opacity = Math.max(0, ((MAX_VISIBLE_RATIO - ratio) / (MAX_VISIBLE_RATIO - FADE_START_RATIO)) * 0.92);
      }

      const rawLabelW = Math.min(260, hotspot.nameZh.length * 13 + 96);
      const rawLabelH = 34;
      candidates.push({
        hotspot,
        pin,
        x: screenX,
        y: screenY,
        labelW: rawLabelW * scale,
        labelH: rawLabelH * scale,
        scale,
        opacity,
        forceCompact,
        isActive,
        dist,
      });
    }

    // Prioritize active hotspot, then sort near-to-far; keep pins strictly anchored to true 3D projected (x, y) without drifting off the structure
    candidates.sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.dist - b.dist);

    const placedDots: Array<{ x: number; y: number }> = [];
    const overlapsBox = (l: number, r: number, t: number, b: number) =>
      placedBoxes.some((box) => l < box.right && r > box.left && t < box.bottom && b > box.top);

    for (const item of candidates) {
      const { x, y, scale, isActive } = item;
      const dotR = 16 * scale;

      // When zoomed far out and multiple dots nearly coincide (< 20px), hide secondary overlapping dots to avoid clutter
      if (!isActive && placedDots.some((d) => Math.hypot(d.x - x, d.y - y) < 20)) {
        if (item.pin.style.display !== "none") item.pin.style.display = "none";
        continue;
      }

      if (item.pin.style.display !== "flex") item.pin.style.display = "flex";

      // Check if the text pill collides with the main title, other hotspots, or right panel; collapse in place to a compact dot rather than pushing the pin off the building
      const labelLeft = x - dotR;
      const labelRight = x + item.labelW + 8;
      const labelTop = y - item.labelH * 0.5 - 4;
      const labelBottom = y + item.labelH * 0.5 + 4;
      const hitsRightEdge = rightOcclusionWidth > 0 && labelRight > maxVisibleX;
      const hitsExisting = overlapsBox(labelLeft, labelRight, labelTop, labelBottom);

      const compact = !isActive && (item.forceCompact || hitsRightEdge || hitsExisting);

      placedDots.push({ x, y });
      if (compact) {
        placedBoxes.push({
          left: x - dotR,
          right: x + dotR,
          top: y - dotR,
          bottom: y + dotR,
        });
      } else {
        placedBoxes.push({
          left: labelLeft,
          right: labelRight,
          top: labelTop,
          bottom: labelBottom,
        });
      }

      item.pin.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) scale(${scale.toFixed(3)})`;
      item.pin.style.opacity = item.opacity.toFixed(2);

      if (compact) {
        item.pin.classList.add("compact");
      } else {
        item.pin.classList.remove("compact");
      }

      if (isActive) {
        item.pin.classList.add("active");
      } else {
        item.pin.classList.remove("active");
      }
    }
  }

  public get isCardOpen(): boolean {
    return this.activeHotspot !== null;
  }
}
