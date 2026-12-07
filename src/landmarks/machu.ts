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
 * （还原实景浅银灰干砌石块、微圆角接缝阴影与安第斯云雾林青苔地衣风化质感）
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

  // 深色潮湿青苔砖缝底色（贴近安第斯云雾林百年遗迹的深暗石缝）
  ctx.fillStyle = "#363b2b";
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#181818";
  bctx.fillRect(0, 0, size, size);

  let s = 4129;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // 18 层不等高印加石砌层（下层较厚重，上层略细密，块宽错落咬合）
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

      // 百年风化安第斯花岗岩色阶（比亮白略深沉做旧，带自然暖灰/冷灰/微苔差异）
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

      // 深色风化倒角边缘 + 内部微凸风化石面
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

      // 石块边缘微弱雨水渗暗晕染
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

  // 砖缝青苔（沿着水平与竖直干砌石缝自然滋生的橄榄绿/深苔绿绒斑，贴近马丘比丘实景）
  for (const jr of jointRects) {
    // 水平缝青苔簇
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
    // 竖直缝与石角苔藓渗斑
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

  // 水平砌缝整体风化暗线强化
  for (const jy of jointYs) {
    ctx.fillStyle = "rgba(44, 52, 34, 0.28)";
    ctx.fillRect(0, jy - 1, size, 2.5);
  }

  // 高原石面风化地衣（浅灰绿 + 淡赭黄壳状地衣）与花岗岩矿物粗颗粒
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
 * 露天断壁残垣印加花岗岩石墙院落（无屋顶、高密度排布、带标志性三角山墙残尖与梯形门窗）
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
  const t = 0.58;

  // 露天院落内部草坪/碎石基底
  box(g, floorMat, w - 0.35, 0.22, d - 0.35, 0, 0, 0);

  // 前墙 (+Z) 带梯形门洞
  const hFL = h * (0.76 + (seed % 3) * 0.08);
  const hFR = h * (0.64 + ((seed + 1) % 3) * 0.1);
  const lw = w * 0.37;
  const rw = w * 0.37;
  box(g, wallMat, lw, hFL, t, -w / 2 + lw / 2, 0, d / 2 - t / 2);
  box(g, altMat, rw, hFR, t, w / 2 - rw / 2, 0, d / 2 - t / 2);
  if (seed % 2 === 0) {
    box(g, wallMat, w * 0.34, 0.58, t, 0, Math.min(hFL, hFR) - 0.58, d / 2 - t / 2);
  }

  // 后墙 (-Z) 阶梯状风化断墙 + 壁龛/梯形窗
  const segs = 3;
  const sw = w / segs;
  for (let i = 0; i < segs; i++) {
    const ratio = 0.55 + (((seed + i * 2) % 4) / 3) * 0.42;
    const sh = h * ratio;
    const sx = -w / 2 + sw * (i + 0.5);
    box(g, i % 2 === 0 ? wallMat : altMat, sw - 0.06, sh, t, sx, 0, -d / 2 + t / 2);
    if (sh > 2.2 && i === 1) {
      const win = new THREE.Mesh(trapDoorGeo(1.0, 0.72, 1.25, 0.28), darkMat);
      win.position.set(sx, 1.05, -d / 2 + t + 0.02);
      g.add(win);
    }
  }

  // 左右山墙（标志性陡峭印加三角石山墙残尖，归一化世界尺度 UV + keepUv = true）
  for (const side of [-1, 1] as const) {
    const sx = side * (w / 2 - t / 2);
    const hasGable = (seed + (side > 0 ? 1 : 0)) % 4 !== 0;
    if (hasGable) {
      const shape = new THREE.Shape();
      const hd = d / 2;
      const eaveH = h * 0.82;
      const peakH = h * 1.28;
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

  // 院内分隔残墙（强化密集网格感）
  if (w >= 8.5) {
    box(g, altMat, t * 0.8, h * 0.56, d * 0.78, (seed % 2 === 0 ? -0.15 : 0.15) * w, 0, 0);
  }
  if (d >= 8.5) {
    box(g, wallMat, w * 0.72, h * 0.48, t * 0.8, 0, 0, (seed % 2 === 0 ? -0.14 : 0.14) * d);
  }

  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
}

/**
 * 带浅灰花岗岩挡土墙的矩形/弧形绿草梯田层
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
) {
  const g = new THREE.Group();
  box(g, turfMat, w - 0.6, h, d - 0.6, 0, 0, 0);
  box(g, wallMat, w, h + 0.18, 0.75, 0, 0, d / 2 - 0.37);
  box(g, wallMat, w, h + 0.12, 0.7, 0, 0, -d / 2 + 0.35);
  box(g, wallMat, 0.75, h + 0.15, d, -w / 2 + 0.37, 0, 0);
  box(g, wallMat, 0.75, h + 0.15, d, w / 2 - 0.37, 0, 0);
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
 * 马丘比丘（Machu Picchu）全山脊阶梯断壁残垣精细升级版：
 * - 专属 1024×1024 印加多边形干砌安第斯花岗岩贴图 + 同步 bumpMap，呈现真实干砌石缝与云雾林地衣风化
 * - 修正所有三角山墙与太阳神庙（Torreón）弧墙的 ExtrudeGeometry 世界尺度 UV 与 keepUv 标记
 * - 校准自然安第斯山脊苔绿色调，与浅银灰印加花岗岩石墙形成清晰通透的实景层次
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

  // 自然安第斯高山草坪与云雾林苔绿（去荧光化，贴合实景）
  const grass = mapped(kit.grass, { color: 0x5d8538, roughness: 0.94, metersPerTile: 9, bumpScale: 0.2 });
  const grassBright = mapped(kit.grass, { color: 0x6f9942, roughness: 0.92, metersPerTile: 8, bumpScale: 0.18 });
  const graniteLight = makeGraniteMat(0xd4d0c4, 0.88, 0.64);
  const graniteMid = makeGraniteMat(0xbcb8ab, 0.91, 0.70);
  const graniteDark = makeGraniteMat(0x9b978b, 0.94, 0.76);
  const darkShadow = stone(0x36352e, 0.96, 0.02);
  const slopeGreen = mapped(kit.grass, { color: 0x3e5e2c, roughness: 0.95, metersPerTile: 12, bumpScale: 0.5 });
  const peakMat = mapped(kit.grass, { color: 0x345428, roughness: 0.94, metersPerTile: 14, bumpScale: 0.65 });
  const peakCliffMat = mapped(kit.grass, { color: 0x5b6355, roughness: 0.95, metersPerTile: 16, bumpScale: 0.82 });

  // =========================================================================
  // 1. 狭长山脊基座坡体（随实景地形向南、向东自然跌落，杜绝吞没前景 7 层农业梯田与东侧临崖台地）
  // =========================================================================
  const ridgeBaseGeo = new THREE.CylinderGeometry(44, 62, 10, 32, 4);
  const rPos = ridgeBaseGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const y = rPos.getY(i);
    const z = rPos.getZ(i);
    const ang = Math.atan2(z, x);
    const n = 1 + Math.sin(ang * 3 + y * 0.15) * 0.05;
    const sx = x * n * 0.92;
    const sz = z * n * 1.46;
    rPos.setX(i, sx);
    rPos.setZ(i, sz);

    // 仅对底座底缘以上顶点做地形坡面雕刻（底缘 y = -5 保持贴地 y = 0）
    const hFrac = (y + 5) / 10; // 0 (bottom) -> 1 (top)
    if (hFrac > 0.02) {
      const worldZ = sz + 2;
      let targetTop = 9.2; // 严格低于东侧下阶 10.6m 与圣广场 12.0m
      // 向南（前景农业梯田区 z = 36 -> 72）顺着 7 层梯田逐级跌落至 1.3m，确保每层石墙完整外露
      if (worldZ > 34) {
        const tSouth = THREE.MathUtils.clamp((worldZ - 34) / 36, 0, 1);
        targetTop = THREE.MathUtils.lerp(9.2, 1.3, tSouth);
      }
      // 东侧临崖（x > 22）自然跌落至峡谷坡面，西侧高位神殿区（x < -24）略抬升托底
      if (sx > 22) {
        const tEast = THREE.MathUtils.clamp((sx - 22) / 26, 0, 1);
        targetTop = Math.min(targetTop, THREE.MathUtils.lerp(9.2, 5.2, tEast));
      } else if (sx < -24 && worldZ < 36) {
        const tWest = THREE.MathUtils.clamp((-24 - sx) / 22, 0, 1);
        targetTop = THREE.MathUtils.lerp(targetTop, 13.0, tWest);
      }
      const worldY = targetTop * hFrac;
      rPos.setY(i, worldY - 4.5);
    }
  }
  ridgeBaseGeo.computeVertexNormals();
  const ridgeBase = new THREE.Mesh(ridgeBaseGeo, slopeGreen);
  ridgeBase.position.set(0, 4.5, 2);
  ridgeBase.userData.skipLines = true;
  root.add(ridgeBase);

  // =========================================================================
  // 2. 中央阶梯状翠绿圣广场带（纵贯全城南北）
  // =========================================================================
  steppedTerrace(root, grassBright, graniteLight, 20, 15.6, 20, 4, 0, 22);
  steppedTerrace(root, grass, graniteLight, 19, 14.4, 22, 4, 0, 2);
  steppedTerrace(root, grassBright, graniteLight, 18, 13.2, 22, 3, 0, -19);
  steppedTerrace(root, grass, graniteLight, 16, 12.0, 18, 2, 0, -37);

  // =========================================================================
  // 3. 西侧高位阶梯石墙城区（y = 16.6 -> 19.6 -> 22.4）
  // =========================================================================
  steppedTerrace(root, grass, graniteMid, 16, 16.6, 76, -13, 0, 2);
  steppedTerrace(root, grassBright, graniteLight, 15, 19.6, 70, -26, 0, 4);
  steppedTerrace(root, grass, graniteMid, 12, 22.4, 48, -36, 0, 8);

  const westLowerZ = [34, 24, 13, 2, -9, -20, -30];
  westLowerZ.forEach((z, idx) => {
    ruinedStoneBlock(
      root,
      idx % 2 === 0 ? graniteLight : graniteMid,
      graniteDark,
      grass,
      darkShadow,
      11.2,
      8.6,
      4.4 + (idx % 3) * 0.5,
      -12.5,
      16.6,
      z,
      (idx % 2 === 0 ? 1 : -1) * 0.04,
      10 + idx,
    );
  });

  const westMidZ = [32, 21, 10, -1, -13, -24];
  westMidZ.forEach((z, idx) => {
    if (idx === 2) return;
    if (idx === 4) return;
    ruinedStoneBlock(
      root,
      idx % 2 === 0 ? graniteMid : graniteLight,
      graniteDark,
      grassBright,
      darkShadow,
      11.8,
      9.0,
      4.8 + (idx % 2) * 0.6,
      -25.5,
      19.6,
      z,
      (idx % 2 === 0 ? -1 : 1) * 0.05,
      30 + idx,
    );
  });

  // 太阳神庙（Torreón，西区中阶露天弧形精密花岗岩神墙，修正世界尺度 UV）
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

  // 三窗神庙（西区中阶无顶露天三窗石墙）
  const three = new THREE.Group();
  box(three, graniteLight, 13.4, 5.8, 1.4, 0, 0, 0);
  for (const wx of [-4.2, 0, 4.2]) {
    const w = new THREE.Mesh(trapDoorGeo(2.1, 1.45, 2.9, 0.5), darkShadow);
    w.position.set(wx, 1.4, -0.58);
    three.add(w);
  }
  box(three, graniteMid, 1.3, 4.4, 6.2, -6.0, 0, 3.1);
  box(three, graniteDark, 1.3, 3.2, 4.8, 6.0, 0, 2.4);
  three.position.set(-25, 19.6, -13);
  root.add(three);

  for (const [idx, z] of [26, 15, 4, -7].entries()) {
    ruinedStoneBlock(
      root,
      graniteLight,
      graniteMid,
      grass,
      darkShadow,
      9.4,
      8.4,
      4.2 + (idx % 2) * 0.5,
      -36,
      22.4,
      z,
      0.04,
      50 + idx,
    );
  }
  // 拴日石（Intihuatana）金字塔阶梯石台
  const inti = new THREE.Group();
  box(inti, graniteMid, 13.0, 2.0, 13.0, 0, 0, 0);
  box(inti, graniteLight, 9.4, 1.8, 9.4, 0, 2.0, 0);
  box(inti, graniteMid, 6.0, 1.5, 6.0, 0, 3.8, 0);
  box(inti, graniteLight, 2.4, 1.6, 2.4, 0, 5.3, 0);
  box(inti, graniteLight, 0.9, 1.6, 0.9, 0, 6.9, 0);
  inti.position.set(-28, 22.4, -22);
  root.add(inti);

  // =========================================================================
  // 4. 东侧低位阶梯石墙城区（y = 13.4 -> 10.6）
  // =========================================================================
  steppedTerrace(root, grass, graniteLight, 15, 13.4, 72, 20, 0, -2);
  steppedTerrace(root, grassBright, graniteMid, 13, 10.6, 62, 33, 0, -4);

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
      4.2 + (idx % 3) * 0.45,
      20,
      13.4,
      z,
      -0.04,
      70 + idx,
    );
  });

  const eastLowerZ = [21, 11, 1, -9, -19, -29];
  eastLowerZ.forEach((z, idx) => {
    ruinedStoneBlock(
      root,
      idx % 2 === 0 ? graniteMid : graniteLight,
      graniteDark,
      grass,
      darkShadow,
      10.2,
      8.0,
      3.8 + (idx % 2) * 0.5,
      32.5,
      10.6,
      z,
      -0.06,
      90 + idx,
    );
  });

  // =========================================================================
  // 5. 南端前景阶梯农业梯田 + 西北坡多层弧形白灰石墙梯田
  // =========================================================================
  for (let i = 0; i < 7; i++) {
    steppedTerrace(
      root,
      i % 2 === 0 ? grassBright : grass,
      i % 2 === 0 ? graniteLight : graniteMid,
      78 - i * 4.2,
      2.4 + (6 - i) * 1.9,
      6.5,
      -4,
      0,
      42 + i * 4.2,
    );
  }
  // 前景守卫区断壁残墙稳坐于最上层农业梯田台面（y = 13.8 m），前方 6 层梯田完全无遮挡阶梯跌落
  ruinedStoneBlock(root, graniteLight, graniteMid, grass, darkShadow, 13, 5.6, 4.8, -24, 13.8, 42.0, 0.06, 120);
  ruinedStoneBlock(root, graniteMid, graniteDark, grassBright, darkShadow, 11.5, 5.4, 4.4, -8, 13.8, 42.0, -0.04, 121);
  ruinedStoneBlock(root, graniteLight, graniteDark, grass, darkShadow, 10.5, 5.2, 4.0, 8, 13.8, 42.0, 0.04, 122);

  for (let i = 0; i < 6; i++) {
    steppedTerrace(
      root,
      i % 2 === 0 ? grassBright : grass,
      graniteLight,
      26 - i * 2.2,
      19.2 - i * 1.6,
      5.2,
      -20 + i * 0.8,
      0,
      -34 - i * 4.4,
      0.18,
    );
  }

  ruinedStoneBlock(root, graniteLight, graniteMid, grass, darkShadow, 11, 7.6, 3.8, 14, 12.0, -40, 0.08, 130);
  ruinedStoneBlock(root, graniteMid, graniteLight, grassBright, darkShadow, 10, 7.4, 3.6, 2, 12.0, -44, -0.06, 131);

  // =========================================================================
  // 6. 瓦伊纳比丘（Huayna Picchu）与左侧瓦丘比丘双峰
  // =========================================================================
  const huayna = new THREE.Group();
  const mainPeak = new THREE.Mesh(makeAndeanPeakGeo(42, 132, 30, 16, 3), peakMat);
  mainPeak.position.set(8, 64, -98);
  mainPeak.userData.skipLines = true;
  huayna.add(mainPeak);

  const leftTwinPeak = new THREE.Mesh(makeAndeanPeakGeo(24, 78, 22, 12, 7), peakMat);
  leftTwinPeak.position.set(-28, 38, -82);
  leftTwinPeak.userData.skipLines = true;
  huayna.add(leftTwinPeak);

  const eastShoulder = new THREE.Mesh(makeAndeanPeakGeo(26, 72, 20, 10, 11), peakCliffMat);
  eastShoulder.position.set(34, 34, -88);
  eastShoulder.userData.skipLines = true;
  huayna.add(eastShoulder);

  const saddle = new THREE.Mesh(makeAndeanPeakGeo(22, 34, 18, 8, 15), slopeGreen);
  saddle.position.set(-4, 15, -66);
  saddle.userData.skipLines = true;
  huayna.add(saddle);

  root.add(huayna);

  // =========================================================================
  // 7. 山脊崖边云雾林灌木点缀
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
    const x = side * (42 + rand() * 14);
    const z = -48 + (i / foliageCount) * 88 + (rand() - 0.5) * 6;
    const s = 0.75 + rand() * 0.85;
    const maxY = z > 24 ? 3.2 : 8.5;
    fDummy.position.set(x, 1.5 + rand() * maxY, z);
    fDummy.scale.set(s * 1.25, s * 0.85, s * 1.25);
    fDummy.updateMatrix();
    foliageInst.setMatrixAt(i, fDummy.matrix);
  }
  foliageInst.instanceMatrix.needsUpdate = true;
  foliageInst.userData.skipLines = true;
  root.add(foliageInst);

  // =========================================================================
  // 8. 静谧星夜模式（暗夜保护：冷银蓝月光塑造梯田与圣山剪影）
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
