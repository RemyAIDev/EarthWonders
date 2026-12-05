import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, stone } from "./_shared";

/**
 * 程序化生成曼哈顿晴空—天际线环境反射贴图
 */
function makeManhattanEnvMap(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#153666");
  grad.addColorStop(0.32, "#4a89bf");
  grad.addColorStop(0.49, "#d8edfc");
  grad.addColorStop(0.54, "#607387");
  grad.addColorStop(0.76, "#273547");
  grad.addColorStop(1.0, "#121a24");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  const sun = g.createRadialGradient(w * 0.3, h * 0.24, 6, w * 0.3, h * 0.24, 110);
  sun.addColorStop(0.0, "rgba(255, 255, 255, 0.94)");
  sun.addColorStop(0.4, "rgba(210, 236, 255, 0.42)");
  sun.addColorStop(1.0, "rgba(210, 236, 255, 0.0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 程序化生成主塔外侧钢蓝玻璃幕墙日/夜贴图（还原参考图清透蓝青色大板幕墙 + 水平铝分格 + 夜间黑曜石星点内透）
 */
function makeBlueShellTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 512;
  const dc = document.createElement("canvas");
  dc.width = w;
  dc.height = h;
  const dg = dc.getContext("2d")!;

  const grad = dg.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0.0, "#6fa0bd");
  grad.addColorStop(0.48, "#4c7fa0");
  grad.addColorStop(1.0, "#315b7a");
  dg.fillStyle = grad;
  dg.fillRect(0, 0, w, h);

  // 水平楼层幕墙分格带
  for (let y = 0; y < h; y += 22) {
    dg.fillStyle = "rgba(18, 36, 52, 0.48)";
    dg.fillRect(0, y, w, 2.6);
    dg.fillStyle = "rgba(215, 238, 252, 0.28)";
    dg.fillRect(0, y + 2.6, w, 1.4);
  }
  // 竖向幕墙龙骨
  for (let x = 0; x < w; x += 28) {
    dg.fillStyle = x % 84 === 0 ? "rgba(225, 240, 252, 0.42)" : "rgba(185, 218, 238, 0.22)";
    dg.fillRect(x, 0, x % 84 === 0 ? 2.2 : 1.2, h);
  }

  const nc = document.createElement("canvas");
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, w, h);

  const rows = Math.floor(h / 22);
  for (let r = 0; r < rows; r++) {
    const y = r * 22 + 6;
    for (let c = 0; c < 9; c++) {
      const hash = (r * 31 + c * 17 + r * c * 5) % 29;
      if (hash > 5) continue;
      const isCyan = hash === 0;
      const alpha = 0.52 + (hash % 3) * 0.18;
      ng.fillStyle = isCyan
        ? `rgba(110, 236, 255, ${alpha.toFixed(2)})`
        : `rgba(255, 224, 168, ${alpha.toFixed(2)})`;
      ng.fillRect(c * 28 + 5, y, hash % 2 === 0 ? 16 : 10, 9);
    }
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.colorSpace = THREE.SRGBColorSpace;

  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.RepeatWrapping;
  nightMap.colorSpace = THREE.SRGBColorSpace;
  return { dayMap, nightMap };
}

/**
 * 程序化生成大弧门内凹银灰网格中庭玻璃幕墙贴图（还原参考图中央弧形区域密集规整的银框深蓝窗格）
 */
function makeAtriumGridTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const sz = 512;
  const dc = document.createElement("canvas");
  dc.width = sz;
  dc.height = sz;
  const dg = dc.getContext("2d")!;

  dg.fillStyle = "#c8d2dc";
  dg.fillRect(0, 0, sz, sz);

  const rows = 20;
  const cols = 14;
  const rh = sz / rows;
  const cw = sz / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tone = (r + c * 3) % 5 === 0 ? "#46637c" : "#2b4258";
      dg.fillStyle = tone;
      dg.fillRect(c * cw + 4, r * rh + 4, cw - 8, rh - 8);
    }
  }

  const nc = document.createElement("canvas");
  nc.width = sz;
  nc.height = sz;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, sz, sz);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hash = (r * 23 + c * 13 + r * c * 7) % 23;
      if (hash > 4) continue;
      const isCyan = hash === 0;
      const alpha = 0.55 + (hash % 3) * 0.16;
      ng.fillStyle = isCyan
        ? `rgba(110, 232, 255, ${alpha.toFixed(2)})`
        : `rgba(255, 222, 160, ${alpha.toFixed(2)})`;
      ng.fillRect(c * cw + 5, r * rh + 5, cw - 10, rh - 10);
    }
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.colorSpace = THREE.SRGBColorSpace;

  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.RepeatWrapping;
  nightMap.colorSpace = THREE.SRGBColorSpace;
  return { dayMap, nightMap };
}

