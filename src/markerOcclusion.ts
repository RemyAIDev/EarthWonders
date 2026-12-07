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
      // 容错后备：按标准 WGS84 椭球计算坐标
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
  /** 可选：动态调整地标标签屏幕像素偏移 [dx, dy]（+dx 向右，+dy 向上，默认 [0, 8]） */
  setEntityPixelOffset?: (id: string, dx: number, dy: number) => void;
  rightOcclusionWidth?: number;
  /** 当前帧时间戳（毫秒），用于太空/中空视角下同城聚合标签的自动轮播切换 */
  nowMs?: number;
  /** 当指针悬停在地标标签上时暂停聚合轮播，避免点击瞬间标签跳走 */
  pauseClusterCycle?: boolean;
  /** 聚合标签轮播间隔（毫秒），默认 3200ms */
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

/** 近景同城重叠加标签错位避让候选偏移 [dx, dy]（+dy 为屏幕向上） */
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

// 悬停暂停时的轮播步进冻结状态
let _frozenCycleStep = 0;
let _lastActiveStep = 0;

/**
 * 返回最近一帧通过遮挡与剔除测试的可见地标标签屏幕包围盒列表
 */
export function getVisibleMarkerBoxes(): readonly VisibleMarkerScreenBox[] {
  return _visibleBoxes;
}

/**
 * 基于当前帧可见地标标签做 2D 屏幕点击/悬停命中检测（仅检测可见标签，绝不误点背面或隐藏标签）
 * 若有多个可见标签覆盖同一点击点，优先返回非当前地标且距离点击点最近的标签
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
  // anchor: "bottom", pixelOffset: [offsetX, offsetY]（+offsetY 为屏幕向上，DOM Y 向下）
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
 * 计算地表背面地平线剔除、太空视角同城聚合轮播与近景防重叠错位排布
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
  // 当相机距离地心大于 9500km 时认定为太空概览；距离地心大于 6450km（离地 > ~70km，含飞行中）即启用聚合防碰撞
  const isSpaceOrGlobalView = camDistToEarth > 9500000;
  const shouldCheckCollision = camDistToEarth > 6450000;

  // 维护太空/中空视角下同城聚合标签的轮播步进（悬停时冻结，避免点击前跳走）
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

  // 优先级排序：选中的地标排最前，其次为当前分类，最后按索引顺序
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

  // 阶段 1：分类过滤、背面地平线剔除、视锥裁剪与右侧面板遮挡过滤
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

    // 近地同城/都市圈视角下（~160 km 局部地平圈内），豁免背面地平线剔除，防止仰望超高层地标被误杀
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

  // 阶段 2A：太空/高空视角（离地 > 70km）—— 对重叠的邻近地标簇执行自动轮播切换，避免永久隐藏同城地标
  if (shouldCheckCollision) {
    const n = _candidates.length;
    const visited = new Uint8Array(n);

    for (let i = 0; i < n; i++) {
      if (visited[i]) continue;
      // BFS 找出互相碰撞的邻近地标簇（例如迪拜 3 地标、巴黎 3 地标、伦敦 2 地标、纽约 2 地标）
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

      // 簇内按稳定序号排序，确保轮播顺序始终一致
      clusterIndices.sort((ia, ib) => _candidates[ia].marker.index - _candidates[ib].marker.index);

      // 若当前选中的地标在簇内则优先固定展示它；否则按时间步进轮播展示簇内每个地标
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

  // 阶段 2B：近景/同城视角（离地 <= 70km）—— 全部邻近地标保持可见，若屏幕标签重叠则自动错位避让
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
