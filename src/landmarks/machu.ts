import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import { type Mat, box, trapDoorGeo, stone } from "./_shared";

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

  // 左右山墙（标志性陡峭印加三角石山墙残尖，绝无屋顶！）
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
      const gable = new THREE.Mesh(sGeo, side < 0 ? wallMat : altMat);
      gable.position.set(sx - t / 2, 0, 0);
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
  // 绿草土体
  box(g, turfMat, w - 0.6, h, d - 0.6, 0, 0, 0);
  // 四周或前/侧向浅灰花岗岩挡土石墙（略高于草面形成清晰阶梯石棱线）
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
 * 马丘比丘（Machu Picchu）全山脊阶梯断壁残垣重构：
 * - 参照实景全貌：整条狭长山脊（南北约 130 m × 东西约 86 m）铺满高低错落、紧密排布的浅灰花岗岩无顶断墙
 * - 中央阶梯状翠绿圣广场草坪带纵贯南北，将西侧高位神殿/贵族区与东侧低位居住区清晰分隔
 * - 西侧逐级抬升至拴日石（Intihuatana）高台与太阳神庙/三窗神庙；东侧逐级跌落至峡谷崖边
 * - 南端前景与西北坡铺设多层白灰石墙绿草梯田（Andenes），北端衔接瓦伊纳比丘与瓦丘比丘双峰
 */
