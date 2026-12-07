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

  // 深色潮湿青苔砖缝底色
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

  // 砖缝青苔（沿着水平与竖直干砌石缝自然滋生的橄榄绿/深苔绿绒斑）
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
 * 露天断壁残垣印加花岗岩石墙院落（无屋顶、带标志性三角山墙残尖与梯形门窗）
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

  // 前墙 (+Z) 带梯形门洞
  const hFL = h * (0.78 + (seed % 3) * 0.07);
  const hFR = h * (0.68 + ((seed + 1) % 3) * 0.08);
  const lw = w * 0.37;
  const rw = w * 0.37;
  box(g, wallMat, lw, hFL, t, -w / 2 + lw / 2, 0, d / 2 - t / 2);
  box(g, altMat, rw, hFR, t, w / 2 - rw / 2, 0, d / 2 - t / 2);
  if (seed % 2 === 0) {
    box(g, wallMat, w * 0.34, 0.56, t, 0, Math.min(hFL, hFR) - 0.56, d / 2 - t / 2);
  }

  // 后墙 (-Z) 阶梯风化断墙 + 梯形窗
  const segs = 3;
  const sw = w / segs;
  for (let i = 0; i < segs; i++) {
    const ratio = 0.58 + (((seed + i * 2) % 4) / 3) * 0.38;
    const sh = h * ratio;
    const sx = -w / 2 + sw * (i + 0.5);
    box(g, i % 2 === 0 ? wallMat : altMat, sw - 0.06, sh, t, sx, 0, -d / 2 + t / 2);
    if (sh > 2.2 && i === 1) {
      const win = new THREE.Mesh(trapDoorGeo(1.0, 0.72, 1.25, 0.28), darkMat);
      win.position.set(sx, 1.05, -d / 2 + t + 0.02);
      g.add(win);
    }
  }

  // 左右三角石山墙残尖（世界尺度 UV + keepUv）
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

  if (w >= 9.5) {
    box(g, altMat, t * 0.78, h * 0.54, d * 0.76, (seed % 2 === 0 ? -0.16 : 0.16) * w, 0, 0);
  }

  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
}

