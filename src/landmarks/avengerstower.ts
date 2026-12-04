import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 程序化生成曼哈顿晴空天际线反射贴图（供复仇者大厦蓝银玻璃幕墙与钛银大弧脊反射使用）
 */
function makeManhattanEnvMap(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#1c3c6b");
  grad.addColorStop(0.35, "#4f8ec4");
  grad.addColorStop(0.52, "#c6e1f5");
  grad.addColorStop(0.55, "#5a6c7e");
  grad.addColorStop(0.75, "#283546");
  grad.addColorStop(1.0, "#141c27");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  g.fillStyle = "rgba(255, 255, 255, 0.28)";
  g.fillRect(0, 118, w, 14);
  for (let i = 0; i < 36; i++) {
    const x = (i * 17 + 9) % w;
    const bh = 24 + ((i * 29) % 48);
    g.fillStyle = i % 2 === 0 ? "rgba(180, 215, 245, 0.22)" : "rgba(35, 50, 72, 0.34)";
    g.fillRect(x, 134, 9, bh);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 程序化生成复仇者大厦蓝银玻璃幕墙日/夜贴图（高精度楼层窗格 + 夜间醒目暖金办公层与青蓝实验室光带）
 */
function makeStarkGlassTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 512;
  const dc = document.createElement("canvas");
  dc.width = w;
  dc.height = h;
  const dg = dc.getContext("2d")!;
  const grad = dg.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#6397c4");
  grad.addColorStop(0.5, "#3e6c96");
  grad.addColorStop(1, "#264766");
  dg.fillStyle = grad;
  dg.fillRect(0, 0, w, h);

  dg.fillStyle = "rgba(18, 30, 44, 0.58)";
  for (let y = 0; y < h; y += 24) {
    dg.fillRect(0, y, w, 3.5);
  }
  dg.fillStyle = "rgba(190, 228, 252, 0.16)";
  for (let x = 0; x < w; x += 24) {
    dg.fillRect(x, 0, 2.2, h);
  }

  const nc = document.createElement("canvas");
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#010306";
  ng.fillRect(0, 0, w, h);
  const rowCount = Math.floor(h / 24);
  for (let row = 0; row < rowCount; row++) {
    const y = row * 24 + 8;
    for (let col = 0; col < 12; col++) {
      // 稀疏自然的曼哈顿夜间星点窗灯（约 22% 亮灯率，含零星暖黄办公间与少量冰蓝实验室）
      const hash = (row * 37 + col * 19 + row * col * 7) % 29;
      if (hash > 5) continue;
      const isCyanLab = hash === 0;
      const alpha = 0.55 + (hash % 3) * 0.16;
      ng.fillStyle = isCyanLab
        ? `rgba(92, 232, 255, ${alpha.toFixed(2)})`
        : `rgba(255, 222, 162, ${alpha.toFixed(2)})`;
      const winW = hash % 2 === 0 ? 11 : 7;
      ng.fillRect(col * 21 + 5, y, winW, 6);
    }
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.repeat.set(1.0, 1.0);
  dayMap.colorSpace = THREE.SRGBColorSpace;
  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.RepeatWrapping;
  nightMap.repeat.set(1.0, 1.0);
  nightMap.colorSpace = THREE.SRGBColorSpace;
  return { dayMap, nightMap };
}

/**
 * 程序化生成原大都会保险大厦（200 Park Ave）底层十层现代主义竖向肋条石材幕墙贴图
 */
function makeMetLifePodiumTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 128;
  const dc = document.createElement("canvas");
  dc.width = w;
  dc.height = h;
  const dg = dc.getContext("2d")!;
  dg.fillStyle = "#95a5b8";
  dg.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) {
    dg.fillStyle = "#25394f";
    dg.fillRect(0, y + 3, w, 10);
  }
  dg.fillStyle = "#b8c5d4";
  for (let x = 0; x < w; x += 18) {
    dg.fillRect(x, 0, 4.5, h);
  }

  const nc = document.createElement("canvas");
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#020408";
  ng.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) {
    for (let x = 0; x < w; x += 18) {
      const h2 = (x * 7 + y * 11) % 19;
      if (h2 > 4) continue;
      ng.fillStyle = h2 === 0 ? "rgba(120, 226, 255, 0.72)" : "rgba(255, 218, 155, 0.75)";
      ng.fillRect(x + 5, y + 6, 8, 5);
    }
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.repeat.set(1.2, 0.85);
  dayMap.colorSpace = THREE.SRGBColorSpace;
  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.RepeatWrapping;
  nightMap.repeat.set(1.2, 0.85);
  nightMap.colorSpace = THREE.SRGBColorSpace;
  return { dayMap, nightMap };
}

