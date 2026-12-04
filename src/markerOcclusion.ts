import * as THREE from "three";
import type tellux from "tellux";
import type { Wonder } from "./wonders";

export interface LandmarkMarkerInfo {
  id: string;
  index: number;
  category: string;
  nameZh: string;
  position: THREE.Vector3;
  normal: THREE.Vector3;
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
  rightOcclusionWidth?: number;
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

const _camPos = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _tempDir = new THREE.Vector3();
const _tempProj = new THREE.Vector3();
const _placedBoxes: PlacedScreenBox[] = [];
const _visibleBoxes: VisibleMarkerScreenBox[] = [];
const _sortedMarkers: LandmarkMarkerInfo[] = [];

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

/**
 * 计算地表背面地平线剔除与屏幕空间避让（复用模块级向量与缓存列表，避免逐帧 GC）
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
    rightOcclusionWidth = 0,
  } = options;

  if (canvasWidth <= 0 || canvasHeight <= 0) return;

  camera.getWorldPosition(_camPos);

  const camDistToEarth = _camPos.length();
  if (camDistToEarth > 0.001) {
    _camDir.copy(_camPos).divideScalar(camDistToEarth);
  } else {
    _camDir.set(0, 0, 1);
  }
  // 当相机距离地心大于 9500km 时认定为太空概览；距离地心大于 6450km（离地 > ~70km，含飞行中）即启用标签防碰撞避让
  const isSpaceOrGlobalView = camDistToEarth > 9500000;
  const shouldCheckCollision = camDistToEarth > 6450000;

  // 待放置与已放置屏幕标签框 (用于 2D 碰撞避让)
  _placedBoxes.length = 0;
  _visibleBoxes.length = 0;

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

  for (const marker of _sortedMarkers) {
    // 1. 分类过滤
    if (activeCategory !== "all" && marker.category !== activeCategory && marker.id !== selectedId) {
      setEntityVisibility(marker.id, false);
      continue;
    }

    // 2. 地球背面地平线剔除 (Backface Horizon Culling)
    // 视线向量从地标指向相机：V = Cam - Pos
    _tempDir.copy(_camPos).sub(marker.position);
    const distToCam = _tempDir.length();
    if (distToCam > 0.001) {
      _tempDir.divideScalar(distToCam); // 归一化视线方向
    }

    // 近地同城/都市圈视角下，若相机海拔低于邻近超高层地标（如从未来博物馆/帆船酒店仰望 850m 哈利法塔），
    // V = Cam - Pos 会明显向下倾斜导致 normal·V 为负，不能误判为地球背面。
    // 当地标与相机地心夹角在 ~1.45°（约 160 km 局部地平圈）以内时，豁免背面地平线剔除。
    const isNearLocalHorizon = !isSpaceOrGlobalView && marker.normal.dot(_camDir) >= 0.99968;

    // 地表法线与视线向量的点积
    // 太空概览下提高地平边缘留白阈值（0.18），避免斯瓦尔巴等极高纬标签贴坐在地球顶部轮廓线上
    const horizonThreshold = isSpaceOrGlobalView ? 0.18 : -0.04;
    const cosAngle = marker.normal.dot(_tempDir);
    if (!isNearLocalHorizon && cosAngle <= horizonThreshold && marker.id !== selectedId) {
      setEntityVisibility(marker.id, false);
      continue;
    }

    // 3. 投影到视口屏幕坐标
    _tempProj.copy(marker.position).project(camera);

    // 在相机视锥背面（NDC z > 1 或 z < -1）
    if (_tempProj.z < -1.0 || _tempProj.z > 1.0) {
      setEntityVisibility(marker.id, false);
      continue;
    }

    const screenX = (_tempProj.x * 0.5 + 0.5) * canvasWidth;
    const screenY = (-_tempProj.y * 0.5 + 0.5) * canvasHeight;

    // 超出屏幕边界安全边距
    if (screenX < -40 || screenX > canvasWidth + 40 || screenY < -40 || screenY > canvasHeight + 40) {
      setEntityVisibility(marker.id, false);
      continue;
    }

    // 4. 右侧侧边栏遮挡避让（当景点面板在右侧展开时，防止地表边缘标签被切断）
    if (isSpaceOrGlobalView && marker.id !== selectedId && rightOcclusionWidth > 0) {
      if (screenX > canvasWidth - rightOcclusionWidth - 24) {
        setEntityVisibility(marker.id, false);
        continue;
      }
    }

    // 5. 太空概览与飞行途中的 2D 屏幕碰撞避让（按实际中文标签长度估算宽度）
    if (shouldCheckCollision) {
      const boxW = Math.max(124, Math.min(230, marker.nameZh.length * 14 + 48));
      const boxH = 36;

      if (marker.id !== selectedId) {
        let collides = false;
        for (const placed of _placedBoxes) {
          const minDx = (boxW + placed.width) * 0.52;
          const minDy = (boxH + placed.height) * 0.52;
          if (Math.abs(screenX - placed.x) < minDx && Math.abs(screenY - placed.y) < minDy) {
            collides = true;
            break;
          }
        }
        if (collides) {
          setEntityVisibility(marker.id, false);
          continue;
        }
      }

      _placedBoxes.push({
        id: marker.id,
        x: screenX,
        y: screenY,
        width: boxW,
        height: boxH,
      });
    }

    // 记录可见标签的屏幕点击命中区域（anchor: "bottom", pixelOffset: [0, 8]，胶囊位于锚点正上方并留适度点击容差）
    const hitW = Math.max(116, Math.min(240, marker.nameZh.length * 14 + 52));
    const hitH = 38;
    _visibleBoxes.push({
      id: marker.id,
      x: screenX,
      y: screenY,
      left: screenX - hitW * 0.5 - 6,
      right: screenX + hitW * 0.5 + 6,
      top: screenY - hitH - 12,
      bottom: screenY + 10,
    });

    // 通过所有测试：显示该标签
    setEntityVisibility(marker.id, true);
  }
}
