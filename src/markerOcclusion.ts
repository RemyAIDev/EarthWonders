import * as THREE from "three";
import type tellux from "tellux";
import type { Wonder } from "./wonders";
import { getLocaleMeta, getWonderDisplayName } from "./i18n";

export interface LandmarkMarkerInfo {
  id: string;
  index: number;
  category: string;
  nameZh: string;
  nameEn?: string;
  position: THREE.Vector3;
  normal: THREE.Vector3;
}

function estimateMarkerLabelWidth(marker: LandmarkMarkerInfo, pad: number): number {
  const label = getWonderDisplayName({ id: marker.id, nameZh: marker.nameZh, nameEn: marker.nameEn ?? marker.nameZh });
  const perChar = getLocaleMeta().script === "cjk" ? 14 : 9.5;
  return Math.max(116, Math.min(260, Math.round(label.length * perChar + pad)));
}


export function initLandmarkMarkers(
  viewer: InstanceType<typeof tellux.Viewer>,
  wonders: Wonder[],
): LandmarkMarkerInfo[] {
  const list: LandmarkMarkerInfo[] = [];
  const tempMat = new THREE.Matrix4();

  for (const w of wonders) {
    try {
      viewer.cartographicToMatrix4(
        [w.longitude, w.latitude, w.labelHeight ?? 0],
        {},
        tempMat,
      );
      const position = new THREE.Vector3().setFromMatrixPosition(tempMat);
      const normal = position.clone().normalize();
      list.push({
        id: w.id,
        index: w.index,
        category: w.category,
        nameZh: w.nameZh,
        nameEn: w.nameEn,
        position,
        normal,
      });
    } catch {
      // Fallback: compute coordinates on the standard WGS84 ellipsoid
      const phi = (w.latitude * Math.PI) / 180;
      const theta = (w.longitude * Math.PI) / 180;
      const r = 6378137 + (w.labelHeight ?? 0);
      const position = new THREE.Vector3(
        r * Math.cos(phi) * Math.sin(theta),
        r * Math.sin(phi),
        r * Math.cos(phi) * Math.cos(theta),
      );
      const normal = position.clone().normalize();
      list.push({
        id: w.id,
        index: w.index,
        category: w.category,
        nameZh: w.nameZh,
        nameEn: w.nameEn,
        position,
        normal,
      });
    }
  }

  return list;
}

export interface MarkerOcclusionUpdateOptions {
  camera: THREE.Camera;
  canvasWidth: number;
  canvasHeight: number;
  markers: LandmarkMarkerInfo[];
  selectedId: string | null;
  activeCategory: string;
  setEntityVisibility: (id: string, visible: boolean) => void;
  /** Optional: dynamically adjust landmark label screen pixel offset [dx, dy] (+dx right, +dy up; default [0, 8]) */
  setEntityPixelOffset?: (id: string, dx: number, dy: number) => void;
  rightOcclusionWidth?: number;
  /** Current frame timestamp (ms) used for auto-cycling clustered same-city labels in space/high-altitude view */
  nowMs?: number;
  /** Pause cluster cycling while pointer hovers a landmark label so it doesn't jump away mid-click */
  pauseClusterCycle?: boolean;
  /** Cluster label cycling interval (ms), default 3200ms */
  clusterCycleIntervalMs?: number;
}

export interface PlacedScreenBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface VisibleMarkerScreenBox {
  id: string;
  x: number;
  y: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface ProjectedCandidate {
  marker: LandmarkMarkerInfo;
  screenX: number;
  screenY: number;
  boxW: number;
  boxH: number;
}

const DEFAULT_OFFSET_X = 0;
const DEFAULT_OFFSET_Y = 8;
const DEFAULT_CLUSTER_CYCLE_MS = 3200;

/** Candidate stagger offsets [dx, dy] (+dy screen up) to avoid overlapping same-city labels up close */
const LOCAL_STAGGER_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [0, 8],
  [0, 48],
  [0, -34],
  [136, 8],
  [-136, 8],
  [0, 88],
  [136, 48],
  [-136, 48],
  [136, -34],
  [-136, -34],
];