/** 构造八角切角棱柱（还原 200 Park Avenue 原大都会保险大厦经典八边形平面，带规范 UV） */
function makeOctagonPrism(w: number, d: number, h: number, chamfer = 12): THREE.BufferGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const c = Math.min(chamfer, hw * 0.4, hd * 0.4);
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
  // 规范化 UV 至 [0..1] 区间，确保玻璃与石材幕墙窗格清晰锐利
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / Math.max(w, d), uv.getY(i) / h);
  }
  uv.needsUpdate = true;
  return geo;
}

/** 构造标志性 3D 复仇者联盟「A」字发光徽标（金属开口圆环 + 锐利斜切发光 A 字） */
function buildAvengersLogo(ringMat: THREE.Material, glowMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(13.5, 1.6, 10, 36, Math.PI * 1.72), ringMat);
  ring.rotation.z = 0.42;
  g.add(ring);

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(3.8, 32.0, 2.6), glowMat);
  leftLeg.position.set(-4.8, 0.8, 0.5);
  leftLeg.rotation.z = -0.34;
  g.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(3.8, 27.5, 2.6), glowMat);
  rightLeg.position.set(5.6, -0.5, 0.5);
  g.add(rightLeg);

  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(13.8, 3.2, 2.6), glowMat);
  crossBar.position.set(-0.2, -4.0, 0.5);
  g.add(crossBar);

  return g;
}

/**
 * 复仇者大厦 / 斯塔克大厦（Avengers Tower · 美国纽约曼哈顿 200 Park Avenue · v2 精修版）
 * 严格还原 MCU 经典轮廓与标志性大跨度弧形悬挑：
 * 1. 保留 200 Park Ave 原大都会保险大厦底层十层八角石材裙楼（80 × 44 × 46 m）
 * 2. 标志性「巨型斜扫弧形钛银外骨骼拱脊」自基座左翼优雅腾跃至右翼 y = 228 m，
 *    与后退的蓝银玻璃主塔身共同托举大幅悬挑的梯形昆式战机停机坪
 * 3. 顶层阶梯式复仇者玻璃大厅、双面巨型 3D 青蓝发光「A」字徽标与直插 348 m 的单侧流线刀锋塔冠
 */