/**
 * 程序化生成底层三层退台式 200 Park Ave 暖米灰石材裙楼窗格贴图（还原参考图规整浅米石材矩形窗洞）
 */
function makePodiumStoneTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 128;
  const dc = document.createElement("canvas");
  dc.width = w;
  dc.height = h;
  const dg = dc.getContext("2d")!;
  dg.fillStyle = "#c9c0b2";
  dg.fillRect(0, 0, w, h);

  const rows = 5;
  const cols = 16;
  const rh = h / rows;
  const cw = w / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dg.fillStyle = "#2b323b";
      dg.fillRect(c * cw + 3.2, r * rh + 4.5, cw - 6.4, rh - 9.0);
    }
    // 水平石材层间线条
    dg.fillStyle = "rgba(255, 250, 240, 0.35)";
    dg.fillRect(0, r * rh, w, 1.5);
  }

  const nc = document.createElement("canvas");
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, w, h);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hash = (r * 19 + c * 11) % 17;
      if (hash > 4) continue;
      ng.fillStyle = "rgba(255, 224, 165, 0.80)";
      ng.fillRect(c * cw + 3.8, r * rh + 5.2, cw - 7.6, rh - 10.4);
    }
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.colorSpace = THREE.SRGBColorSpace;

  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.RepeatWrapping;
  nightMap.colorSpace = THREE.SRGBColorSpace;
  return { dayMap, nightMap };
}

/** 构造八角切角棱柱（带按米缩放规范 UV） */
function makeOctagonPrism(w: number, d: number, h: number, chamfer = 10, uvScale = 24): THREE.BufferGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const c = Math.min(chamfer, hw * 0.38, hd * 0.38);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + c, -hd);
  shape.lineTo(hw - c, -hd);
  shape.lineTo(hw, -hd + c);
  shape.lineTo(hw, hd - c);
  shape.lineTo(hw - c, hd);
  shape.lineTo(-hw + c, hd);
  shape.lineTo(-hw, hd - c);
  shape.lineTo(-hw, -hd + c);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / uvScale, uv.getY(i) / uvScale);
  }
  uv.needsUpdate = true;
  return geo;
}

/** 规范化 ExtrudeGeometry 的按米 UV */
function normalizeMetricUV(geo: THREE.BufferGeometry, tileMeters = 36): void {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters);
  }
  uv.needsUpdate = true;
}

/** 构造带方向与粗细的结构斜撑杆 */
function addStrut(
  parent: THREE.Object3D,
  mat: THREE.Material,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
): void {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.05) return;
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.userData.skipLines = true;
  parent.add(mesh);
}

/**
 * 构造严格还原参考图的 3D 复仇者联盟「A」字 + 背后发光圆环徽标
 * 关键要求：夜间「A」字本体与「A」背后的圆环必须同时清晰发光！
 */