const _camPos = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _tempDir = new THREE.Vector3();
const _tempProj = new THREE.Vector3();
const _placedBoxes: PlacedScreenBox[] = [];
const _visibleBoxes: VisibleMarkerScreenBox[] = [];
const _sortedMarkers: LandmarkMarkerInfo[] = [];
const _candidates: ProjectedCandidate[] = [];

// Frozen cycling step state while paused on hover
let _frozenCycleStep = 0;
let _lastActiveStep = 0;

/**
 * Return screen-space bounding boxes of visible landmark labels that passed occlusion and culling in the latest frame.
 */
export function getVisibleMarkerBoxes(): readonly VisibleMarkerScreenBox[] {
  return _visibleBoxes;
}

/**
 * Perform 2D screen click/hover hit testing against currently visible landmark labels only (never hits back-facing or hidden labels).
 * When multiple visible labels cover the click point, prefer a non-active landmark closest to the click.
 */
export function hitTestVisibleMarker(
  screenX: number,
  screenY: number,
  currentSelectedId?: string | null,
): string | null {
  let bestId: string | null = null;
  let bestIsOther = false;
  let bestDistSq = Infinity;

  for (let i = 0; i < _visibleBoxes.length; i++) {
    const b = _visibleBoxes[i];
    if (screenX < b.left || screenX > b.right || screenY < b.top || screenY > b.bottom) {
      continue;
    }
    const isOther = !currentSelectedId || b.id !== currentSelectedId;
    const cx = (b.left + b.right) * 0.5;
    const cy = (b.top + b.bottom) * 0.5;
    const d2 = (screenX - cx) * (screenX - cx) + (screenY - cy) * (screenY - cy);

    if (
      bestId === null ||
      (isOther && !bestIsOther) ||
      (isOther === bestIsOther && d2 < bestDistSq)
    ) {
      bestId = b.id;
      bestIsOther = isOther;
      bestDistSq = d2;
    }
  }

  return bestId;
}

function boxesOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  const minDx = (aw + bw) * 0.52;
  const minDy = (ah + bh) * 0.52;
  return Math.abs(ax - bx) < minDx && Math.abs(ay - by) < minDy;
}

function pushVisibleBox(
  marker: LandmarkMarkerInfo,
  screenX: number,
  screenY: number,
  offsetX: number,
  offsetY: number,
): void {
  // anchor: "bottom", pixelOffset: [offsetX, offsetY] (+offsetY is screen up, DOM Y is down)
  const hitW = estimateMarkerLabelWidth(marker, 52);
  const hitH = 38;
  const anchorX = screenX + offsetX;
  const pillBottomY = screenY - offsetY;
  _visibleBoxes.push({
    id: marker.id,
    x: anchorX,
    y: screenY - (offsetY - DEFAULT_OFFSET_Y),
    left: anchorX - hitW * 0.5 - 6,
    right: anchorX + hitW * 0.5 + 6,
    top: pillBottomY - hitH - 4,
    bottom: pillBottomY + 18,
  });
}

/**
 * Compute back-face horizon culling, space-view same-city cluster cycling, and close-up anti-overlap staggering.
 */