export function createAvengersTower(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "avengerstower";

  const envMap = makeManhattanEnvMap();
  const starkTex = makeStarkGlassTextures();
  const metlifeTex = makeMetLifePodiumTextures();

  const metlifeMat = new THREE.MeshStandardMaterial({
    map: metlifeTex.dayMap,
    emissiveMap: metlifeTex.nightMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.0,
    roughness: 0.78,
    metalness: 0.12,
  });
  const starkGlassMat = new THREE.MeshPhysicalMaterial({
    map: starkTex.dayMap,
    emissiveMap: starkTex.nightMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.0,
    envMap,
    envMapIntensity: 1.35,
    color: 0xdbeeff,
    roughness: 0.12,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbe2eb,
    envMap,
    envMapIntensity: 1.3,
    roughness: 0.22,
    metalness: 0.8,
    clearcoat: 0.45,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x242c38,
    roughness: 0.42,
    metalness: 0.68,
  });
  const padDeckMat = stone(0x3a4352, 0.76, 0.22);
  const arcCyanMat = new THREE.MeshStandardMaterial({
    color: 0x7be8ff,
    emissive: new THREE.Color(0x2cd8ff),
    emissiveIntensity: 0.65,
    roughness: 0.18,
    metalness: 0.2,
  });
  const loungeWarmMat = new THREE.MeshStandardMaterial({
    color: 0x7da6c9,
    emissive: new THREE.Color(0xffd088),
    emissiveIntensity: 0.0,
    roughness: 0.15,
    metalness: 0.25,
  });

  // =========================================================================
  // 1. 与主塔浑然一体的 200 Park Avenue 现代冷银石材-玻璃八角裙楼与阶梯过渡领（y = 0 ~ 50 m）
  // =========================================================================
  const podium = new THREE.Mesh(makeOctagonPrism(74, 42, 38, 11), metlifeMat);
  podium.userData.keepUv = true;
  root.add(podium);

  // 钛银金属收边与内收玻璃过渡中庭（让裙楼与上方蓝银玻璃主塔流畅衔接，不再突兀割裂）
  const podiumRim = new THREE.Mesh(makeOctagonPrism(76, 44, 2.2, 11), titaniumMat);
  podiumRim.position.y = 38;
  root.add(podiumRim);

  const transitionAtrium = new THREE.Mesh(makeOctagonPrism(66, 38, 8.2, 9), starkGlassMat);
  transitionAtrium.position.set(-2, 40.2, 0);
  transitionAtrium.userData.keepUv = true;
  root.add(transitionAtrium);

  const transitionCollar = new THREE.Mesh(makeOctagonPrism(68, 39, 1.8, 9), titaniumMat);
  transitionCollar.position.set(-2, 48.2, 0);
  root.add(transitionCollar);

  // 精致公园大道玻璃门厅柱廊 + 钛银悬挑雨篷 + 微弱青蓝迎宾灯槽（取代笨重黑块）
  box(root, starkGlassMat, 34, 11, 2.2, -2, 0, -20.8);
  for (const px of [-18, -9, 0, 9, 14]) {
    box(root, titaniumMat, 1.4, 12.2, 2.8, px, 0, -21.6);
  }
  box(root, titaniumMat, 38, 1.2, 5.5, -2, 11.4, -22.2);
  box(root, arcCyanMat, 36, 0.38, 0.5, -2, 11.1, -24.7);

  // =========================================================================
  // 2. 斯塔克蓝银弧面玻璃主塔身（宽面沿 X 轴展开，向 +X 右侧大幅悬挑停机坪，极富电影雕塑感！）
  // =========================================================================
  // 下段八角玻璃主楼（y = 48 ~ 145 m）
  const shaftLower = new THREE.Mesh(makeOctagonPrism(60, 34, 97, 8), starkGlassMat);
  shaftLower.position.set(-4, 48, 0);
  shaftLower.userData.keepUv = true;
  root.add(shaftLower);

  // 中上段斜收玻璃塔身（y = 145 ~ 230 m，重心略偏左侧 -X，右侧留出巨型弧形悬挑空间！）
  const shaftUpper = new THREE.Mesh(makeOctagonPrism(48, 30, 85, 7), starkGlassMat);
  shaftUpper.position.set(-8, 145, 0);
  shaftUpper.userData.keepUv = true;
  root.add(shaftUpper);

  // 左侧垂直钛银主骨柱与水平楼层金属腰线
  for (const sz of [-15.5, 15.5]) {
    box(root, titaniumMat, 3.4, 192, 3.2, -31.5, 40, sz);
  }
  for (const ly of [96, 145, 188, 224]) {
    const bw = ly < 145 ? 62 : 50;
    const bx = ly < 145 ? -4 : -8;
    box(root, titaniumMat, bw, 2.2, 35, bx, ly, 0);
  }

  // =========================================================================
  // 3. MCU 标志性「巨型斜扫弧形钛银大拱脊」（从右翼基座向右上腾跃并托举悬挑停机坪！）
  // =========================================================================
  const buildHeroArch = (sideZ: number) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(26, 38, sideZ),
      new THREE.Vector3(16, 118, sideZ * 0.96),
      new THREE.Vector3(22, 184, sideZ * 0.92),
      new THREE.Vector3(46, 226, sideZ * 0.85),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 2.8, 10, false), titaniumMat);
    root.add(tube);

    // 伴生方舟反应堆青蓝能量光槽
    const glowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(22, 52, sideZ * 0.94),
      new THREE.Vector3(14, 120, sideZ * 0.90),
      new THREE.Vector3(20, 184, sideZ * 0.86),
      new THREE.Vector3(43, 224, sideZ * 0.80),
    ]);
    const glowTube = new THREE.Mesh(new THREE.TubeGeometry(glowCurve, 26, 0.65, 6, false), arcCyanMat);
    root.add(glowTube);
  };
  buildHeroArch(-16.5);
  buildHeroArch(16.5);

  // 右侧大弧拱下方的斜向玻璃翼面（让弧形悬挑与主塔浑然一体）
  const wingShape = new THREE.Shape();
  wingShape.moveTo(14, 48);
  wingShape.lineTo(24, 48);
  wingShape.lineTo(18, 130);
  wingShape.lineTo(24, 186);
  wingShape.lineTo(44, 226);
  wingShape.lineTo(14, 226);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 28, bevelEnabled: false });
  wingGeo.translate(0, 0, -14);
  const wingMesh = new THREE.Mesh(wingGeo, darkSteelMat);
  root.add(wingMesh);

  // =========================================================================
  // 4. 标志性 y = 228 m 流线圆弧前端「昆式战机停机坪」（对照 MCU 实景：半圆弧悬挑甲板！）
  // =========================================================================
  const makeCurvedPadShape = (extra = 0) => {
    const s = new THREE.Shape();
    const r = 15.2 + extra;
    s.moveTo(-14, -(17.5 + extra));
    s.lineTo(39, -r);
    s.absarc(39, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-14, 17.5 + extra);
    s.closePath();
    return s;
  };
  // 钛银流线圆弧外包边底盘
  const padRimGeo = new THREE.ExtrudeGeometry(makeCurvedPadShape(1.1), { depth: 3.4, bevelEnabled: false, curveSegments: 32 });
  padRimGeo.rotateX(Math.PI / 2);
  const padRimMesh = new THREE.Mesh(padRimGeo, titaniumMat);
  padRimMesh.position.set(0, 228.8, 0);
  root.add(padRimMesh);

  // 深灰圆弧飞行甲板主面
  const padGeo = new THREE.ExtrudeGeometry(makeCurvedPadShape(0), { depth: 1.4, bevelEnabled: false, curveSegments: 32 });
  padGeo.rotateX(Math.PI / 2);
  const padMesh = new THREE.Mesh(padGeo, padDeckMat);
  padMesh.position.set(0, 230.0, 0);
  root.add(padMesh);

  // 沿圆弧前端外缘的青蓝方舟引航弧光带 + 甲板中央圆形着陆光环
  const padArcGlow = new THREE.Mesh(
    new THREE.TorusGeometry(15.6, 0.55, 8, 28, Math.PI),
    arcCyanMat,
  );
  padArcGlow.rotation.x = Math.PI / 2;
  padArcGlow.rotation.z = -Math.PI / 2;
  padArcGlow.position.set(39, 229.6, 0);
  root.add(padArcGlow);

  const padRing = new THREE.Mesh(new THREE.RingGeometry(8.5, 10.2, 32), arcCyanMat);
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(37, 230.15, 0);
  root.add(padRing);

  // =========================================================================
  // 5. 顶层阶梯式复仇者玻璃大厅 + 不对称流线刀锋塔冠（直抵 348 m！）
  // =========================================================================
  // 双层复仇者全景大厅（y = 230 ~ 256 m）
  box(root, loungeWarmMat, 46, 22, 28, -8, 230, 0);
  box(root, titaniumMat, 50, 2.8, 31, -8, 252, 0);
  // 阶梯收分高层实验室（y = 254 ~ 286 m）
  box(root, starkGlassMat, 40, 30, 25, -11, 254, 0);
  box(root, titaniumMat, 44, 2.6, 27, -11, 284, 0);

  // 标志性「不对称斜切弧形刀锋塔冠」（左侧优雅直插 348 m，右侧流线斜切收落）
  const crownShape = new THREE.Shape();
  crownShape.moveTo(-31, 0);
  crownShape.lineTo(10, 0);
  crownShape.lineTo(4, 22);
  crownShape.lineTo(-10, 48);
  crownShape.lineTo(-24, 64); // 284 + 64 = 348 m！
  crownShape.lineTo(-30, 62);
  crownShape.lineTo(-31, 30);
  crownShape.closePath();
  const crownGeo = new THREE.ExtrudeGeometry(crownShape, { depth: 23, bevelEnabled: false });
  crownGeo.translate(0, 0, -11.5);
  const crownGlass = new THREE.Mesh(crownGeo, starkGlassMat);
  crownGlass.position.set(0, 284, 0);
  root.add(crownGlass);

  // 刀锋塔冠左侧钛银收边与顶部航空天线
  const finEdge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 65, 24.5), titaniumMat);
  finEdge.position.set(-30.6, 315, 0);
  finEdge.rotation.z = -0.04;
  root.add(finEdge);
  cyl(root, titaniumMat, 0.35, 1.1, 14, -27, 346, 0, 8);

  // =========================================================================
  // 6. 双面巨型 3D 青蓝发光「A」字复仇者徽标（安装于南北宽阔主立面，清晰无遮挡！）
  // =========================================================================
  const avengersLogoFront = buildAvengersLogo(titaniumMat, arcCyanMat);
  avengersLogoFront.position.set(-10, 268, -14.2);
  avengersLogoFront.rotation.y = Math.PI;
  root.add(avengersLogoFront);

  const avengersLogoBack = buildAvengersLogo(titaniumMat, arcCyanMat);
  avengersLogoBack.position.set(-10, 268, 14.2);
  root.add(avengersLogoBack);

  const logoLight = new THREE.PointLight(0x38d8ff, 0, 150, 1.5);
  logoLight.position.set(-10, 268, -32);
  const padLight = new THREE.PointLight(0xffd288, 0, 130, 1.6);
  padLight.position.set(28, 244, -22);
  root.add(logoLight, padLight);

  root.userData.setNightMode = (isNight: boolean) => {
    // 白天保持清透蓝银玻璃反射；夜间切为深邃黑曜摩天楼体 + 稀疏星点窗灯 + 醒目青蓝 A 字徽标与弧光槽
    starkGlassMat.color.setHex(isNight ? 0x101824 : 0xdbeeff);
    starkGlassMat.envMapIntensity = isNight ? 0.18 : 1.35;
    starkGlassMat.emissiveIntensity = isNight ? 1.55 : 0.0;

    metlifeMat.color.setHex(isNight ? 0x262d38 : 0xffffff);
    metlifeMat.emissiveIntensity = isNight ? 1.35 : 0.0;

    titaniumMat.color.setHex(isNight ? 0x455264 : 0xdbe2eb);
    titaniumMat.envMapIntensity = isNight ? 0.28 : 1.3;

    loungeWarmMat.color.setHex(isNight ? 0x1a2636 : 0x7da6c9);
    loungeWarmMat.emissiveIntensity = isNight ? 0.55 : 0.0;

    arcCyanMat.emissiveIntensity = isNight ? 3.4 : 0.65;
    logoLight.intensity = isNight ? 360 : 0.0;
    padLight.intensity = isNight ? 200 : 0.0;
  };

  return root;
}