export function createMachuPicchu(kit: SurfaceKit) {
  const root = new THREE.Group();

  // 明亮阳光下的安第斯翠绿草坪 + 浅银灰花岗岩印加干砌石墙（高对比度，告别暗沉黑块）
  const grass = mapped(kit.grass, { color: 0x6ea83b, roughness: 0.94, metersPerTile: 9, bumpScale: 0.18 });
  const grassBright = mapped(kit.grass, { color: 0x80bd47, roughness: 0.92, metersPerTile: 8, bumpScale: 0.16 });
  const graniteLight = mapped(kit.colosseum, { color: 0xd8d5cc, roughness: 0.82, metersPerTile: 3.2, bumpScale: 0.38 });
  const graniteMid = mapped(kit.colosseum, { color: 0xc2bfb4, roughness: 0.86, metersPerTile: 3.4, bumpScale: 0.45 });
  const graniteDark = mapped(kit.machu, { color: 0x9e9b90, roughness: 0.9, metersPerTile: 3.6, bumpScale: 0.52 });
  const darkShadow = stone(0x3a3932, 0.96, 0.02);
  const slopeGreen = mapped(kit.grass, { color: 0x456b32, roughness: 0.95, metersPerTile: 12, bumpScale: 0.5 });
  const peakMat = mapped(kit.grass, { color: 0x3b632e, roughness: 0.94, metersPerTile: 14, bumpScale: 0.65 });
  const peakCliffMat = mapped(kit.colosseum, { color: 0x83857b, roughness: 0.92, metersPerTile: 10, bumpScale: 0.68 });

  // =========================================================================
  // 1. 狭长山脊基座坡体（紧贴古城边缘收窄，绝不露出大片空旷泥地）
  // =========================================================================
  const ridgeBaseGeo = new THREE.CylinderGeometry(42, 60, 12, 24, 3);
  const rPos = ridgeBaseGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const y = rPos.getY(i);
    const z = rPos.getZ(i);
    const ang = Math.atan2(z, x);
    const n = 1 + Math.sin(ang * 3 + y * 0.15) * 0.06;
    // 沿 Z 轴拉长成狭长山脊鞍部形态
    rPos.setX(i, x * n * 0.92);
    rPos.setZ(i, z * n * 1.48);
  }
  ridgeBaseGeo.computeVertexNormals();
  const ridgeBase = new THREE.Mesh(ridgeBaseGeo, slopeGreen);
  ridgeBase.position.set(0, 5.5, 4);
  ridgeBase.userData.skipLines = true;
  root.add(ridgeBase);

  // =========================================================================
  // 2. 中央阶梯状翠绿圣广场带（纵贯全城南北，形成标志性绿色中轴）
  // =========================================================================
  steppedTerrace(root, grassBright, graniteLight, 20, 15.6, 20, 4, 0, 22);
  steppedTerrace(root, grass, graniteLight, 19, 14.4, 22, 4, 0, 2);
  steppedTerrace(root, grassBright, graniteLight, 18, 13.2, 22, 3, 0, -19);
  steppedTerrace(root, grass, graniteLight, 16, 12.0, 18, 2, 0, -37);

  // =========================================================================
  // 3. 西侧高位阶梯石墙城区（画面左侧，由中轴向左逐级抬升 3 层：y = 16.5 -> 19.5 -> 22.5）
  // =========================================================================
  // 西区下阶台地 (x = -12, y = 16.6)
  steppedTerrace(root, grass, graniteMid, 16, 16.6, 76, -13, 0, 2);
  // 西区中阶台地 (x = -26, y = 19.6)
  steppedTerrace(root, grassBright, graniteLight, 15, 19.6, 70, -26, 0, 4);
  // 西区顶阶高台与拴日石丘 (x = -36, y = 22.4)
  steppedTerrace(root, grass, graniteMid, 12, 22.4, 48, -36, 0, 8);

  // 密集铺满西区下阶（7 座紧挨的无顶断壁残垣，沿窄石巷南北延伸）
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

  // 密集铺满西区中阶（6 座紧挨的无顶断壁残垣 + 太阳神庙 + 三窗神庙）
  const westMidZ = [32, 21, 10, -1, -13, -24];
  westMidZ.forEach((z, idx) => {
    if (idx === 2) return; // 留给太阳神庙弧墙
    if (idx === 4) return; // 留给三窗神庙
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

  // 太阳神庙（Torreón，西区中阶露天弧形精密花岗岩神墙）
  const sun = new THREE.Group();
  const arcShape = new THREE.Shape();
  arcShape.absarc(0, 0, 5.6, 0, Math.PI * 1.28, false);
  arcShape.absarc(0, 0, 4.85, Math.PI * 1.28, 0, true);
  arcShape.closePath();
  const arcGeo = new THREE.ExtrudeGeometry(arcShape, { depth: 5.8, bevelEnabled: false, curveSegments: 24 });
  arcGeo.rotateX(-Math.PI / 2);
  sun.add(new THREE.Mesh(arcGeo, graniteLight));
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

  // 密集铺满西区顶阶高台（4 座高位石墙院落 + 拴日石天文高台）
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
  // 拴日石（Intihuatana）金字塔阶梯石台（西区北侧高点）
  const inti = new THREE.Group();
  box(inti, graniteMid, 13.0, 2.0, 13.0, 0, 0, 0);
  box(inti, graniteLight, 9.4, 1.8, 9.4, 0, 2.0, 0);
  box(inti, graniteMid, 6.0, 1.5, 6.0, 0, 3.8, 0);
  box(inti, graniteLight, 2.4, 1.6, 2.4, 0, 5.3, 0);
  box(inti, graniteLight, 0.9, 1.6, 0.9, 0, 6.9, 0);
  inti.position.set(-28, 22.4, -22);
  root.add(inti);

  // =========================================================================
  // 4. 东侧低位阶梯石墙城区（画面右侧，沿中央绿坪向右逐级跌落 2 层：y = 13.4 -> 10.6）
  // =========================================================================
  steppedTerrace(root, grass, graniteLight, 15, 13.4, 72, 20, 0, -2);
  steppedTerrace(root, grassBright, graniteMid, 13, 10.6, 62, 33, 0, -4);

  // 东区上阶（7 座密集排布的露天石墙院落）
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

  // 东区临崖下阶（6 座阶梯跌落的无顶断墙院落，直抵悬崖边缘）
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
  // 5. 南端前景阶梯农业梯田 + 西北坡多层弧形白灰石墙梯田（高度还原参考图前景与远景层次）
  // =========================================================================
  // A. 南端前景 7 层宽幅石墙梯田（z = 38 -> 66，由低到高铺满前景）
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
  // 前景西南角守卫区断壁残墙（呼应参考图左下前景高墙）
  ruinedStoneBlock(root, graniteLight, graniteMid, grass, darkShadow, 14, 9.5, 5.2, -24, 15.8, 44, 0.14, 120);
  ruinedStoneBlock(root, graniteMid, graniteDark, grassBright, darkShadow, 12, 8.5, 4.6, -8, 14.0, 46, -0.08, 121);
  ruinedStoneBlock(root, graniteLight, graniteDark, grass, darkShadow, 11, 8.0, 4.2, 8, 12.2, 44, 0.06, 122);

  // B. 西北远坡 6 层清晰白灰石墙绿草梯田（呼应参考图左后方层层叠叠的弧形梯田）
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

  // C. 北端入口广场残墙群（衔接北端鞍部）
  ruinedStoneBlock(root, graniteLight, graniteMid, grass, darkShadow, 11, 7.6, 3.8, 14, 12.0, -40, 0.08, 130);
  ruinedStoneBlock(root, graniteMid, graniteLight, grassBright, darkShadow, 10, 7.4, 3.6, 2, 12.0, -44, -0.06, 131);

  // =========================================================================
  // 6. 瓦伊纳比丘（Huayna Picchu）与左侧瓦丘比丘双峰（与参考图正中偏右主峰+左侧副峰一致）
  // =========================================================================
  const huayna = new THREE.Group();
  // 中央主峰瓦伊纳比丘
  const mainPeak = new THREE.Mesh(makeAndeanPeakGeo(42, 132, 30, 16, 3), peakMat);
  mainPeak.position.set(8, 64, -98);
  mainPeak.userData.skipLines = true;
  huayna.add(mainPeak);

  // 左侧经典副峰（Huchuy Picchu，参考图主峰左肩尖峰）
  const leftTwinPeak = new THREE.Mesh(makeAndeanPeakGeo(24, 78, 22, 12, 7), peakMat);
  leftTwinPeak.position.set(-28, 38, -82);
  leftTwinPeak.userData.skipLines = true;
  huayna.add(leftTwinPeak);

  // 东侧峭壁肩脊
  const eastShoulder = new THREE.Mesh(makeAndeanPeakGeo(26, 72, 20, 10, 11), peakCliffMat);
  eastShoulder.position.set(34, 34, -88);
  eastShoulder.userData.skipLines = true;
  huayna.add(eastShoulder);

  // 连接古城与主峰的马鞍脊
  const saddle = new THREE.Mesh(makeAndeanPeakGeo(22, 34, 18, 8, 15), slopeGreen);
  saddle.position.set(-4, 15, -66);
  saddle.userData.skipLines = true;
  huayna.add(saddle);

  root.add(huayna);

  // =========================================================================
  // 7. 山脊崖边云雾林灌木点缀（仅分布于外围悬崖坡脚，不遮挡城内石墙）
  // =========================================================================
  const foliageMat = stone(0x2e5926, 0.94, 0.02);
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
    const z = -48 + (i / foliageCount) * 110 + (rand() - 0.5) * 8;
    const s = 0.75 + rand() * 0.85;
    fDummy.position.set(x, 4 + rand() * 10, z);
    fDummy.scale.set(s * 1.25, s * 0.85, s * 1.25);
    fDummy.updateMatrix();
    foliageInst.setMatrixAt(i, fDummy.matrix);
  }
  foliageInst.instanceMatrix.needsUpdate = true;
  foliageInst.userData.skipLines = true;
  root.add(foliageInst);

  // =========================================================================
  // 8. 静谧星夜模式（柔和月光 + 古城暖光）
  // =========================================================================
  const plazaWarm = new THREE.PointLight(0xffcb7d, 0, 140, 1.65);
  plazaWarm.position.set(0, 34, 4);
  const moonRim = new THREE.PointLight(0xa8ccff, 0, 240, 1.65);
  moonRim.position.set(16, 128, -56);
  root.add(plazaWarm, moonRim);

  root.userData.setNightMode = (isNight: boolean) => {
    plazaWarm.intensity = isNight ? 320 : 0.0;
    moonRim.intensity = isNight ? 420 : 0.0;
    graniteLight.emissive.setHex(isNight ? 0x2c261c : 0x000000);
    graniteLight.emissiveIntensity = isNight ? 0.22 : 0.0;
    graniteMid.emissive.setHex(isNight ? 0x221d16 : 0x000000);
    graniteMid.emissiveIntensity = isNight ? 0.16 : 0.0;
    peakMat.emissive.setHex(isNight ? 0x131d2c : 0x000000);
    peakMat.emissiveIntensity = isNight ? 0.18 : 0.0;
  };

  return root;
}