function buildAvengersLogo(
  bezelMat: THREE.Material,
  ringGlowMat: THREE.Material,
  letterGlowMat: THREE.Material,
  contourGlowMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // 1. 「A」背后的深色金属立体倒角外框 + 内嵌青蓝发光环 + 亮青白边缘轮廓线
  const ringOuterR = 16.5;
  const ringInnerR = 12.2;
  const makeRingShape = (rOut: number, rIn: number) => {
    const s = new THREE.Shape();
    const startA = -0.18;
    const endA = Math.PI * 2 - 0.52;
    s.absarc(0, 0, rOut, startA, endA, false);
    s.absarc(0, 0, rIn, endA, startA, true);
    s.closePath();
    return s;
  };

  // 深色金属立体倒角外框（z = 0..1.6）
  const bezelGeo = new THREE.ExtrudeGeometry(makeRingShape(ringOuterR + 1.25, ringInnerR - 1.05), {
    depth: 1.45,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.35,
    bevelSegments: 2,
    curveSegments: 40,
  });
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.userData.skipLines = true;
  g.add(bezelMesh);

  // 圆环内嵌发光主体（z = 1.25..2.35，柔和深青蓝面光）
  const ringGlowGeo = new THREE.ExtrudeGeometry(makeRingShape(ringOuterR, ringInnerR), {
    depth: 1.1,
    bevelEnabled: false,
    curveSegments: 40,
  });
  const ringGlowMesh = new THREE.Mesh(ringGlowGeo, ringGlowMat);
  ringGlowMesh.position.z = 1.25;
  ringGlowMesh.userData.skipLines = true;
  g.add(ringGlowMesh);

  // 圆环内外双缘亮青白轮廓发光描边（z = 2.15..2.65）
  for (const [rOut, rIn] of [
    [ringOuterR + 0.18, ringOuterR - 0.55],
    [ringInnerR + 0.55, ringInnerR - 0.18],
  ]) {
    const edgeGeo = new THREE.ExtrudeGeometry(makeRingShape(rOut, rIn), {
      depth: 0.5,
      bevelEnabled: false,
      curveSegments: 40,
    });
    const edgeMesh = new THREE.Mesh(edgeGeo, contourGlowMat);
    edgeMesh.position.z = 2.15;
    edgeMesh.userData.skipLines = true;
    g.add(edgeMesh);
  }

  // 2. 经典斜体带箭簇横杠的 3D 复仇者「A」字：深色金属倒角外框 + 内嵌发光面 + 亮青白轮廓描边
  const aShape = new THREE.Shape();
  aShape.moveTo(-14.2, -16.5);
  aShape.lineTo(-9.2, -16.5);
  aShape.lineTo(3.2, 11.2);
  aShape.lineTo(3.2, -13.2);
  aShape.lineTo(8.2, -13.2);
  aShape.lineTo(8.2, 18.8);
  aShape.lineTo(2.4, 18.8);
  aShape.closePath();

  const aBezelGeo = new THREE.ExtrudeGeometry(aShape, {
    depth: 1.9,
    bevelEnabled: true,
    bevelThickness: 0.45,
    bevelSize: 0.72,
    bevelSegments: 2,
  });
  const aBezelMesh = new THREE.Mesh(aBezelGeo, bezelMat);
  aBezelMesh.position.z = 2.1;
  aBezelMesh.userData.skipLines = true;
  g.add(aBezelMesh);

  const aGeo = new THREE.ExtrudeGeometry(aShape, { depth: 1.6, bevelEnabled: false });
  const aMesh = new THREE.Mesh(aGeo, letterGlowMat);
  aMesh.position.z = 2.75;
  aMesh.userData.skipLines = true;
  g.add(aMesh);

  // 「A」字亮青白高光轮廓边线（沿正面外缘微凸 0.35m）
  const aPts = aShape.getPoints(16).map((pt) => new THREE.Vector3(pt.x, pt.y, 4.48));
  aPts.push(aPts[0].clone());
  const aContourMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(aPts, false, "centripetal", 0.05), 48, 0.36, 6, false),
    contourGlowMat,
  );
  aContourMesh.userData.skipLines = true;
  g.add(aContourMesh);

  // 「A」字标志性向右突出的箭头横杠（同样配备深色倒角外框 + 轮廓亮边）
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-5.8, -5.6);
  arrowShape.lineTo(4.2, -5.6);
  arrowShape.lineTo(4.2, -8.4);
  arrowShape.lineTo(10.8, -3.4);
  arrowShape.lineTo(4.2, 1.6);
  arrowShape.lineTo(4.2, -1.2);
  arrowShape.lineTo(-4.0, -1.2);
  arrowShape.closePath();

  const arrowBezelGeo = new THREE.ExtrudeGeometry(arrowShape, {
    depth: 1.9,
    bevelEnabled: true,
    bevelThickness: 0.42,
    bevelSize: 0.62,
    bevelSegments: 2,
  });
  const arrowBezelMesh = new THREE.Mesh(arrowBezelGeo, bezelMat);
  arrowBezelMesh.position.z = 2.15;
  arrowBezelMesh.userData.skipLines = true;
  g.add(arrowBezelMesh);

  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, { depth: 1.6, bevelEnabled: false });
  const arrowMesh = new THREE.Mesh(arrowGeo, letterGlowMat);
  arrowMesh.position.z = 2.8;
  arrowMesh.userData.skipLines = true;
  g.add(arrowMesh);

  const arrowPts = arrowShape.getPoints(12).map((pt) => new THREE.Vector3(pt.x, pt.y, 4.52));
  arrowPts.push(arrowPts[0].clone());
  const arrowContourMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arrowPts, false, "centripetal", 0.05), 36, 0.32, 6, false),
    contourGlowMat,
  );
  arrowContourMesh.userData.skipLines = true;
  g.add(arrowContourMesh);

  return g;
}

