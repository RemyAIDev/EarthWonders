import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 确定性伪随机函数，避免规则模运算在远景产生几何马赛克/摩尔纹
 */
function hash2(a: number, b: number): number {
  let n = Math.imul(a * 374761393 + b * 668265263, 1274126177);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/**
 * 程序化生成滨海湾金沙 55 层酒店幕墙纹理：
 * - 日间：经典香槟银白横向阳台挑板 + 清透蓝灰玻璃幕墙（清爽高级，无杂乱花纹）
 * - 夜间：深邃夜蓝玻璃 + 自然随机散落的暖白客房灯光 + 柔和横向香槟色建筑洗墙灯线
 */
function makeMbsFacadeTexture(night: boolean, floors = 32): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = night ? "#141e2e" : "#8aa4b8";
  ctx.fillRect(0, 0, 512, 512);

  const cols = 18;
  const fh = 512 / floors;
  const cw = 512 / cols;

  for (let f = 0; f < floors; f++) {
    const y = f * fh;
    // 横向标志性银白/香槟色阳台挑板
    ctx.fillStyle = night ? "#3a4658" : "#e3e8ee";
    ctx.fillRect(0, y, 512, Math.max(2.2, fh * 0.22));
    // 阳台下缘柔和投影
    ctx.fillStyle = night ? "#0e1522" : "rgba(38, 56, 74, 0.28)";
    ctx.fillRect(0, y + fh * 0.22, 512, Math.max(1.2, fh * 0.12));

    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const r = hash2(f + 11, c + 29);
      if (night) {
        if (r < 0.26) {
          // 约 26% 客房亮起柔和暖白/香槟金灯光（自然散落，绝无规则马赛克）
          ctx.fillStyle = r < 0.16 ? "#ffe8b0" : "#ffd27d";
        } else if (r < 0.31) {
          ctx.fillStyle = "#c8e6ff";
        } else {
          ctx.fillStyle = "#172334";
        }
      } else {
        // 日间清透浅蓝灰玻璃，带极细微天空反射明暗变化
        ctx.fillStyle = r < 0.35 ? "#9ab5c9" : r < 0.72 ? "#7f9eb5" : "#6c8ca4";
      }
      ctx.fillRect(x + 1.5, y + fh * 0.34, cw - 3, fh * 0.62);
      // 细窄竖向铝框
      ctx.fillStyle = night ? "#223044" : "#cfd9e2";
      ctx.fillRect(x, y + fh * 0.22, 1.5, fh * 0.78);
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 程序化生成无边泳池水波纹理
 */
function makePoolWaterTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 512;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 256, 512);
  grad.addColorStop(0, "#0ea5e9");
  grad.addColorStop(0.5, "#38bdf8");
  grad.addColorStop(1, "#0284c7");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(128, y + (y % 48 === 0 ? 8 : -8), 256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 新加坡滨海湾金沙（Marina Bay Sands）1:1 真实世界尺度精修版：
 * - 还原真实香槟银白横向阳台 + 清透蓝灰玻璃幕墙配色，上下 55 层连续无缝覆盖、彻底消除马赛克摩尔纹与底层遮挡
 * - 连续光滑 ExtrudeGeometry 曲线双腿塔楼（东腿 26° 优雅内倾、23 层中庭汇合）
 * - 340 m 船形空中花园（北端 66 m 悬挑）+ 150 m 发光无边泳池 + 观景餐厅亭 + 多叶簇热带棕榈树林 + 西侧滨海湾购物中心裙房
 */
export function createMarinaBaySands(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const upperDayTex = makeMbsFacadeTexture(false, 28);
  const upperNightTex = makeMbsFacadeTexture(true, 28);
  const lowerDayTex = makeMbsFacadeTexture(false, 8);
  const lowerNightTex = makeMbsFacadeTexture(true, 8);
  const poolTex = makePoolWaterTexture();

  const upperFacadeMat = new THREE.MeshStandardMaterial({
    color: upperDayTex ? 0xffffff : 0x8aa4b8,
    map: upperDayTex,
    emissive: 0x000000,
    emissiveMap: upperNightTex,
    emissiveIntensity: 0.0,
    roughness: 0.28,
    metalness: 0.36,
  });
  const lowerFacadeMat = new THREE.MeshStandardMaterial({
    color: lowerDayTex ? 0xffffff : 0x8aa4b8,
    map: lowerDayTex,
    emissive: 0x000000,
    emissiveMap: lowerNightTex,
    emissiveIntensity: 0.0,
    roughness: 0.28,
    metalness: 0.36,
  });

  const concreteChampagneMat = stone(0xe8e4dc, 0.7, 0.12); // 经典暖香槟银白混凝土翼墙
  const darkAtriumMat = new THREE.MeshPhysicalMaterial({
    color: 0x203142,
    roughness: 0.18,
    metalness: 0.35,
    clearcoat: 0.6,
  });
  const hullSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe8edf2,
    roughness: 0.3,
    metalness: 0.52,
  });
  const hullDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2d3c4e,
    roughness: 0.4,
    metalness: 0.58,
  });
  const deckWoodMat = stone(0xc4a074, 0.82, 0.04);
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    map: poolTex,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.18,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 0.95,
  });
  const glassRailMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.45,
  });
  const palmTrunkMat = stone(0x70563c, 0.9);
  const palmLeafMat = new THREE.MeshStandardMaterial({
    color: 0x2c6e3b,
    roughness: 0.82,
  });
  const rimLedMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const pavilionGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffc857,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });

  // 1. 底部滨海广场基座与西侧滨海湾购物中心玻璃裙房
  box(root, stone(0xb2bac2, 0.84, 0.08), 86, 6, 300, -4, 0, -6);
  box(root, darkAtriumMat, 62, 14, 274, -2, 6, -6);
  for (const pz of [-82, -4, 74]) {
    box(root, concreteChampagneMat, 34, 15, 62, 54, 0, pz);
    box(root, darkAtriumMat, 30, 12, 54, 54, 15, pz);
    box(root, hullSteelMat, 36, 1.4, 64, 54, 27, pz);
  }

  // 2. 三座 55 层微倾双腿酒店塔楼（高 194 m，全高无缝香槟银白玻璃阳台幕墙）
  const towerZList = [84, -4, -92];
  const towerHeight = 194;
  const towerDepthZ = 56;
  const lowerH = 94;

  // 精确的平滑双腿外轮廓函数（确保幕墙面板严丝合缝贴在混凝土核心外侧，不被遮挡）
  const eastOuterX = (t: number) => -36.0 + 23.0 * Math.pow(t, 0.88);
  const westOuterX = (t: number) => 21.5 - 9.0 * Math.pow(t, 0.88);

  const buildLegGeo = (isWest: boolean) => {
    const s = new THREE.Shape();
    if (isWest) {
      s.moveTo(8.5, 0);
      s.lineTo(21.2, 0);
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        s.lineTo(westOuterX(t) - 0.3, t * lowerH);
      }
      s.lineTo(12.2, towerHeight);
      s.lineTo(0.2, towerHeight);
      s.lineTo(0.2, lowerH);
      s.quadraticCurveTo(4.2, 48, 8.5, 0);
    } else {
      s.moveTo(-35.7, 0);
      s.lineTo(-22.0, 0);
      s.quadraticCurveTo(-12.5, 48, -0.2, lowerH);
      s.lineTo(-0.2, towerHeight);
      s.lineTo(-12.2, towerHeight);
      for (let i = 10; i >= 1; i--) {
        const t = i / 10;
        s.lineTo(eastOuterX(t) + 0.3, t * lowerH);
      }
      s.lineTo(-35.7, 0);
    }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: towerDepthZ - 1.2,
      bevelEnabled: false,
    });
    geo.translate(0, 0, -(towerDepthZ - 1.2) / 2);
    return geo;
  };

  const westLegGeo = buildLegGeo(true);
  const eastLegGeo = buildLegGeo(false);

  for (const tz of towerZList) {
    const tGroup = new THREE.Group();
    tGroup.position.set(0, 0, tz);

    const wCore = new THREE.Mesh(westLegGeo, concreteChampagneMat);
    const eCore = new THREE.Mesh(eastLegGeo, concreteChampagneMat);
    tGroup.add(wCore, eCore);

    // 下半段（0~94 m）贴合外侧曲线的连续玻璃阳台幕墙（突出于 core 外侧 0.6m，彻底避免 Z-fighting 与遮挡）
    const panelSegs = 5;
    for (let k = 0; k < panelSegs; k++) {
      const t0 = k / panelSegs;
      const t1 = (k + 1) / panelSegs;
      const y0 = t0 * lowerH;
      const y1 = t1 * lowerH;
      const hSeg = y1 - y0;
      const tm = (t0 + t1) / 2;

      const ex0 = eastOuterX(t0);
      const ex1 = eastOuterX(t1);
      const eLen = Math.hypot(ex1 - ex0, hSeg);
      const ePanel = new THREE.Mesh(new THREE.BoxGeometry(0.7, eLen + 0.5, towerDepthZ - 2.6), lowerFacadeMat);
      ePanel.position.set((ex0 + ex1) / 2 - 0.35, (y0 + y1) / 2, 0);
      ePanel.rotation.z = -Math.atan2(ex1 - ex0, hSeg);
      ePanel.userData.keepUv = true;
      tGroup.add(ePanel);

      const wx0 = westOuterX(t0);
      const wx1 = westOuterX(t1);
      const wLen = Math.hypot(wx1 - wx0, hSeg);
      const wPanel = new THREE.Mesh(new THREE.BoxGeometry(0.7, wLen + 0.5, towerDepthZ - 2.6), lowerFacadeMat);
      wPanel.position.set((wx0 + wx1) / 2 + 0.35, (y0 + y1) / 2, 0);
      wPanel.rotation.z = -Math.atan2(wx1 - wx0, hSeg);
      wPanel.userData.keepUv = true;
      tGroup.add(wPanel);

      if (tm < 0.88) {
        box(tGroup, darkAtriumMat, 10 * (1 - tm), hSeg, towerDepthZ - 10, -5 * (1 - tm), y0, 0);
      }
    }

    // 上半段（94~194 m）东西双面玻璃阳台幕墙
    const upperH = towerHeight - lowerH;
    for (const sx of [-1, 1]) {
      const upPanel = new THREE.Mesh(new THREE.BoxGeometry(0.7, upperH, towerDepthZ - 2.6), upperFacadeMat);
      upPanel.position.set(sx * 12.6, lowerH + upperH / 2, 0);
      upPanel.userData.keepUv = true;
      tGroup.add(upPanel);
    }

    // 塔顶承载空中花园的深灰钢箱转换支座
    box(tGroup, hullDarkMat, 28, 4.2, towerDepthZ + 4, 0, towerHeight - 1.0, 0);
    root.add(tGroup);
  }

  // 3. 340 m 船形空中花园（Sands SkyPark，北端 +Z 悬挑 66 m）
  const skyParkY = 197.0;
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 194);
  hullShape.quadraticCurveTo(22, 160, 23, 102);
  hullShape.lineTo(23, -100);
  hullShape.quadraticCurveTo(21, -139, 0, -146);
  hullShape.quadraticCurveTo(-21, -139, -23, -100);
  hullShape.lineTo(-23, 102);
  hullShape.quadraticCurveTo(-22, 160, 0, 194);

  const girderGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 3.5, bevelEnabled: false });
  girderGeo.rotateX(Math.PI / 2);
  const girderMesh = new THREE.Mesh(girderGeo, hullDarkMat);
  girderMesh.scale.set(0.84, 1, 0.96);
  girderMesh.position.set(0, skyParkY + 3.0, 0);
  root.add(girderMesh);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 7.0,
    bevelEnabled: true,
    bevelThickness: 1.4,
    bevelSize: 1.5,
    bevelSegments: 3,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hullMesh = new THREE.Mesh(hullGeo, hullSteelMat);
  hullMesh.position.set(0, skyParkY + 9.2, 0);
  root.add(hullMesh);

  const rimPts = hullShape.getPoints(56).map((p) => new THREE.Vector3(p.x * 1.04, skyParkY + 7.2, p.y));
  const rimMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 80, 0.65, 6, true), rimLedMat);
  rimMesh.userData.skipLines = true;
  root.add(rimMesh);

  const topDeckY = skyParkY + 10.6;
  const deckShape = new THREE.Shape();
  deckShape.moveTo(0, 186);
  deckShape.quadraticCurveTo(19, 154, 20, 98);
  deckShape.lineTo(20, -96);
  deckShape.quadraticCurveTo(18, -132, 0, -138);
  deckShape.quadraticCurveTo(-18, -132, -20, -96);
  deckShape.lineTo(-20, 98);
  deckShape.quadraticCurveTo(-19, 154, 0, 186);
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.6, bevelEnabled: false });
  deckGeo.rotateX(Math.PI / 2);
  const deckMesh = new THREE.Mesh(deckGeo, deckWoodMat);
  deckMesh.position.set(0, topDeckY + 0.6, 0);
  root.add(deckMesh);

  // 150 m 无边际泳池
  box(root, concreteChampagneMat, 14.2, 0.9, 154, 11.2, topDeckY + 0.4, -2);
  const poolMesh = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.95, 150), poolMat);
  poolMesh.position.set(11.4, topDeckY + 0.95, -2);
  poolMesh.userData.keepUv = true;
  poolMesh.userData.skipLines = true;
  root.add(poolMesh);

  for (const [px, pz, pw, pd] of [
    [-9.5, -106, 15, 22],
    [-9.5, 96, 14, 18],
  ] as const) {
    box(root, hullDarkMat, pw, 0.7, pd, px, topDeckY + 5.2, pz);
    const pav = new THREE.Mesh(new THREE.BoxGeometry(pw - 1.6, 4.4, pd - 1.6), pavilionGlowMat);
    pav.position.set(px, topDeckY + 2.8, pz);
    pav.userData.skipLines = true;
    root.add(pav);
  }

  const bowRailPts = [
    new THREE.Vector3(-14, topDeckY + 1.8, 138),
    new THREE.Vector3(-8, topDeckY + 1.8, 174),
    new THREE.Vector3(0, topDeckY + 1.8, 188),
    new THREE.Vector3(8, topDeckY + 1.8, 174),
    new THREE.Vector3(14, topDeckY + 1.8, 138),
  ];
  const bowRail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bowRailPts), 24, 0.45, 6, false), glassRailMat);
  bowRail.userData.skipLines = true;
  root.add(bowRail);

  const addPalmTree = (px: number, pz: number, h: number) => {
    cyl(root, palmTrunkMat, 0.28, 0.44, h, px, topDeckY + 0.6, pz, 6);
    const topY = topDeckY + 0.6 + h;
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 4.4), palmLeafMat);
      frond.position.set(px + Math.sin(ang) * 1.9, topY - 0.15, pz + Math.cos(ang) * 1.9);
      frond.rotation.order = "YXZ";
      frond.rotation.y = ang;
      frond.rotation.x = 0.28;
      frond.userData.skipLines = true;
      root.add(frond);
    }
  };
  for (let pz = -86; pz <= 76; pz += 18) {
    addPalmTree(-8.5, pz, 7.2 + ((pz * 13) % 3) * 0.7);
  }
  addPalmTree(-5.5, 118, 6.8);
  addPalmTree(5.5, 118, 7.4);
  addPalmTree(0, 140, 6.4);

  // 4. 夜间光影模式（Three.js r184 物理光强）
  const poolNightLight = new THREE.PointLight(0x38bdf8, 0, 260, 1.4);
  poolNightLight.position.set(24, topDeckY + 26, 8);
  const bowNightLight = new THREE.PointLight(0xffd27d, 0, 210, 1.4);
  bowNightLight.position.set(0, topDeckY + 20, 175);
  const facadeNightLight = new THREE.PointLight(0xffe0b2, 0, 280, 1.4);
  facadeNightLight.position.set(58, 110, 0);
  root.add(poolNightLight, bowNightLight, facadeNightLight);

  root.userData.setNightMode = (isNight: boolean) => {
    poolNightLight.intensity = isNight ? 16000 : 0.0;
    bowNightLight.intensity = isNight ? 11000 : 0.0;
    facadeNightLight.intensity = isNight ? 12000 : 0.0;
    for (const fm of [upperFacadeMat, lowerFacadeMat]) {
      fm.emissive.setHex(isNight ? 0xffffff : 0x000000);
      fm.emissiveIntensity = isNight ? 0.85 : 0.0;
    }
    poolMat.emissiveIntensity = isNight ? 1.8 : 0.18;
    rimLedMat.emissiveIntensity = isNight ? 2.2 : 0.0;
    pavilionGlowMat.emissiveIntensity = isNight ? 2.0 : 0.0;
    hullSteelMat.emissive.setHex(isNight ? 0x263a52 : 0x000000);
    hullSteelMat.emissiveIntensity = isNight ? 0.32 : 0.0;
    concreteChampagneMat.emissive.setHex(isNight ? 0x3b3428 : 0x000000);
    concreteChampagneMat.emissiveIntensity = isNight ? 0.22 : 0.0;
  };

  return root;
}
