import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import { type Mat, box, trapDoorGeo, stone } from "./_shared";

/**
 * 归一化 ExtrudeGeometry 世界尺度 UV，避免山墙与太阳神庙弧墙贴图失真
 */
function scaleWorldUvs(geo: THREE.BufferGeometry, metersPerTile: number): void {
  const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
  if (!uv) return;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / metersPerTile, uv.getY(i) / metersPerTile);
  }
  uv.needsUpdate = true;
}

/**
 * 程序化生成 1024×1024 印加多边形干砌安第斯花岗岩贴图与同步凹凸贴图
 * （还原实景风化灰石、潮湿深暗砖缝、自然滋生的砖缝青苔与安第斯高原地衣）
 */
function makeIncaGraniteMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  if (typeof document === "undefined") return null;
  const size = 1024;
  const cv = document.createElement("canvas");
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext("2d");

  const bcv = document.createElement("canvas");
  bcv.width = size;
  bcv.height = size;
  const bctx = bcv.getContext("2d");
  if (!ctx || !bctx) return null;

  ctx.fillStyle = "#363b2b";
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#181818";
  bctx.fillRect(0, 0, size, size);

  let s = 4129;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const rowCount = 18;
  const rowHeights: number[] = [];
  let sumH = 0;
  for (let r = 0; r < rowCount; r++) {
    const h = 44 + (r % 3 === 0 ? 18 : 0) + rand() * 14;
    rowHeights.push(h);
    sumH += h;
  }

  const jointYs: number[] = [];
  const jointRects: Array<{ x: number; y: number; w: number; h: number }> = [];

  let curY = 0;
  for (let r = 0; r < rowCount; r++) {
    const rh = (rowHeights[r] / sumH) * size;
    jointYs.push(curY);
    let curX = -(r % 2) * 34;
    while (curX < size) {
      const bw = 62 + rand() * 66;
      const jx0 = (rand() - 0.5) * 4.5;
      const jx1 = (rand() - 0.5) * 4.5;
      const jy0 = (rand() - 0.5) * 2.8;
      const jy1 = (rand() - 0.5) * 2.8;

      const x0 = curX + 2.6;
      const x1 = curX + bw - 2.6;
      const y0 = curY + 2.6;
      const y1 = curY + rh - 2.6;

      const base = 154 + Math.round((rand() - 0.5) * 26);
      const warm = Math.round((rand() - 0.5) * 10);
      const ageDark = rand() < 0.24 ? -14 : 0;
      const mossTint = rand() < 0.32 ? 8 : 0;

      const drawPoly = (target: CanvasRenderingContext2D, fill: string, inset = 0) => {
        target.fillStyle = fill;
        target.beginPath();
        target.moveTo(x0 + jx0 + inset, y0 + jy0 + inset);
        target.lineTo(x1 + jx1 - inset, y0 - jy0 + inset);
        target.lineTo(x1 - jx1 - inset, y1 + jy1 - inset);
        target.lineTo(x0 - jx0 + inset, y1 - jy1 - inset);
        target.closePath();
        target.fill();
      };

      drawPoly(
        ctx,
        `rgb(${base - 24 + warm + ageDark},${base - 20 + mossTint + ageDark},${base - 30 + ageDark})`,
        0,
      );
      drawPoly(
        ctx,
        `rgb(${base + warm + ageDark},${base + mossTint + ageDark},${base - 10 + ageDark})`,
        4.0,
      );

      if (rand() < 0.45) {
        const gY = ctx.createLinearGradient(0, y0, 0, y1);
        gY.addColorStop(0, "rgba(42, 46, 34, 0.22)");
        gY.addColorStop(0.35, "rgba(42, 46, 34, 0.0)");
        gY.addColorStop(1, "rgba(38, 44, 30, 0.14)");
        drawPoly(ctx, gY as unknown as string, 2.0);
      }

      const bv = 192 + Math.round((rand() - 0.5) * 34);
      drawPoly(bctx, `rgb(${bv - 52},${bv - 52},${bv - 52})`, 0);
      drawPoly(bctx, `rgb(${bv},${bv},${bv})`, 4.5);

      jointRects.push({ x: curX, y: curY, w: bw, h: rh });
      curX += bw;
    }
    curY += rh;
  }

  // 砖缝青苔
  for (const jr of jointRects) {
    if (rand() < 0.72) {
      const mx = jr.x + rand() * jr.w;
      const my = jr.y + (rand() - 0.5) * 4;
      const rx = 10 + rand() * 24;
      const ry = 3.5 + rand() * 7.5;
      const grad = ctx.createRadialGradient(mx, my, 1, mx, my, rx);
      const isDeep = rand() < 0.5;
      grad.addColorStop(0, isDeep ? "rgba(64, 84, 40, 0.62)" : "rgba(92, 112, 56, 0.52)");
      grad.addColorStop(0.55, isDeep ? "rgba(74, 92, 46, 0.28)" : "rgba(104, 120, 66, 0.22)");
      grad.addColorStop(1, "rgba(74, 92, 46, 0)");
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (rand() < 0.55) {
      const mx = jr.x + (rand() - 0.5) * 4;
      const my = jr.y + rand() * jr.h;
      const rad = 5 + rand() * 11;
      const grad = ctx.createRadialGradient(mx, my, 1, mx, my, rad);
      grad.addColorStop(0, "rgba(58, 78, 36, 0.55)");
      grad.addColorStop(1, "rgba(58, 78, 36, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mx, my, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const jy of jointYs) {
    ctx.fillStyle = "rgba(44, 52, 34, 0.28)";
    ctx.fillRect(0, jy - 1, size, 2.5);
  }

  for (let i = 0; i < 110; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 8 + rand() * 24;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, rad);
    if (i % 3 === 0) {
      grad.addColorStop(0, "rgba(136, 134, 96, 0.22)");
      grad.addColorStop(1, "rgba(136, 134, 96, 0)");
    } else {
      grad.addColorStop(0, "rgba(86, 102, 64, 0.24)");
      grad.addColorStop(1, "rgba(86, 102, 64, 0)");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 2400; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 1 + rand() * 2.5;
    ctx.fillStyle = i % 3 === 0 ? "rgba(48,48,40,0.16)" : "rgba(218,214,204,0.11)";
    ctx.fillRect(px, py, r, r);
  }

  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bcv);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/**
 * 露天断壁残垣印加花岗岩石墙院落（无屋顶、高密度多院落排布、带标志性三角山墙残尖与梯形门窗）
 */
function ruinedStoneBlock(
  parent: THREE.Object3D,
  wallMat: Mat,
  altMat: Mat,
  floorMat: Mat,
  darkMat: Mat,
  w: number,
  d: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  seed: number,
) {
  const g = new THREE.Group();
  const t = 0.56;

  box(g, floorMat, w - 0.35, 0.22, d - 0.35, 0, 0, 0);

  const hFL = h * (0.76 + (seed % 3) * 0.08);
  const hFR = h * (0.66 + ((seed + 1) % 3) * 0.09);
  const lw = w * 0.37;
  const rw = w * 0.37;
  box(g, wallMat, lw, hFL, t, -w / 2 + lw / 2, 0, d / 2 - t / 2);
  box(g, altMat, rw, hFR, t, w / 2 - rw / 2, 0, d / 2 - t / 2);
  if (seed % 2 === 0) {
    box(g, wallMat, w * 0.34, 0.56, t, 0, Math.min(hFL, hFR) - 0.56, d / 2 - t / 2);
  }

  const segs = 3;
  const sw = w / segs;
  for (let i = 0; i < segs; i++) {
    const ratio = 0.56 + (((seed + i * 2) % 4) / 3) * 0.4;
    const sh = h * ratio;
    const sx = -w / 2 + sw * (i + 0.5);
    box(g, i % 2 === 0 ? wallMat : altMat, sw - 0.06, sh, t, sx, 0, -d / 2 + t / 2);
    if (sh > 2.2 && i === 1) {
      const win = new THREE.Mesh(trapDoorGeo(1.0, 0.72, 1.25, 0.28), darkMat);
      win.position.set(sx, 1.05, -d / 2 + t + 0.02);
      g.add(win);
    }
  }

  for (const side of [-1, 1] as const) {
    const sx = side * (w / 2 - t / 2);
    const hasGable = (seed + (side > 0 ? 1 : 0)) % 4 !== 0;
    if (hasGable) {
      const shape = new THREE.Shape();
      const hd = d / 2;
      const eaveH = h * 0.82;
      const peakH = h * 1.3;
      shape.moveTo(-hd, 0);
      shape.lineTo(hd, 0);
      shape.lineTo(hd, eaveH);
      shape.lineTo(0, peakH);
      shape.lineTo(-hd, eaveH * 0.94);
      shape.closePath();
      const sGeo = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
      sGeo.rotateY(Math.PI / 2);
      scaleWorldUvs(sGeo, 4.2);
      const gable = new THREE.Mesh(sGeo, side < 0 ? wallMat : altMat);
      gable.position.set(sx - t / 2, 0, 0);
      gable.userData.keepUv = true;
      g.add(gable);
    } else {
      box(g, altMat, t, h * 0.62, d * 0.48, sx, 0, -d * 0.24);
      box(g, wallMat, t, h * 0.38, d * 0.44, sx, 0, d * 0.24);
    }
  }

  if (w >= 8.5) {
    box(g, altMat, t * 0.78, h * 0.56, d * 0.78, (seed % 2 === 0 ? -0.15 : 0.15) * w, 0, 0);
  }
  if (d >= 8.2) {
    box(g, wallMat, w * 0.72, h * 0.48, t * 0.78, 0, 0, (seed % 2 === 0 ? -0.14 : 0.14) * d);
  }

  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
}

/**
 * 茅草顶守卫小屋 / 登山口印加小屋
 */
function thatchedIncaHut(
  parent: THREE.Object3D,
  wallMat: Mat,
  thatchMat: Mat,
  darkMat: Mat,
  w: number,
  d: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
) {
  const g = new THREE.Group();
  box(g, wallMat, w, h, d, 0, 0, 0);
  const door = new THREE.Mesh(trapDoorGeo(1.1, 0.8, 1.8, 0.25), darkMat);
  door.position.set(0, 0.9, d / 2 + 0.04);
  g.add(door);
  const roofH = h * 0.78;
  const roofGeo = new THREE.ConeGeometry(Math.hypot(w, d) * 0.58, roofH, 4);
  roofGeo.rotateY(Math.PI / 4);
  roofGeo.scale(w / Math.max(w, d), 1, d / Math.max(w, d));
  const roof = new THREE.Mesh(roofGeo, thatchMat);
  roof.position.set(0, h + roofH / 2 - 0.15, 0);
  g.add(roof);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
}

/**
 * 带印加花岗岩挡土墙的绿草梯田层
 */
function steppedTerrace(
  parent: THREE.Object3D,
  turfMat: Mat,
  wallMat: Mat,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  rimH = 0.15,
) {
  const g = new THREE.Group();
  box(g, turfMat, w - 0.55, h, d - 0.55, 0, 0, 0);
  box(g, wallMat, w, h + rimH, 0.68, 0, 0, d / 2 - 0.34);
  box(g, wallMat, w, h + rimH * 0.7, 0.62, 0, 0, -d / 2 + 0.31);
  box(g, wallMat, 0.68, h + rimH * 0.85, d, -w / 2 + 0.34, 0, 0);
  box(g, wallMat, 0.68, h + rimH * 0.85, d, w / 2 - 0.34, 0, 0);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
}

/**
 * 程序化生成安第斯山脊绿峰（瓦伊纳比丘 / 瓦丘比丘）
 */
function makeAndeanPeakGeo(
  radius: number,
  height: number,
  radialSegs = 28,
  heightSegs = 14,
  seed = 1,
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const hFrac = (y + height / 2) / height;
    const ang = Math.atan2(z, x);
    const ridge =
      Math.sin(ang * 3 + seed * 1.7 + hFrac * 2.4) * 0.16 +
      Math.cos(ang * 5 - seed * 2.3 + hFrac * 3.1) * 0.09 +
      Math.sin(ang * 7 + hFrac * 5.0) * 0.04;
    const scale = (1 + ridge) * (1 - Math.pow(hFrac, 1.8) * 0.12);
    pos.setX(i, x * scale * 1.12);
    pos.setZ(i, z * scale * 0.88);
    if (hFrac > 0.88) {
      pos.setX(i, pos.getX(i) + (hFrac - 0.88) * 12);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * 独立安第斯云雾林孤树（圣广场实景标志性点缀）
 */
function addAndeanTree(
  parent: THREE.Object3D,
  trunkMat: Mat,
  canopyMat: Mat,
  x: number,
  y: number,
  z: number,
  scale = 1.0,
) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * scale, 0.4 * scale, 2.6 * scale, 6), trunkMat);
  trunk.position.y = 1.3 * scale;
  g.add(trunk);
  for (const [ox, oy, oz, r] of [
    [0, 3.4, 0, 2.0],
    [-1.1, 2.9, 0.6, 1.4],
    [1.0, 3.0, -0.5, 1.5],
  ]) {
    const c = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), canopyMat);
    c.position.set(ox * scale, oy * scale, oz * scale);
    c.scale.set(1.15, 0.78, 1.15);
    c.userData.skipLines = true;
    g.add(c);
  }
  g.position.set(x, y, z);
  parent.add(g);
}