export function updateMarkerOcclusion(options: MarkerOcclusionUpdateOptions): void {
  const {
    camera,
    canvasWidth,
    canvasHeight,
    markers,
    selectedId,
    activeCategory,
    setEntityVisibility,
    setEntityPixelOffset,
    rightOcclusionWidth = 0,
    nowMs = 0,
    pauseClusterCycle = false,
    clusterCycleIntervalMs = DEFAULT_CLUSTER_CYCLE_MS,
  } = options;

  if (canvasWidth <= 0 || canvasHeight <= 0) return;

  camera.getWorldPosition(_camPos);

  const camDistToEarth = _camPos.length();
  if (camDistToEarth > 0.001) {
    _camDir.copy(_camPos).divideScalar(camDistToEarth);
  } else {
    _camDir.set(0, 0, 1);
  }
  // Distance from Earth center > 9500 km = space overview; > 6450 km (> ~70 km altitude, incl. in-flight) enables cluster collision avoidance
  const isSpaceOrGlobalView = camDistToEarth > 9500000;
  const shouldCheckCollision = camDistToEarth > 6450000;

  // Advance same-city cluster label cycling step in space/high-altitude view (frozen on hover so labels don't jump before click)
  const interval = Math.max(500, clusterCycleIntervalMs);
  if (pauseClusterCycle) {
    _frozenCycleStep = _lastActiveStep;
  } else {
    _lastActiveStep = Math.floor(Math.max(0, nowMs) / interval);
    _frozenCycleStep = _lastActiveStep;
  }
  const cycleStep = _frozenCycleStep;

  _placedBoxes.length = 0;
  _visibleBoxes.length = 0;
  _candidates.length = 0;

  // Priority order: active landmark first, then active category, then list index
  _sortedMarkers.length = 0;
  for (let i = 0; i < markers.length; i++) {
    _sortedMarkers.push(markers[i]);
  }
  _sortedMarkers.sort((a, b) => {
    if (a.id === selectedId) return -1;
    if (b.id === selectedId) return 1;
    const aMatchCat = activeCategory === "all" || a.category === activeCategory;
    const bMatchCat = activeCategory === "all" || b.category === activeCategory;
    if (aMatchCat && !bMatchCat) return -1;
    if (!aMatchCat && bMatchCat) return 1;
    return a.index - b.index;
  });

  // Phase 1: category filter, back-face horizon culling, frustum clipping, and right-panel occlusion filter
  for (const marker of _sortedMarkers) {
    if (activeCategory !== "all" && marker.category !== activeCategory && marker.id !== selectedId) {
      setEntityVisibility(marker.id, false);
      continue;
    }

    _tempDir.copy(_camPos).sub(marker.position);
    const distToCam = _tempDir.length();
    if (distToCam > 0.001) {
      _tempDir.divideScalar(distToCam);
    }

    // Exempt back-face horizon culling within ~160 km local metro range so looking up at supertall landmarks isn't falsely culled
    const isNearLocalHorizon = !isSpaceOrGlobalView && marker.normal.dot(_camDir) >= 0.99968;

    const horizonThreshold = isSpaceOrGlobalView ? 0.18 : -0.04;
    const cosAngle = marker.normal.dot(_tempDir);
    if (!isNearLocalHorizon && cosAngle <= horizonThreshold && marker.id !== selectedId) {
      setEntityVisibility(marker.id, false);
      continue;
    }

    _tempProj.copy(marker.position).project(camera);
    if (_tempProj.z < -1.0 || _tempProj.z > 1.0) {
      setEntityVisibility(marker.id, false);
      continue;
    }

    const screenX = (_tempProj.x * 0.5 + 0.5) * canvasWidth;
    const screenY = (-_tempProj.y * 0.5 + 0.5) * canvasHeight;

    if (screenX < -40 || screenX > canvasWidth + 40 || screenY < -40 || screenY > canvasHeight + 40) {
      setEntityVisibility(marker.id, false);
      continue;
    }

    if (isSpaceOrGlobalView && marker.id !== selectedId && rightOcclusionWidth > 0) {
      if (screenX > canvasWidth - rightOcclusionWidth - 24) {
        setEntityVisibility(marker.id, false);
        continue;
      }
    }

    const boxW = estimateMarkerLabelWidth(marker, 48);
    const boxH = 36;
    _candidates.push({ marker, screenX, screenY, boxW, boxH });
  }

  // Phase 2A: Space/high-altitude view (> 70 km altitude) -- auto-cycle overlapping neighbor clusters so same-city landmarks aren't permanently hidden
  if (shouldCheckCollision) {
    const n = _candidates.length;
    const visited = new Uint8Array(n);

    for (let i = 0; i < n; i++) {
      if (visited[i]) continue;
      // Use BFS to group colliding nearby landmarks into clusters (e.g. Dubai 3, Paris 3, London 2, New York 2)
      const clusterIndices: number[] = [i];
      visited[i] = 1;
      for (let q = 0; q < clusterIndices.length; q++) {
        const cur = _candidates[clusterIndices[q]];
        for (let j = 0; j < n; j++) {
          if (visited[j]) continue;
          const other = _candidates[j];
          if (boxesOverlap(cur.screenX, cur.screenY, cur.boxW, cur.boxH, other.screenX, other.screenY, other.boxW, other.boxH)) {
            visited[j] = 1;
            clusterIndices.push(j);
          }
        }
      }

      // Sort cluster members by stable index for consistent cycling order
      clusterIndices.sort((ia, ib) => _candidates[ia].marker.index - _candidates[ib].marker.index);

      // Pin the active landmark if it belongs to the cluster; otherwise cycle through members on the timer
      let winnerIdx = clusterIndices[0];
      const selectedPos = clusterIndices.findIndex((idx) => _candidates[idx].marker.id === selectedId);
      if (selectedPos >= 0) {
        winnerIdx = clusterIndices[selectedPos];
      } else if (clusterIndices.length > 1) {
        winnerIdx = clusterIndices[cycleStep % clusterIndices.length];
      }

      for (const idx of clusterIndices) {
        const cand = _candidates[idx];
        if (idx === winnerIdx) {
          setEntityPixelOffset?.(cand.marker.id, DEFAULT_OFFSET_X, DEFAULT_OFFSET_Y);
          pushVisibleBox(cand.marker, cand.screenX, cand.screenY, DEFAULT_OFFSET_X, DEFAULT_OFFSET_Y);
          setEntityVisibility(cand.marker.id, true);
        } else {
          setEntityVisibility(cand.marker.id, false);
        }
      }
    }
    return;
  }

  // Phase 2B: Close-up/metro view (<= 70 km altitude) -- keep all nearby landmarks visible and stagger overlapping screen labels
  for (let i = 0; i < _candidates.length; i++) {
    const cand = _candidates[i];
    let chosenDx = DEFAULT_OFFSET_X;
    let chosenDy = DEFAULT_OFFSET_Y;

    if (cand.marker.id !== selectedId && setEntityPixelOffset) {
      for (let k = 0; k < LOCAL_STAGGER_OFFSETS.length; k++) {
        const [dx, dy] = LOCAL_STAGGER_OFFSETS[k];
        const testX = cand.screenX + dx;
        const testY = cand.screenY - (dy - DEFAULT_OFFSET_Y);
        let collides = false;
        for (let p = 0; p < _placedBoxes.length; p++) {
          const placed = _placedBoxes[p];
          if (boxesOverlap(testX, testY, cand.boxW, cand.boxH, placed.x, placed.y, placed.width, placed.height)) {
            collides = true;
            break;
          }
        }
        if (!collides) {
          chosenDx = dx;
          chosenDy = dy;
          break;
        }
      }
    }

    const finalX = cand.screenX + chosenDx;
    const finalY = cand.screenY - (chosenDy - DEFAULT_OFFSET_Y);
    _placedBoxes.push({
      id: cand.marker.id,
      x: finalX,
      y: finalY,
      width: cand.boxW,
      height: cand.boxH,
    });
    setEntityPixelOffset?.(cand.marker.id, chosenDx, chosenDy);
    pushVisibleBox(cand.marker, cand.screenX, cand.screenY, chosenDx, chosenDy);
    setEntityVisibility(cand.marker.id, true);
  }
}