/**
 * 茅草顶守卫小屋 / 印加岗哨（仅用于实景中保留复原草顶的 Casa del Guardián 等极少数地标小屋）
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
  // 四坡茅草顶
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
 * 带印加花岗岩挡土墙的宽幅绿草梯田层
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
  rimH = 0.16,
) {
  const g = new THREE.Group();
  box(g, turfMat, w - 0.55, h, d - 0.55, 0, 0, 0);
  box(g, wallMat, w, h + rimH, 0.72, 0, 0, d / 2 - 0.36);
  box(g, wallMat, w, h + rimH * 0.7, 0.65, 0, 0, -d / 2 + 0.32);
  box(g, wallMat, 0.72, h + rimH * 0.85, d, -w / 2 + 0.36, 0, 0);
  box(g, wallMat, 0.72, h + rimH * 0.85, d, w / 2 - 0.36, 0, 0);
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
    pos.setX(i, x * scale * 1.14);
    pos.setZ(i, z * scale * 0.88);
    if (hFrac > 0.88) {
      pos.setX(i, pos.getX(i) + (hFrac - 0.88) * 10);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * 独立安第斯云雾林树冠（用于中央圣广场边标志性孤树与外围崖壁林带）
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
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.42 * scale, 2.8 * scale, 6), trunkMat);
  trunk.position.y = 1.4 * scale;
  g.add(trunk);
  for (const [ox, oy, oz, r] of [
    [0, 3.6, 0, 2.1],
    [-1.2, 3.1, 0.7, 1.5],
    [1.1, 3.2, -0.6, 1.6],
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
 * 马丘比丘（Machu Picchu）实景航拍总平面精准重构版（严格对照 Google Maps 航拍图与守卫屋实景视角）：
 * - 狭长舒展山脊格局（南北约 205 m × 东西约 135 m），彻底告别拥挤方阵
 * - 中央偏西为宽阔疏朗的四级阶梯圣广场大草坪（Main Plaza）与西侧白灰步道，绝无西侧满铺建筑遮挡
 * - 北东侧（主广场以东）为成排规整的城市居住区与三门广场（Grupo de las Tres Portadas）
 * - 西侧仅集中排布神圣广场（三窗神庙）+ 拴日石山丘，其西侧陡崖与西北端顺山势铺开层层弧形悬崖梯田（Andenes）直通圣石
 * - 南中侧为独立成组的王室宫殿区与太阳神庙（Torreón）阶梯群落
 * - 东南侧向山谷展开大片开阔宽幅农业梯田扇面（Andenes Agrícolas），上缘点缀经典茅草顶守卫小屋（Casa del Guardián）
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

  // 自然安第斯高山草坪、石径土路与百年风化青苔花岗岩
  const grass = mapped(kit.grass, { color: 0x5c8437, roughness: 0.94, metersPerTile: 10, bumpScale: 0.18 });
  const grassBright = mapped(kit.grass, { color: 0x6f9941, roughness: 0.92, metersPerTile: 9, bumpScale: 0.16 });
  const grassMeadow = mapped(kit.grass, { color: 0x779e49, roughness: 0.92, metersPerTile: 11, bumpScale: 0.14 });
  const trailMat = stone(0xb2a788, 0.95, 0.02); // 实景自然土黄色印加碎石步道
  const graniteLight = makeGraniteMat(0xd4d0c4, 0.88, 0.64);
  const graniteMid = makeGraniteMat(0xbcb8ab, 0.91, 0.7);
  const graniteDark = makeGraniteMat(0x9b978b, 0.94, 0.76);
  const darkShadow = stone(0x36352e, 0.96, 0.02);
  const thatchMat = stone(0x8c7b56, 0.95, 0.02);
  const trunkMat = stone(0x524231, 0.94, 0.02);
  const canopyMat = stone(0x365f2b, 0.92, 0.02);
  const slopeGreen = mapped(kit.grass, { color: 0x3b5b2a, roughness: 0.95, metersPerTile: 14, bumpScale: 0.5 });
  const peakMat = mapped(kit.grass, { color: 0x325226, roughness: 0.94, metersPerTile: 16, bumpScale: 0.65 });
  const peakCliffMat = mapped(kit.grass, { color: 0x5d6456, roughness: 0.95, metersPerTile: 16, bumpScale: 0.82 });

  // =========================================================================
  // 1. 狭长舒展的安第斯山脊基座坡体（严格低于全部梯田与广场台面，顺地形向南东与东西峡谷自然跌落）
  // =========================================================================
  const ridgeBaseGeo = new THREE.CylinderGeometry(64, 92, 9.0, 36, 4);
  const rPos = ridgeBaseGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const y = rPos.getY(i);
    const z = rPos.getZ(i);
    const ang = Math.atan2(z, x);
    const n = 1 + Math.sin(ang * 3 + y * 0.14) * 0.05;
    const sx = x * n * 0.96;
    const sz = z * n * 1.48;
    rPos.setX(i, sx);
    rPos.setZ(i, sz);

    const hFrac = (y + 4.5) / 9.0;
    if (hFrac > 0.02) {
      const worldZ = sz + 12;
      let targetTop = 7.6; // 严格低于东侧下阶(8.8m)、圣广场(10.6m+)与南东农业梯田
      if (worldZ > 42) {
        const tSouth = THREE.MathUtils.clamp((worldZ - 42) / 56, 0, 1);
        targetTop = THREE.MathUtils.lerp(7.6, 1.4, tSouth);
      }
      if (sx < -32) {
        const tWest = THREE.MathUtils.clamp((-32 - sx) / 36, 0, 1);
        targetTop = Math.min(targetTop, THREE.MathUtils.lerp(7.6, 1.8, tWest));
      } else if (sx > 36) {
        const tEast = THREE.MathUtils.clamp((sx - 36) / 34, 0, 1);
        targetTop = Math.min(targetTop, THREE.MathUtils.lerp(7.6, 2.2, tEast));
      }
      rPos.setY(i, targetTop * hFrac - 4.5);
    }
  }
  ridgeBaseGeo.computeVertexNormals();
  const ridgeBase = new THREE.Mesh(ridgeBaseGeo, slopeGreen);
  ridgeBase.position.set(0, 4.5, 12);
  ridgeBase.userData.skipLines = true;
  root.add(ridgeBase);

  // =========================================================================
  // 2. 中央偏西宽阔疏朗的圣广场大草坪（Main Plaza，4 级缓坡草坪纵贯南北，宽约 32 m × 长 80 m）
  // =========================================================================
  steppedTerrace(root, grassMeadow, graniteLight, 30, 13.6, 20, -6, 0, 6, -0.04, 0.12);
  steppedTerrace(root, grassBright, graniteLight, 32, 12.6, 22, -8, 0, -14, -0.04, 0.12);
  steppedTerrace(root, grassMeadow, graniteLight, 33, 11.6, 22, -10, 0, -35, -0.04, 0.12);
  steppedTerrace(root, grassBright, graniteLight, 28, 10.6, 18, -12, 0, -54, -0.04, 0.12);

  // 圣广场西侧随四级草坪逐级贴合的碎石步道（杜绝悬空挑出）
  for (const [tx, ty, tz, tlen] of [
    [-19.2, 13.64, 6, 19.6],
    [-21.8, 12.64, -14, 21.6],
    [-24.2, 11.64, -35, 21.6],
    [-23.8, 10.64, -54, 17.6],
  ]) {
    const seg = box(root, trailMat, 1.9, 0.14, tlen, tx, ty, tz);
    seg.rotation.y = -0.04;
  }
  // 圣广场东侧经典孤树（对照 mq.jpg 中央大草坪右侧与北缘的标志性孤树）
  addAndeanTree(root, trunkMat, canopyMat, 6.5, 12.6, -18, 1.15);
  addAndeanTree(root, trunkMat, canopyMat, -18.0, 11.6, -34, 0.88);

  // =========================================================================
  // 3. 东侧主城区建筑群（Grupo de las Tres Portadas + Ayllu 居住区，位于圣广场正东侧）
  // =========================================================================
  // 广场东缘 2 级过渡绿化小梯田（航拍图主广场与东侧房群之间的清晰绿带台阶）
  steppedTerrace(root, grass, graniteMid, 5.5, 13.2, 66, 10.5, 0, -24, -0.04, 0.14);
  // 东城区上阶台地（紧邻过渡梯田，标高 14.2 m）与下阶临崖台地（标高 10.8 m）
  steppedTerrace(root, grassBright, graniteLight, 18, 14.2, 68, 22, 0, -24, -0.04);
  steppedTerrace(root, grass, graniteMid, 16, 11.2, 58, 38, 0, -20, -0.04);

  // 东城区上阶 6 座规整印加院落（Kanchas，留出清晰窄巷呼吸感）
  const eastUpperZ = [4, -7, -18, -29, -40, -51];
  eastUpperZ.forEach((z, idx) => {
    ruinedStoneBlock(
      root,
      idx % 2 === 0 ? graniteLight : graniteMid,
      graniteDark,
      grass,
      darkShadow,
      12.8,
      8.6,
      4.4 + (idx % 3) * 0.4,
      21.5,
      14.2,
      z,
      -0.04,
      20 + idx,
    );
  });

  // 东城区下阶 5 座临崖阶梯院落（向东跌落，留出广场间隙与石巷）
  const eastLowerZ = [1, -11, -23, -35, -46];
  eastLowerZ.forEach((z, idx) => {
    ruinedStoneBlock(
      root,
      idx % 2 === 0 ? graniteMid : graniteLight,
      graniteDark,
      grassBright,
      darkShadow,
      11.4,
      8.2,
      3.9 + (idx % 2) * 0.45,
      37.5,
      11.2,
      z,
      -0.05,
      40 + idx,
    );
  });

  // 东侧中南角神鹰神庙区（Temple of the Condor，小巧紧凑依岩而建）
  steppedTerrace(root, grass, graniteDark, 15, 12.2, 16, 22, 0, 18, 0.08);
  ruinedStoneBlock(root, graniteMid, graniteDark, grass, darkShadow, 10.5, 8.2, 4.0, 21, 12.2, 18, 0.08, 55);

  // =========================================================================
  // 4. 西侧神圣广场（三窗神庙）+ 拴日石（Intihuatana）高台（紧凑坐落于圣广场西缘，绝不填满西侧）
  // =========================================================================
  // 神圣广场高台（y = 16.4 m）
  steppedTerrace(root, trailMat, graniteLight, 16, 16.4, 24, -31, 0, -2, -0.04);
  // 三窗神庙（东向俯瞰圣广场大草坪）
  const three = new THREE.Group();
  box(three, graniteLight, 1.4, 5.4, 12.6, 0, 0, 0);
  for (const wz of [-3.8, 0, 3.8]) {
    const w = new THREE.Mesh(trapDoorGeo(2.0, 1.4, 2.7, 0.5), darkShadow);
    w.rotation.y = Math.PI / 2;
    w.position.set(0.58, 1.35, wz);
    three.add(w);
  }
  box(three, graniteMid, 5.6, 4.2, 1.2, -2.8, 0, -5.8);
  box(three, graniteDark, 4.8, 3.2, 1.2, -2.4, 0, 5.8);
  three.position.set(-28.5, 16.4, -2);
  root.add(three);

  // 拴日石（Intihuatana）阶梯金字塔山丘（紧接神圣广场北侧，全城西侧制高点）
  const inti = new THREE.Group();
  steppedTerrace(inti, grass, graniteMid, 18, 18.8, 18, 0, 0, 0, 0);
  box(inti, graniteLight, 12.6, 1.9, 12.6, 0, 18.8, 0);
  box(inti, graniteMid, 8.2, 1.6, 8.2, 0, 20.7, 0);
  box(inti, graniteLight, 3.2, 1.5, 3.2, 0, 22.3, 0);
  box(inti, graniteLight, 0.95, 1.6, 0.95, 0, 23.8, 0);
  inti.position.set(-32, 0, -24);
  root.add(inti);

  // =========================================================================
  // 5. 西北端梯田与圣石区（无建筑密集区，顺山脊向北衔接瓦伊纳比丘登山口）
  // =========================================================================
  for (let i = 0; i < 5; i++) {
    steppedTerrace(
      root,
      i % 2 === 0 ? grassBright : grass,
      graniteLight,
      20 - i * 1.4,
      15.2 - i * 1.3,
      6.4,
      -26 - i * 1.6,
      0,
      -42 - i * 6.2,
      0.16,
    );
  }
  // 北端圣石（Roca Sagrada）与瓦伊纳比丘入口小院（对照航拍图最上方独立双小屋）
  steppedTerrace(root, trailMat, graniteLight, 16, 11.4, 14, -18, 0, -78, 0.14);
  thatchedIncaHut(root, graniteMid, thatchMat, darkShadow, 6.2, 4.4, 3.2, -14, 11.4, -77, 0.14);
  ruinedStoneBlock(root, graniteLight, graniteMid, grass, darkShadow, 6.8, 5.2, 3.0, -21.5, 11.4, -79, 0.14, 66);

  // =========================================================================
  // 6. 西侧悬崖陡坡层叠弧形梯田（对照航拍图左中密排阶梯状陡坡梯田，位于神圣广场与王室区正西侧）
  // =========================================================================
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const xOff = -38 - i * 3.1;
    const zOff = 6 + i * 2.4;
    const h = 15.2 - i * 1.45;
    steppedTerrace(
      root,
      i % 2 === 0 ? grass : grassBright,
      i % 2 === 0 ? graniteLight : graniteMid,
      3.8,
      Math.max(2.2, h),
      44 - t * 12,
      xOff,
      0,
      zOff,
      0.18 + t * 0.08,
    );
  }

  // =========================================================================
  // 7. 南中王室宫殿区 & 太阳神庙（Torreón，对照 mq.jpg 前景中左紧凑双排石墙群）
  // =========================================================================
  // 南中王室台地（与中央圣广场隔出横向干壕与石道）
  steppedTerrace(root, grass, graniteMid, 16, 15.6, 36, -12, 0, 36, 0.05);
  steppedTerrace(root, grassBright, graniteLight, 15, 13.8, 34, 4, 0, 35, 0.05);

  // 太阳神庙（Torreón，坐落于王室区北西角天然巨岩上，俯瞰十六连喷泉）
  const sun = new THREE.Group();
  const arcShape = new THREE.Shape();
  arcShape.absarc(0, 0, 5.4, 0, Math.PI * 1.28, false);
  arcShape.absarc(0, 0, 4.65, Math.PI * 1.28, 0, true);
  arcShape.closePath();
  const arcGeo = new THREE.ExtrudeGeometry(arcShape, { depth: 5.5, bevelEnabled: false, curveSegments: 24 });
  arcGeo.rotateX(-Math.PI / 2);
  scaleWorldUvs(arcGeo, 4.2);
  const arcMesh = new THREE.Mesh(arcGeo, graniteLight);
  arcMesh.userData.keepUv = true;
  sun.add(arcMesh);
  for (const ang of [-0.45, 0.45]) {
    const win = new THREE.Mesh(trapDoorGeo(1.35, 0.9, 1.8, 0.4), darkShadow);
    win.position.set(Math.sin(ang) * 5.15, 2.7, -Math.cos(ang) * 5.15);
    win.rotation.y = -ang;
    sun.add(win);
  }
  box(sun, graniteDark, 5.0, 1.7, 5.0, 0, 0, 0.7);
  sun.position.set(-12, 15.6, 23);
  root.add(sun);

  // 王室区西排与东排紧凑阶梯断壁院落（中夹细长石阶通道，高度还原 mq.jpg 前景视角）
  for (const [idx, z] of [34, 44, 53].entries()) {
    ruinedStoneBlock(
      root,
      idx % 2 === 0 ? graniteLight : graniteMid,
      graniteDark,
      grass,
      darkShadow,
      11.4,
      8.0,
      4.5 + (idx % 2) * 0.4,
      -12.5,
      15.6,
      z,
      0.05,
      80 + idx,
    );
  }
  for (const [idx, z] of [24, 34, 44].entries()) {
    ruinedStoneBlock(
      root,
      idx % 2 === 0 ? graniteMid : graniteLight,
      graniteDark,
      grassBright,
      darkShadow,
      10.6,
      7.8,
      4.1 + (idx % 2) * 0.4,
      4.5,
      13.8,
      z,
      0.05,
      90 + idx,
    );
  }

  // =========================================================================
  // 8. 东南侧大片开阔农业梯田扇面（Andenes Agrícolas）+ 经典茅草顶守卫小屋（Casa del Guardián）
  //    （对照航拍图右下广阔开阔的 7 层大梯田与穿行小径，绝非紧贴建筑墙根的小窄条）
  // =========================================================================
  for (let i = 0; i < 7; i++) {
    const zPos = 54 + i * 7.6;
    const xPos = 18 + i * 2.4;
    const width = 56 + i * 2.5;
    const h = 13.6 - i * 1.72;
    steppedTerrace(
      root,
      i % 2 === 0 ? grassMeadow : grassBright,
      i % 2 === 0 ? graniteLight : graniteMid,
      width,
      Math.max(2.6, h),
      8.0,
      xPos,
      0,
      zPos,
      -0.24,
    );
  }
  // 农业梯田中央斜穿石阶步道（与梯田 -0.24 rad 倾角完全贴合）
  for (let i = 0; i < 7; i++) {
    const zPos = 54 + i * 7.6;
    const xPos = 15 + i * 2.4;
    const h = 13.6 - i * 1.72;
    const seg = box(root, trailMat, 1.7, 0.16, 7.6, xPos, Math.max(2.6, h) + 0.04, zPos);
    seg.rotation.y = -0.24;
  }
  // 经典明信片取景地：东南梯田上缘茅草顶守卫小屋群（Casa del Guardián，对照航拍图最右下角）
  thatchedIncaHut(root, graniteLight, thatchMat, darkShadow, 7.6, 4.8, 3.4, 48, 8.45, 76, -0.24);
  thatchedIncaHut(root, graniteMid, thatchMat, darkShadow, 6.2, 4.2, 3.0, 42, 10.16, 68, -0.24);

  // =========================================================================
  // 9. 瓦伊纳比丘（Huayna Picchu）与左侧瓦丘比丘（Huchuy Picchu）双峰
  // =========================================================================
  const huayna = new THREE.Group();
  const mainPeak = new THREE.Mesh(makeAndeanPeakGeo(48, 148, 30, 16, 3), peakMat);
  mainPeak.position.set(6, 70, -138);
  mainPeak.userData.skipLines = true;
  huayna.add(mainPeak);

  const leftTwinPeak = new THREE.Mesh(makeAndeanPeakGeo(28, 86, 22, 12, 7), peakMat);
  leftTwinPeak.position.set(-40, 42, -112);
  leftTwinPeak.userData.skipLines = true;
  huayna.add(leftTwinPeak);

  const eastShoulder = new THREE.Mesh(makeAndeanPeakGeo(30, 82, 20, 10, 11), peakCliffMat);
  eastShoulder.position.set(38, 38, -124);
  eastShoulder.userData.skipLines = true;
  huayna.add(eastShoulder);

  const saddle = new THREE.Mesh(makeAndeanPeakGeo(26, 34, 18, 8, 15), slopeGreen);
  saddle.position.set(-12, 15, -96);
  saddle.userData.skipLines = true;
  huayna.add(saddle);

  root.add(huayna);

  // =========================================================================
  // 10. 山脊崖边云雾林灌木点缀（严格贴合外围低坡脚，不悬浮、不遮挡城内梯田）
  // =========================================================================
  const foliageMat = stone(0x2a4e24, 0.94, 0.02);
  const foliageGeo = new THREE.DodecahedronGeometry(2.8, 1);
  const foliageCount = 46;
  const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, foliageCount);
  const fDummy = new THREE.Object3D();
  let seed = 606;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < foliageCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -76 + (i / foliageCount) * 145 + (rand() - 0.5) * 6;
    const x = side < 0 ? -56 - rand() * 14 : 52 + rand() * 16;
    const s = 0.85 + rand() * 0.85;
    fDummy.position.set(x, 1.4 + rand() * 3.6, z);
    fDummy.scale.set(s * 1.3, s * 0.82, s * 1.3);
    fDummy.updateMatrix();
    foliageInst.setMatrixAt(i, fDummy.matrix);
  }
  foliageInst.instanceMatrix.needsUpdate = true;
  foliageInst.userData.skipLines = true;
  root.add(foliageInst);

  // =========================================================================
  // 11. 静谧星夜模式（暗夜保护：安第斯冷银蓝月光塑造梯田与圣山剪影）
  // =========================================================================
  const plazaWarm = new THREE.PointLight(0xffcb7d, 0, 140, 1.65);
  plazaWarm.position.set(0, 34, 4);
  const moonRim = new THREE.PointLight(0xa8ccff, 0, 260, 1.65);
  moonRim.position.set(16, 138, -76);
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