/**
 * 马丘比丘（Machu Picchu）实景平衡与热点精准锚定版：
 * - 100% 精确对齐 hotspots.ts 三大热点坐标：
 *   1) 拴日石天象观测台 [-28, 30, -22]
 *   2) 太阳神庙弧形神墙 [-25, 25, 10]
 *   3) 立体农业梯田群   [-14, 16, 48]
 * - 保留饱满密集、层次丰富的印加无顶石墙院落群（西侧王室/神圣区 18 组 + 东侧城市居住区 17 组），同时留出疏朗开阔的中央圣广场大草坪与碎石步道
 * - 克制梯田体量与坡度衔接：南端 5 层自然跌落农业梯田 + 西崖 4 层紧贴陡坡梯田 + 西北 4 层鞍部梯田，绝不喧宾夺主，且零山体穿模
 */
export function createMachuPicchu(kit: SurfaceKit) {
  const root = new THREE.Group();

  const incaMaps = makeIncaGraniteMaps();
  const makeGraniteMat = (tint: number, roughness: number, bumpScale: number) => {
    if (!incaMaps) {
      return mapped(kit.colosseum, { color: tint, roughness, metersPerTile: 3.4, bumpScale });
    }
    const mat = new THREE.MeshStandardMaterial({
      color: tint,
      map: incaMaps.map,
      bumpMap: incaMaps.bumpMap,
      bumpScale,
      roughness,
      metalness: 0.03,
    });
    mat.userData.metersPerTile = 4.2;
    return mat;
  };

  const grass = mapped(kit.grass, { color: 0x5c8437, roughness: 0.94, metersPerTile: 9, bumpScale: 0.18 });
  const grassBright = mapped(kit.grass, { color: 0x6f9941, roughness: 0.92, metersPerTile: 8, bumpScale: 0.16 });
  const grassMeadow = mapped(kit.grass, { color: 0x779e49, roughness: 0.92, metersPerTile: 10, bumpScale: 0.14 });
  const trailMat = stone(0xb2a788, 0.95, 0.02);
  const graniteLight = makeGraniteMat(0xd4d0c4, 0.88, 0.64);
  const graniteMid = makeGraniteMat(0xbcb8ab, 0.91, 0.7);
  const graniteDark = makeGraniteMat(0x9b978b, 0.94, 0.76);
  const darkShadow = stone(0x36352e, 0.96, 0.02);
  const thatchMat = stone(0x8c7b56, 0.95, 0.02);
  const trunkMat = stone(0x524231, 0.94, 0.02);
  const canopyMat = stone(0x365f2b, 0.92, 0.02);
  const slopeGreen = mapped(kit.grass, { color: 0x3b5b2a, roughness: 0.95, metersPerTile: 12, bumpScale: 0.5 });
  const peakMat = mapped(kit.grass, { color: 0x325226, roughness: 0.94, metersPerTile: 14, bumpScale: 0.65 });
  const peakCliffMat = mapped(kit.grass, { color: 0x5b6355, roughness: 0.95, metersPerTile: 16, bumpScale: 0.82 });

  // =========================================================================
  // 1. 狭长山脊基座坡体（严格低于全部梯田与台地，顺南坡与东崖自然收坡，绝不吞没梯田）
  // =========================================================================
  const ridgeBaseGeo = new THREE.CylinderGeometry(48, 68, 9.0, 32, 4);
  const rPos = ridgeBaseGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const y = rPos.getY(i);
    const z = rPos.getZ(i);
    const ang = Math.atan2(z, x);
    const n = 1 + Math.sin(ang * 3 + y * 0.15) * 0.05;
    const sx = x * n * 0.95;
    const sz = z * n * 1.46;
    rPos.setX(i, sx);
    rPos.setZ(i, sz);

    const hFrac = (y + 4.5) / 9.0;
    if (hFrac > 0.02) {
      const worldZ = sz + 4;
      let targetTop = 8.4; // 严格低于东侧下阶 9.4m 与前景梯田
      if (worldZ > 36) {
        const tSouth = THREE.MathUtils.clamp((worldZ - 36) / 36, 0, 1);
        targetTop = THREE.MathUtils.lerp(8.4, 1.6, tSouth);
      }
      if (sx > 26) {
        const tEast = THREE.MathUtils.clamp((sx - 26) / 26, 0, 1);
        targetTop = Math.min(targetTop, THREE.MathUtils.lerp(8.4, 4.4, tEast));
      } else if (sx < -36) {
        const tWest = THREE.MathUtils.clamp((-36 - sx) / 24, 0, 1);
        targetTop = Math.min(targetTop, THREE.MathUtils.lerp(8.4, 3.2, tWest));
      }
      rPos.setY(i, targetTop * hFrac - 4.5);
    }
  }
  ridgeBaseGeo.computeVertexNormals();
  const ridgeBase = new THREE.Mesh(ridgeBaseGeo, slopeGreen);
  ridgeBase.position.set(0, 4.5, 4);
  ridgeBase.userData.skipLines = true;
  root.add(ridgeBase);

  // =========================================================================
  // 2. 中央疏朗圣广场大草坪带（较旧版放宽至 22–24 m，留出标志性开放绿坪与西缘碎石步道）
  // =========================================================================
  steppedTerrace(root, grassMeadow, graniteLight, 23, 15.2, 20, 2, 0, 22, 0, 0.12);
  steppedTerrace(root, grassBright, graniteLight, 24, 14.0, 22, 1.5, 0, 2, 0, 0.12);
  steppedTerrace(root, grassMeadow, graniteLight, 24, 12.8, 22, 1, 0, -19, 0, 0.12);
  steppedTerrace(root, grassBright, graniteLight, 21, 11.6, 18, 0.5, 0, -37, 0, 0.12);

  // 圣广场西缘四段逐级贴合的土黄碎石步道
  for (const [tx, ty, tz, tlen] of [
    [-8.2, 15.24, 22, 19.6],
    [-9.2, 14.04, 2, 21.6],
    [-9.6, 12.84, -19, 21.6],
    [-8.6, 11.64, -37, 17.6],
  ]) {
    box(root, trailMat, 1.6, 0.12, tlen, tx, ty, tz);
  }
  // 圣广场标志性孤树
  addAndeanTree(root, trunkMat, canopyMat, 9.2, 14.0, -4, 1.05);
  addAndeanTree(root, trunkMat, canopyMat, -6.4, 12.8, -24, 0.85);

  // =========================================================================
  // 3. 西侧高位王室与神圣城区（饱满密集院落群 + 精确锚定太阳神庙 [-25,25,10] 与拴日石 [-28,30,-22]）
  // =========================================================================
  steppedTerrace(root, grass, graniteMid, 14.5, 16.6, 70, -14.5, 0, 4);
  steppedTerrace(root, grassBright, graniteLight, 14.5, 19.6, 66, -26.5, 0, 5);
  steppedTerrace(root, grass, graniteMid, 11.5, 22.4, 44, -36.5, 0, 4);

  // 西区下阶 6 座密集断壁院落（紧邻圣广场步道西侧，呈清晰印加院落网格）
  const westLowerZ = [32, 22, 12, 1, -10, -21];
  westLowerZ.forEach((z, idx) => {
    ruinedStoneBlock(
      root,
      idx % 2 === 0 ? graniteLight : graniteMid,
      graniteDark,
      grass,
      darkShadow,
      10.8,
      8.2,
      4.4 + (idx % 3) * 0.45,
      -14.5,
      16.6,
      z,
      (idx % 2 === 0 ? 1 : -1) * 0.03,
      10 + idx,
    );
  });

  // 西区中阶 4 座王室院落 + 太阳神庙（精确锚定 x=-25, z=10）+ 三窗神庙（x=-25, z=-11）
  const westMidZ = [31, 21, 10, -1, -11, -22];
  westMidZ.forEach((z, idx) => {
    if (idx === 2 || idx === 4 || idx === 5) return; // 留给太阳神庙、三窗神庙与拴日石
    ruinedStoneBlock(
      root,
      idx % 2 === 0 ? graniteMid : graniteLight,
      graniteDark,
      grassBright,
      darkShadow,
      11.4,
      8.6,
      4.7 + (idx % 2) * 0.5,
      -26,
      19.6,
      z,
      (idx % 2 === 0 ? -1 : 1) * 0.04,
      30 + idx,
    );
  });

  // 太阳神庙（Torreón，精确对齐热点 [-25, 25, 10]）
  const sun = new THREE.Group();
  const arcShape = new THREE.Shape();
  arcShape.absarc(0, 0, 5.6, 0, Math.PI * 1.28, false);
  arcShape.absarc(0, 0, 4.85, Math.PI * 1.28, 0, true);
  arcShape.closePath();
  const arcGeo = new THREE.ExtrudeGeometry(arcShape, { depth: 5.8, bevelEnabled: false, curveSegments: 24 });
  arcGeo.rotateX(-Math.PI / 2);
  scaleWorldUvs(arcGeo, 4.2);
  const arcMesh = new THREE.Mesh(arcGeo, graniteLight);
  arcMesh.userData.keepUv = true;
  sun.add(arcMesh);
  for (const ang of [-0.45, 0.45]) {
    const win = new THREE.Mesh(trapDoorGeo(1.4, 0.95, 1.9, 0.4), darkShadow);
    win.position.set(Math.sin(ang) * 5.35, 2.8, -Math.cos(ang) * 5.35);
    win.rotation.y = -ang;
    sun.add(win);
  }
  box(sun, graniteDark, 5.2, 1.8, 5.2, 0, 0, 0.8);
  sun.position.set(-25, 19.6, 10);
  root.add(sun);

  // 三窗神庙（紧邻神圣广场，东向俯瞰圣广场）
  const three = new THREE.Group();
  box(three, graniteLight, 13.0, 5.6, 1.4, 0, 0, 0);
  for (const wx of [-4.0, 0, 4.0]) {
    const w = new THREE.Mesh(trapDoorGeo(2.0, 1.4, 2.8, 0.5), darkShadow);
    w.position.set(wx, 1.4, -0.58);
    three.add(w);
  }
  box(three, graniteMid, 1.3, 4.4, 6.0, -5.8, 0, 3.0);
  box(three, graniteDark, 1.3, 3.2, 4.6, 5.8, 0, 2.3);
  three.position.set(-25, 19.6, -11);
  root.add(three);

  // 西区顶阶 3 座高位石墙院落 + 拴日石天文高台（精确对齐热点 [-28, 30, -22]）
  for (const [idx, z] of [22, 11, 0].entries()) {
    ruinedStoneBlock(
      root,
      graniteLight,
      graniteMid,
      grass,
      darkShadow,
      9.2,
      8.2,
      4.2 + (idx % 2) * 0.45,
      -36.5,
      22.4,
      z,
      0.04,
      50 + idx,
    );
  }
  const inti = new THREE.Group();
  box(inti, graniteMid, 13.0, 2.0, 13.0, 0, 0, 0);
  box(inti, graniteLight, 9.4, 1.8, 9.4, 0, 2.0, 0);
  box(inti, graniteMid, 6.0, 1.5, 6.0, 0, 3.8, 0);
  box(inti, graniteLight, 2.4, 1.6, 2.4, 0, 5.3, 0);
  box(inti, graniteLight, 0.9, 1.6, 0.9, 0, 6.9, 0);
  inti.position.set(-28, 22.4, -22);
  root.add(inti);

  // =========================================================================
  // 4. 东侧主城区建筑群（3 级阶梯饱满排布：三门广场 + Ayllu 居住区 + 临崖残墙）
  // =========================================================================
  steppedTerrace(root, grass, graniteLight, 15.5, 13.8, 72, 21.5, 0, -2);
  steppedTerrace(root, grassBright, graniteMid, 13.5, 11.2, 64, 34.5, 0, -4);
  steppedTerrace(root, grass, graniteDark, 9.0, 9.4, 42, 43.5, 0, -6);

  // 东区上阶 7 座密集院落
  const eastUpperZ = [28, 18, 8, -2, -12, -22, -32];
  eastUpperZ.forEach((z, idx) => {
    ruinedStoneBlock(
      root,
      idx % 2 === 0 ? graniteLight : graniteMid,
      graniteDark,
      grassBright,
      darkShadow,
      11.6,
      8.4,
      4.3 + (idx % 3) * 0.45,
      21.5,
      13.8,
      z,
      -0.03,
      70 + idx,
    );
  });

  // 东区中阶 6 座阶梯院落
  const eastMidZ = [21, 11, 1, -9, -19, -29];
  eastMidZ.forEach((z, idx) => {
    ruinedStoneBlock(
      root,
      idx % 2 === 0 ? graniteMid : graniteLight,
      graniteDark,
      grass,
      darkShadow,
      10.4,
      8.0,
      3.9 + (idx % 2) * 0.45,
      34.5,
      11.2,
      z,
      -0.05,
      90 + idx,
    );
  });

  // 东区临崖外缘 3 座小巧石院（强化东侧层层跌落的古城层次）
  for (const [idx, z] of [8, -5, -18].entries()) {
    ruinedStoneBlock(
      root,
      graniteDark,
      graniteMid,
      grass,
      darkShadow,
      7.2,
      7.4,
      3.4,
      43.2,
      9.4,
      z,
      -0.06,
      105 + idx,
    );
  }

  // =========================================================================
  // 5. 克制、贴合实景比例的梯田系统（精确锚定热点 [-14, 16, 48]，不喧宾夺主）
  // =========================================================================
  // A. 南端前景 5 层农业梯田（z = 42 -> 60，宽幅自然收窄，热点 [-14, 16, 48] 稳落于梯田群正中）
  for (let i = 0; i < 5; i++) {
    steppedTerrace(
      root,
      i % 2 === 0 ? grassMeadow : grass,
      i % 2 === 0 ? graniteLight : graniteMid,
      68 - i * 4.5,
      14.4 - i * 2.1,
      5.2,
      -4 + i * 1.4,
      0,
      42.5 + i * 4.4,
      -0.06,
    );
  }
  // 前景西南角经典茅草顶守卫小屋（Casa del Guardián）+ 邻侧 2 组守卫残墙
  thatchedIncaHut(root, graniteLight, thatchMat, darkShadow, 6.8, 4.4, 3.2, -26, 14.4, 42.5, 0.08);
  ruinedStoneBlock(root, graniteMid, graniteDark, grassBright, darkShadow, 10.5, 4.6, 4.0, -9, 14.4, 42.2, -0.04, 121);
  ruinedStoneBlock(root, graniteLight, graniteDark, grass, darkShadow, 10.0, 4.6, 3.8, 8, 14.4, 41.8, -0.06, 122);

  // B. 西侧紧贴陡崖的 4 层窄幅弧形梯田（点缀西崖，绝不抢占主城视觉重心）
  for (let i = 0; i < 4; i++) {
    steppedTerrace(
      root,
      i % 2 === 0 ? grass : grassBright,
      graniteMid,
      3.2,
      15.4 - i * 2.3,
      34 - i * 3.2,
      -42.5 - i * 2.6,
      0,
      8 + i * 1.4,
      0.12,
    );
  }

  // C. 西北鞍部 4 层梯田 + 北端入口残墙与茅草小屋
  for (let i = 0; i < 4; i++) {
    steppedTerrace(
      root,
      i % 2 === 0 ? grassBright : grass,
      graniteLight,
      21 - i * 2.0,
      18.0 - i * 1.9,
      4.6,
      -21 + i * 0.6,
      0,
      -34 - i * 4.4,
      0.16,
    );
  }
  ruinedStoneBlock(root, graniteLight, graniteMid, grass, darkShadow, 10.5, 7.2, 3.7, 13, 11.6, -42, 0.06, 130);
  thatchedIncaHut(root, graniteMid, thatchMat, darkShadow, 5.8, 4.0, 2.9, 1, 11.6, -44, -0.05);

  // =========================================================================
  // 6. 瓦伊纳比丘（Huayna Picchu）与左侧瓦丘比丘双峰
  // =========================================================================
  const huayna = new THREE.Group();
  const mainPeak = new THREE.Mesh(makeAndeanPeakGeo(42, 132, 30, 16, 3), peakMat);
  mainPeak.position.set(8, 64, -100);
  mainPeak.userData.skipLines = true;
  huayna.add(mainPeak);

  const leftTwinPeak = new THREE.Mesh(makeAndeanPeakGeo(24, 78, 22, 12, 7), peakMat);
  leftTwinPeak.position.set(-28, 38, -84);
  leftTwinPeak.userData.skipLines = true;
  huayna.add(leftTwinPeak);

  const eastShoulder = new THREE.Mesh(makeAndeanPeakGeo(26, 72, 20, 10, 11), peakCliffMat);
  eastShoulder.position.set(34, 34, -90);
  eastShoulder.userData.skipLines = true;
  huayna.add(eastShoulder);

  const saddle = new THREE.Mesh(makeAndeanPeakGeo(22, 34, 18, 8, 15), slopeGreen);
  saddle.position.set(-4, 15, -68);
  saddle.userData.skipLines = true;
  huayna.add(saddle);

  root.add(huayna);

  // =========================================================================
  // 7. 山脊崖边云雾林灌木点缀（严格贴合低坡脚，杜绝悬空）
  // =========================================================================
  const foliageMat = stone(0x2a4e24, 0.94, 0.02);
  const foliageGeo = new THREE.DodecahedronGeometry(2.5, 1);
  const foliageCount = 40;
  const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, foliageCount);
  const fDummy = new THREE.Object3D();
  let seed = 606;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < foliageCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -50 + (i / foliageCount) * 90 + (rand() - 0.5) * 6;
    const x = side < 0 ? -48 - rand() * 12 : 48 + rand() * 12;
    const s = 0.75 + rand() * 0.8;
    fDummy.position.set(x, 1.4 + rand() * 3.2, z);
    fDummy.scale.set(s * 1.25, s * 0.85, s * 1.25);
    fDummy.updateMatrix();
    foliageInst.setMatrixAt(i, fDummy.matrix);
  }
  foliageInst.instanceMatrix.needsUpdate = true;
  foliageInst.userData.skipLines = true;
  root.add(foliageInst);

  // =========================================================================
  // 8. 静谧星夜模式（暗夜保护：安第斯冷银蓝月光塑造梯田与圣山剪影）
  // =========================================================================
  const plazaWarm = new THREE.PointLight(0xffcb7d, 0, 140, 1.65);
  plazaWarm.position.set(0, 34, 4);
  const moonRim = new THREE.PointLight(0xa8ccff, 0, 240, 1.65);
  moonRim.position.set(16, 128, -56);
  root.add(plazaWarm, moonRim);

  root.userData.setNightMode = (isNight: boolean) => {
    plazaWarm.intensity = 0.0;
    moonRim.intensity = isNight ? 280 : 0.0;
    graniteLight.emissive.setHex(0x000000);
    graniteLight.emissiveIntensity = 0.0;
    graniteMid.emissive.setHex(0x000000);
    graniteMid.emissiveIntensity = 0.0;
    peakMat.emissive.setHex(0x000000);
    peakMat.emissiveIntensity = 0.0;
  };

  return root;
}