/**
 * 复仇者大厦（Avengers Tower · 纽约曼哈顿 200 Park Avenue）
 * 严格对照实景/模型参考图重构（总高 ~350 m）：
 * 1. 底层三层阶梯退台式暖米灰石材裙楼（规整矩形窗格 + 深色平屋顶平台，直接贴合卫星地表）
 * 2. 经典大弧形蓝银玻璃主塔身：左侧挺拔钢蓝玻璃直立面、中央巨幅抛物线大弧内凹银框网格幕墙、右侧斜切拉丝钛银主脊梁
 * 3. 240 m 悬挑半圆前端昆式战机停机坪 + 上方前倾悬挑复仇者全景大厅与外露 V/X 金属桁架 + 屋顶太阳能网格
 * 4. 双面巨型 3D 复仇者「A」字 + 背后发光圆环徽标（夜间「A」与圆环同步高亮发光！）
 * 5. 左侧不对称阶梯刀锋塔冠直插 350 m
 */
export function createAvengersTower(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "avengerstower";

  const envMap = makeManhattanEnvMap();
  const blueShellTex = makeBlueShellTextures();
  const atriumTex = makeAtriumGridTextures();
  const podiumTex = makePodiumStoneTextures();

  // 材质体系：日间清透金属与玻璃质感，夜间遵循暗黑曜石玻璃内透窗光标准（无外部泛光）
  const podiumStoneMat = new THREE.MeshStandardMaterial({
    map: podiumTex.dayMap,
    emissiveMap: podiumTex.nightMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.0,
    roughness: 0.78,
    metalness: 0.08,
  });
  const podiumRoofMat = stone(0x1f242b, 0.88, 0.06);
  const podiumCorniceMat = stone(0xe6e2d8, 0.65, 0.08);

  const blueGlassMat = new THREE.MeshPhysicalMaterial({
    map: blueShellTex.dayMap,
    emissiveMap: blueShellTex.nightMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.0,
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.36,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMap,
    envMapIntensity: 1.45,
  });

  const atriumGlassMat = new THREE.MeshPhysicalMaterial({
    map: atriumTex.dayMap,
    emissiveMap: atriumTex.nightMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.0,
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.32,
    clearcoat: 0.85,
    envMap,
    envMapIntensity: 1.3,
  });

  const brushedSilverMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9e1ea,
    roughness: 0.24,
    metalness: 0.78,
    clearcoat: 0.45,
    envMap,
    envMapIntensity: 1.35,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1b222c,
    roughness: 0.36,
    metalness: 0.62,
  });

  const loungeGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x20354b,
    emissive: new THREE.Color(0xffd28a),
    emissiveIntensity: 0.0,
    roughness: 0.12,
    metalness: 0.38,
    clearcoat: 1.0,
    envMap,
    envMapIntensity: 1.4,
  });

  const padDeckMat = stone(0x2c3440, 0.72, 0.22);

  // 「A」字与背后圆环专用发光材质（日间呈清晰冰蓝金属光泽，夜间同步璀璨自发光！）
  const logoRingGlowMat = new THREE.MeshStandardMaterial({
    color: 0xdcebf7,
    emissive: new THREE.Color(0x38d8ff),
    emissiveIntensity: 0.25,
    roughness: 0.18,
    metalness: 0.45,
  });
  const logoLetterGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.38,
  });
  const logoContourGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf0fdff,
    emissive: new THREE.Color(0xa5f3fc),
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.18,
  });
  const padGlowMat = new THREE.MeshStandardMaterial({
    color: 0x8be9ff,
    emissive: new THREE.Color(0x2cd8ff),
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.2,
  });

  // =========================================================================
  // 1. 底层三层阶梯退台式 200 Park Avenue 暖米灰石材裙楼（y = 0 ~ 52 m，直接贴合地表）
  // =========================================================================
  const addPodiumTier = (w: number, d: number, y0: number, h: number, chamfer: number, xOff = 0) => {
    const body = new THREE.Mesh(makeOctagonPrism(w, d, h, chamfer, 20), podiumStoneMat);
    body.position.set(xOff, y0, 0);
    body.userData.keepUv = true;
    body.userData.skipLines = true;
    root.add(body);

    // 顶部白色檐口收边 + 深色平屋顶露台
    const cornice = new THREE.Mesh(makeOctagonPrism(w + 1.2, d + 1.2, 1.1, chamfer, 20), podiumCorniceMat);
    cornice.position.set(xOff, y0 + h, 0);
    cornice.userData.skipLines = true;
    root.add(cornice);

    const roof = new THREE.Mesh(makeOctagonPrism(w - 1.2, d - 1.2, 0.35, chamfer, 20), podiumRoofMat);
    roof.position.set(xOff, y0 + h + 0.9, 0);
    roof.userData.skipLines = true;
    root.add(roof);
  };

  // 第 1 层最宽裙楼基座（y = 0 ~ 14 m）
  addPodiumTier(96, 56, 0, 14, 10, 2);
  // 第 2 层中阶退台（y = 14 ~ 26 m）
  addPodiumTier(84, 48, 14, 12, 10, 0);
  // 第 3 层高挑八角主裙楼（y = 26 ~ 52 m）
  addPodiumTier(74, 42, 26, 26, 11, -1);

  // =========================================================================
  // 2. 标志性大弧形蓝银玻璃主塔身（y = 52 ~ 244 m）
  //    还原参考图精髓：左侧挺拔钢蓝玻璃直墙 + 中央巨幅抛物线大弧内凹网格幕墙 + 右侧斜向拉丝钛银大脊梁
  // =========================================================================
  // 2a. 外层钢蓝玻璃弧形主壳（左侧实体塔身 + 上方顺滑拱起包覆中央大弧中庭，厚 32 m）
  const shellShape = new THREE.Shape();
  shellShape.moveTo(-34, 52);
  shellShape.lineTo(-17, 52);
  // 中央大弧内凹窗户的优雅左/顶抛物线轮廓（从 y=52, x=-17 攀升至 y=158, x=-15 再弧扫向右上方 x=+22, y=236）
  shellShape.bezierCurveTo(-18, 138, -14, 212, 20, 236);
  shellShape.lineTo(34, 240);
  shellShape.lineTo(34, 244);
  shellShape.lineTo(-34, 244);
  shellShape.closePath();

  const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
    depth: 32,
    bevelEnabled: false,
    curveSegments: 36,
  });
  shellGeo.translate(0, 0, -16);
  normalizeMetricUV(shellGeo, 34);
  const shellMesh = new THREE.Mesh(shellGeo, blueGlassMat);
  shellMesh.userData.keepUv = true;
  shellMesh.userData.skipLines = true;
  root.add(shellMesh);

  // 2b. 中央内凹大弧形银框深蓝网格玻璃中庭（厚 28 m，略微内退 2 m 形成强烈立体阴影层次！）
  const atriumShape = new THREE.Shape();
  atriumShape.moveTo(-18.5, 52);
  atriumShape.lineTo(25.5, 52);
  // 右侧斜向收分直抵大弧拱顶
  atriumShape.bezierCurveTo(22, 118, 10, 184, -3, 224);
  // 沿大弧曲线回落左侧
  atriumShape.bezierCurveTo(-14, 198, -18.5, 138, -18.5, 52);
  atriumShape.closePath();

  const atriumGeo = new THREE.ExtrudeGeometry(atriumShape, {
    depth: 28,
    bevelEnabled: false,
    curveSegments: 32,
  });
  atriumGeo.translate(0, 0, -14);
  normalizeMetricUV(atriumGeo, 28);
  const atriumMesh = new THREE.Mesh(atriumGeo, atriumGlassMat);
  atriumMesh.userData.keepUv = true;
  atriumMesh.userData.skipLines = true;
  root.add(atriumMesh);

  // 2c. 右侧斜扫玻璃翼芯与标志性双侧拉丝钛银大弧脊梁（从右基座 x=31, y=52 斜上直托悬挑甲板！）
  const rightSpineShape = new THREE.Shape();
  rightSpineShape.moveTo(23, 52);
  rightSpineShape.lineTo(31, 52);
  rightSpineShape.bezierCurveTo(25, 118, 17, 178, 11, 228);
  rightSpineShape.lineTo(3, 224);
  rightSpineShape.bezierCurveTo(10, 174, 18, 118, 23, 52);
  rightSpineShape.closePath();

  const rightSpineGeo = new THREE.ExtrudeGeometry(rightSpineShape, {
    depth: 30,
    bevelEnabled: false,
    curveSegments: 28,
  });
  rightSpineGeo.translate(0, 0, -15);
  normalizeMetricUV(rightSpineGeo, 34);
  const rightSpineMesh = new THREE.Mesh(rightSpineGeo, blueGlassMat);
  rightSpineMesh.userData.keepUv = true;
  rightSpineMesh.userData.skipLines = true;
  root.add(rightSpineMesh);

  // 勾勒大弧拱与右侧斜脊的醒目拉丝钛银金属包边条（双面，严格贴合参考图光洁银边）
  for (const sideZ of [-15.8, 15.8]) {
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-17.2, 52, sideZ),
      new THREE.Vector3(-16.8, 128, sideZ),
      new THREE.Vector3(-10.5, 192, sideZ),
      new THREE.Vector3(6.0, 228, sideZ),
      new THREE.Vector3(34.0, 240, sideZ),
    ]);
    const archTrim = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 40, 1.45, 10, false), brushedSilverMat);
    archTrim.userData.skipLines = true;
    root.add(archTrim);

    // 右侧斜向拉丝钛银主脊梁（底部微喇叭收脚坐落裙楼顶面）
    const diagCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(29.5, 52, sideZ * 0.96),
      new THREE.Vector3(23.5, 118, sideZ * 0.96),
      new THREE.Vector3(15.5, 180, sideZ * 0.96),
      new THREE.Vector3(9.5, 228, sideZ * 0.96),
    ]);
    const diagTrim = new THREE.Mesh(new THREE.TubeGeometry(diagCurve, 32, 1.85, 10, false), brushedSilverMat);
    diagTrim.userData.skipLines = true;
    root.add(diagTrim);
  }

  // 左侧圆角弧面立柱收边与清晰水平分段金属腰线
  for (const ly of [104, 156, 206, 240]) {
    box(root, brushedSilverMat, 18, 1.3, 32.8, -25.5, ly, 0);
  }

  // =========================================================================
  // 3. 240 m 悬挑半圆前端「昆式战机停机坪」（还原参考图修长纤薄圆弧悬挑甲板！）
  // =========================================================================
  const makeLandingPadShape = (extra = 0) => {
    const s = new THREE.Shape();
    const r = 13.8 + extra;
    s.moveTo(-26, -(16.0 + extra));
    s.lineTo(44, -r);
    s.absarc(44, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-26, 16.0 + extra);
    s.closePath();
    return s;
  };
  const padRimGeo = new THREE.ExtrudeGeometry(makeLandingPadShape(1.4), {
    depth: 2.6,
    bevelEnabled: false,
    curveSegments: 36,
  });
  padRimGeo.rotateX(Math.PI / 2);
  const padRimMesh = new THREE.Mesh(padRimGeo, brushedSilverMat);
  padRimMesh.position.set(0, 241.6, 0);
  padRimMesh.userData.skipLines = true;
  root.add(padRimMesh);

  const padDeckGeo = new THREE.ExtrudeGeometry(makeLandingPadShape(0), {
    depth: 1.0,
    bevelEnabled: false,
    curveSegments: 36,
  });
  padDeckGeo.rotateX(Math.PI / 2);
  const padDeckMesh = new THREE.Mesh(padDeckGeo, padDeckMat);
  padDeckMesh.position.set(0, 242.5, 0);
  padDeckMesh.userData.skipLines = true;
  root.add(padDeckMesh);

  // 停机坪圆形着陆靶环与外缘微弧引航光带
  const padRing = new THREE.Mesh(new THREE.RingGeometry(8.6, 10.0, 36), padGlowMat);
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(42, 242.65, 0);
  padRing.userData.skipLines = true;
  root.add(padRing);

  const padArcGlow = new THREE.Mesh(new THREE.TorusGeometry(14.8, 0.42, 8, 32, Math.PI), padGlowMat);
  padArcGlow.rotation.x = Math.PI / 2;
  padArcGlow.rotation.z = -Math.PI / 2;
  padArcGlow.position.set(44, 241.2, 0);
  padArcGlow.userData.skipLines = true;
  root.add(padArcGlow);

  // =========================================================================
  // 4. 244 ~ 282 m 悬挑前倾复仇者全景大厅 + 外露斜撑桁架 + 屋顶太阳能网格板
  // =========================================================================
  // 左侧实心主塔段（y = 244 ~ 282 m，承托巨型 A 徽标与上方刀锋塔冠）
  const upperTowerBase = box(root, blueGlassMat, 36, 38, 31, -16, 244, 0);
  upperTowerBase.userData.keepUv = true;

  // 右侧前倾悬挑全景休息厅（y = 256 ~ 282 m，底部腾空留出机库/停机坪净高，前端锐利前倾！）
  const loungeShape = new THREE.Shape();
  loungeShape.moveTo(0, 256);
  loungeShape.lineTo(31, 256);
  loungeShape.lineTo(37, 279);
  loungeShape.lineTo(35, 282);
  loungeShape.lineTo(0, 282);
  loungeShape.closePath();
  const loungeGeo = new THREE.ExtrudeGeometry(loungeShape, { depth: 28, bevelEnabled: false });
  loungeGeo.translate(0, 0, -14);
  const loungeMesh = new THREE.Mesh(loungeGeo, loungeGlassMat);
  loungeMesh.userData.skipLines = true;
  root.add(loungeMesh);

  // 悬挑大厅上/下银色水平结构边框与前端深色倾斜玻璃幕面
  box(root, brushedSilverMat, 72, 2.2, 31.6, 1, 280.8, 0);
  box(root, brushedSilverMat, 38, 2.0, 29.6, 16, 255.2, 0);
  box(root, darkTrimMat, 14, 18, 28.6, 27, 260, 0);

  // 大厅与停机坪之间的标志性外露斜撑金属桁架（V/X 钢构，对应参考图 A 字右侧镂空钢结构）
  for (const sideZ of [-14.2, 14.2]) {
    addStrut(root, brushedSilverMat, new THREE.Vector3(2, 243, sideZ), new THREE.Vector3(12, 256, sideZ), 0.72);
    addStrut(root, brushedSilverMat, new THREE.Vector3(12, 243, sideZ), new THREE.Vector3(2, 256, sideZ), 0.72);
    addStrut(root, brushedSilverMat, new THREE.Vector3(12, 243, sideZ), new THREE.Vector3(24, 256, sideZ), 0.72);
    addStrut(root, brushedSilverMat, new THREE.Vector3(2, 257, sideZ), new THREE.Vector3(14, 280, sideZ), 0.85);
    addStrut(root, brushedSilverMat, new THREE.Vector3(14, 257, sideZ), new THREE.Vector3(26, 280, sideZ), 0.85);
    addStrut(root, brushedSilverMat, new THREE.Vector3(26, 257, sideZ), new THREE.Vector3(34, 279, sideZ), 0.85);
  }

  // 282 m 悬挑大厅平屋顶黑色太阳能/天窗阵列板
  box(root, darkTrimMat, 30, 0.9, 23, 17, 283.0, 0);

  // =========================================================================
  // 5. 282 ~ 352 m 左侧不对称阶梯刀锋塔冠（钢蓝玻璃本体 + 右缘阶梯拉丝钛银背脊）
  // =========================================================================
  const crownShape = new THREE.Shape();
  crownShape.moveTo(-34, 282);
  crownShape.lineTo(-2, 282);
  crownShape.lineTo(-8, 298);
  crownShape.lineTo(-11, 302);
  crownShape.lineTo(-16, 326);
  crownShape.lineTo(-21, 352);
  crownShape.lineTo(-34, 352);
  crownShape.closePath();

  const crownGeo = new THREE.ExtrudeGeometry(crownShape, { depth: 27, bevelEnabled: false });
  crownGeo.translate(0, 0, -13.5);
  normalizeMetricUV(crownGeo, 34);
  const crownMesh = new THREE.Mesh(crownGeo, blueGlassMat);
  crownMesh.userData.keepUv = true;
  crownMesh.userData.skipLines = true;
  root.add(crownMesh);

  // 刀锋塔冠右侧阶梯斜扫银色金属脊背与顶部收边
  const crownSpineShape = new THREE.Shape();
  crownSpineShape.moveTo(-4.5, 282);
  crownSpineShape.lineTo(0.5, 282);
  crownSpineShape.lineTo(-6.5, 301);
  crownSpineShape.lineTo(-13.5, 327);
  crownSpineShape.lineTo(-18.5, 352);
  crownSpineShape.lineTo(-22.5, 352);
  crownSpineShape.lineTo(-17.5, 326);
  crownSpineShape.lineTo(-10.5, 300);
  crownSpineShape.closePath();

  const crownSpineGeo = new THREE.ExtrudeGeometry(crownSpineShape, { depth: 28.4, bevelEnabled: false });
  crownSpineGeo.translate(0, 0, -14.2);
  const crownSpineMesh = new THREE.Mesh(crownSpineGeo, brushedSilverMat);
  crownSpineMesh.userData.skipLines = true;
  root.add(crownSpineMesh);

  // 塔冠顶盖银边与航空障碍红灯
  box(root, brushedSilverMat, 16, 1.2, 28.2, -26.5, 352, 0);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: new THREE.Color(0xff2d20),
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), beaconMat);
  beacon.position.set(-28, 354.5, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // =========================================================================
  // 6. 双面巨型 3D 复仇者「A」字 + 背后发光圆环徽标（位于 y = 263 m 标志性高位）
  // =========================================================================
  const logoFront = buildAvengersLogo(darkTrimMat, logoRingGlowMat, logoLetterGlowMat, logoContourGlowMat);
  logoFront.position.set(-14.5, 263.5, -15.6);
  logoFront.rotation.y = Math.PI;
  root.add(logoFront);

  const logoBack = buildAvengersLogo(darkTrimMat, logoRingGlowMat, logoLetterGlowMat, logoContourGlowMat);
  logoBack.position.set(-14.5, 263.5, 15.6);
  root.add(logoBack);

  // =========================================================================
  // 7. 夜间模式：暗黑曜石玻璃内透窗光 + 复仇者「A」与背后圆环同步高亮发光 + 停机坪引航光环
  // =========================================================================
  root.userData.setNightMode = (isNight: boolean) => {
    // 玻璃与石材主楼切暗，仅靠内部窗光贴图自发光（无外部泛光）
    blueGlassMat.color.setHex(isNight ? 0x0d1520 : 0xffffff);
    blueGlassMat.emissiveIntensity = isNight ? 1.35 : 0.0;
    blueGlassMat.envMapIntensity = isNight ? 0.12 : 1.45;

    atriumGlassMat.color.setHex(isNight ? 0x0c131d : 0xffffff);
    atriumGlassMat.emissiveIntensity = isNight ? 1.30 : 0.0;
    atriumGlassMat.envMapIntensity = isNight ? 0.12 : 1.3;

    podiumStoneMat.color.setHex(isNight ? 0x1d2026 : 0xffffff);
    podiumStoneMat.emissiveIntensity = isNight ? 1.25 : 0.0;

    brushedSilverMat.color.setHex(isNight ? 0x3b4654 : 0xd9e1ea);
    brushedSilverMat.envMapIntensity = isNight ? 0.16 : 1.35;

    // 悬挑复仇者全景大厅暖金内透
    loungeGlassMat.color.setHex(isNight ? 0x162230 : 0x20354b);
    loungeGlassMat.emissiveIntensity = isNight ? 0.95 : 0.0;
    loungeGlassMat.envMapIntensity = isNight ? 0.15 : 1.4;

    // 核心亮点：夜间「A」字本体与「A」背后圆环同步明亮发光！
    // 面光略收、边缘轮廓高光璀璨，凸显深色金属倒角框与立体轮廓感
    logoRingGlowMat.emissiveIntensity = isNight ? 1.55 : 0.22;
    logoLetterGlowMat.emissiveIntensity = isNight ? 1.65 : 0.28;
    logoContourGlowMat.emissiveIntensity = isNight ? 3.2 : 0.45;

    // 停机坪引航光环与塔顶航空红灯
    padGlowMat.emissiveIntensity = isNight ? 2.1 : 0.35;
    beaconMat.emissiveIntensity = isNight ? 3.5 : 0.35;
  };

  return root;
}
