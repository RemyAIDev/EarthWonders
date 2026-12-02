import * as THREE from "three";
import type tellux from "tellux";
import { LANDMARK_HOTSPOTS, type Hotspot } from "./hotspots";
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
    // 切换地标或清空时静默关闭旧热点卡片，避免反向触发旧地标的 resetToOverview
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
    pin.setAttribute("title", hotspot.nameZh);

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
    badge.textContent = hotspot.category;

    const title = document.createElement("span");
    title.className = "hotspot-pin-title";
    title.textContent = hotspot.nameZh;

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

    // 计算热点在世界坐标系中的位置
    this._tempVec.set(...hotspot.position);
    this._tempVec.applyMatrix4(group.matrix);

    if (this.onSelectHotspot) {
      this.onSelectHotspot(hotspot, this._tempVec);
      return;
    }

    this._dummyTarget.position.copy(this._tempVec);
    this._dummyTarget.updateMatrixWorld(true);

    // 平滑飞行到该构件特写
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
      // 忽略非致命异常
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

    if (badgeEl) badgeEl.textContent = hotspot.category;
    if (titleZhEl) titleZhEl.textContent = hotspot.nameZh;
    if (titleEnEl) titleEnEl.textContent = hotspot.nameEn;
    if (summaryEl) summaryEl.textContent = hotspot.summary;
    if (descEl) descEl.textContent = hotspot.description;
    if (factEl) factEl.textContent = hotspot.funFact;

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
   * 航拍模式自适应：环绕期间隐藏所有 3D 浮动图钉，杜绝每帧 DOM 变换与视锥计算，恢复电影级沉浸视角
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
   * 逐帧更新热点浮动图标在屏幕上的投影坐标与可视性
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

    // 预留主地标标题标签的避让保护区，防止热点标签压盖主标题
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
    const COMPACT_RATIO = 1.6;
    const FADE_START_RATIO = 2.45;
    const MAX_VISIBLE_RATIO = 2.85;

    const candidates: Array<{
      hotspot: Hotspot;
      pin: HTMLElement;
      x: number;
      y: number;
      w: number;
      h: number;
      scale: number;
      opacity: number;
      compact: boolean;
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

      if (screenX < -60 || screenX > maxVisibleX || screenY < -60 || screenY > height + 60) {
        if (pin.style.display !== "none") pin.style.display = "none";
        continue;
      }

      const isActive = this.activeHotspot?.id === hotspot.id;
      const compact = !isActive && ratio > COMPACT_RATIO;
      let scale: number;
      let opacity = 1;
      if (ratio <= COMPACT_RATIO) {
        scale = Math.min(1.06, Math.max(0.88, 1.08 - ratio * 0.12));
      } else if (ratio <= FADE_START_RATIO) {
        scale = Math.min(0.88, Math.max(0.74, 0.88 - (ratio - COMPACT_RATIO) * 0.14));
        opacity = 0.92;
      } else {
        scale = 0.72;
        opacity = Math.max(0, ((MAX_VISIBLE_RATIO - ratio) / (MAX_VISIBLE_RATIO - FADE_START_RATIO)) * 0.92);
      }

      if (pin.style.display !== "flex") pin.style.display = "flex";
      const baseW = compact
        ? 30
        : Math.max(pin.offsetWidth || 0, Math.min(260, hotspot.nameZh.length * 13 + 96));
      const baseH = compact ? 30 : Math.max(pin.offsetHeight || 0, 34);
      candidates.push({
        hotspot,
        pin,
        x: screenX,
        y: screenY,
        w: baseW * scale,
        h: baseH * scale,
        scale,
        opacity,
        compact,
      });
    }

    // 自上而下排序并做 2D 碰撞避让（避免多热点标签叠压成一团）
    candidates.sort((a, b) => a.y - b.y || a.x - b.x);
    const minY = 64;
    const maxY = Math.max(minY + 40, height - 104);

    for (const item of candidates) {
      let x = item.x;
      let y = Math.min(maxY, Math.max(minY, item.y));

      // 防止右侧延伸超出面板边界
      if (rightOcclusionWidth > 0 && x + item.w > maxVisibleX) {
        x = Math.max(16, maxVisibleX - item.w);
      }

      const overlaps = (cx: number, cy: number) => {
        const l = cx - 14;
        const r = cx + item.w + 8;
        const t = cy - item.h * 0.5 - 4;
        const b = cy + item.h * 0.5 + 4;
        return placedBoxes.some((box) => l < box.right && r > box.left && t < box.bottom && b > box.top);
      };

      if (overlaps(x, y)) {
        const step = item.h + 10;
        let resolved = false;
        for (let k = 1; k <= 6; k++) {
          if (y + k * step <= maxY && !overlaps(x, y + k * step)) {
            y += k * step;
            resolved = true;
            break;
          }
          if (y - k * step >= minY && !overlaps(x, y - k * step)) {
            y -= k * step;
            resolved = true;
            break;
          }
        }
        if (!resolved && x - item.w - 18 >= 16 && !overlaps(x - item.w - 18, y)) {
          x -= item.w + 18;
        }
      }

      placedBoxes.push({
        left: x - 14,
        right: x + item.w + 8,
        top: y - item.h * 0.5 - 4,
        bottom: y + item.h * 0.5 + 4,
      });

      item.pin.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) scale(${item.scale.toFixed(3)})`;
      item.pin.style.opacity = item.opacity.toFixed(2);

      if (item.compact) {
        item.pin.classList.add("compact");
      } else {
        item.pin.classList.remove("compact");
      }

      if (this.activeHotspot?.id === item.hotspot.id) {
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
