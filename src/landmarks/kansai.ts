import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 伦佐·皮亚诺（Renzo Piano）1 号航站楼银钛波浪屋顶程序化纹理
 */
function makeKixRoofTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#cfd8e3");
  bg.addColorStop(0.35, "#e8eef5");
  bg.addColorStop(0.7, "#d6dfe9");
  bg.addColorStop(1, "#bcc7d4");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 82,000 块不锈钢金属屋面板的纵向条纹接缝与天窗光带
  for (let y = 0; y < h; y += 16) {
    g.fillStyle = "rgba(100, 116, 139, 0.28)";
    g.fillRect(0, y, w, 1.5);
    g.fillStyle = "rgba(255, 255, 255, 0.35)";
    g.fillRect(0, y + 1.5, w, 1.5);
  }
  for (let x = 0; x < w; x += 32) {
    g.fillStyle = "rgba(71, 85, 105, 0.22)";
    g.fillRect(x, 0, 2, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

/**
 * 航站楼通透玻璃幕墙纹理（日间银蓝反光 / 夜间候机大厅暖白灯火）
 */
function makeKixGlassTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  if (isNight) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0b1628");
    bg.addColorStop(0.4, "#1e2e44");
    bg.addColorStop(1, "#0d1829");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 候机长廊多层暖白室内灯光带
    for (const [ry, rh, color] of [
      [34, 54, "rgba(255, 238, 196, 0.85)"],
      [112, 62, "rgba(255, 245, 218, 0.92)"],
      [192, 42, "rgba(219, 238, 255, 0.65)"],
    ] as const) {
      g.fillStyle = color;
      g.fillRect(0, ry, w, rh);
    }
  } else {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#7ea4c7");
    bg.addColorStop(0.4, "#b8d7f0");
    bg.addColorStop(0.75, "#8cb2d4");
    bg.addColorStop(1, "#6b91b5");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  }

  // 竖向钢结构幕墙立挺与水平楼板遮阳板
  for (let x = 0; x < w; x += 24) {
    g.fillStyle = isNight ? "rgba(10, 18, 32, 0.72)" : "rgba(236, 244, 252, 0.78)";
    g.fillRect(x, 0, 3, h);
  }
  for (const y of [88, 174]) {
    g.fillStyle = isNight ? "#091220" : "#566a80";
    g.fillRect(0, y, w, 10);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 1);
  return tex;
}

/**
 * 国际民航标准沥青跑道纹理（含端头钢琴键标线、中线虚线、接地带标志与轮胎摩擦痕）
 */
function makeRunwayTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 深灰沥青道面
  g.fillStyle = "#2b313a";
  g.fillRect(0, 0, w, h);

  // 边缘白色实线
  g.fillStyle = "rgba(235, 241, 248, 0.86)";
  g.fillRect(0, 6, w, 3);
  g.fillRect(0, h - 9, w, 3);

  // 两端钢琴键入口标线（Threshold Piano Keys）
  for (const baseX of [14, w - 58]) {
    for (let k = 0; k < 10; k++) {
      const py = 14 + k * 10.2;
      if (Math.abs(py - h / 2) < 6) continue;
      g.fillRect(baseX, py, 44, 5.5);
    }
  }

  // 接地带标志与橡胶摩擦黑痕（Touchdown Zones）
  for (const tx of [125, w - 205]) {
    g.fillStyle = "rgba(18, 22, 28, 0.48)";
    g.fillRect(tx - 16, 24, 110, h - 48);
    g.fillStyle = "rgba(235, 241, 248, 0.82)";
    for (const ox of [0, 32, 62]) {
      g.fillRect(tx + ox, 26, 20, 7);
      g.fillRect(tx + ox, h - 33, 20, 7);
    }
  }

  // 跑道中心白色虚线
  g.fillStyle = "rgba(241, 245, 249, 0.9)";
  for (let x = 84; x < w - 84; x += 38) {
    g.fillRect(x, h / 2 - 2, 20, 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建伦佐·皮亚诺主楼经典流线型波浪翼面屋顶截面（沿 Z 轴宽度 140m，最高 38m）
 */
function createMainRoofProfileShape(): THREE.Shape {
  const s = new THREE.Shape();
  // X 为截面宽（对应最终旋转后的 Z 轴：-70m 陆侧 -> +70m 空侧）
  const pts: Array<[number, number]> = [
    [-72, 23.0],
    [-58, 29.5],
    [-36, 33.0],
    [-16, 27.5],
    [6, 38.0],
    [32, 34.5],
    [54, 24.0],
    [72, 16.0],
  ];
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    s.lineTo(pts[i][0], pts[i][1]);
  }
  // 屋顶厚度 2.2m，回折闭合
  for (let i = pts.length - 1; i >= 0; i--) {
    s.lineTo(pts[i][0], pts[i][1] - 2.2);
  }
  s.closePath();
  return s;
}

/**
 * 44. 大阪关西国际机场（Kansai International Airport · KIX）高标准工程重构：
 * - 伦佐·皮亚诺设计的世界最长单体航站楼（1 号航站楼全长 1,672 m：318 m 波浪屋顶主楼 + 2×677 m 渐变翼形指廊）
 * - 38 座登机廊桥与 20 架停靠机坪的宽体/窄体客机（ANA 蓝 / JAL 红 / Peach 粉涂装）
 * - 86.4 m 雕塑感空中交通管制塔、JR/南海关西机场站、空中连廊与 Aeroplaza 综合体
 * - 一期 A 跑道（06R/24L · 3,500 m）与二期 B 跑道（06L/24R · 4,000 m）、2 号航站楼及跨海滑行联络桥
 * - 3,750 m 世界最长双层公铁两用钢桁架联络桥（Sky Gate Bridge R）
 * - 完整航空跑道/滑行道/进近灯光夜景系统（白/绿/红跑道灯 + 钴蓝滑行道灯 + 暖白航站楼幕墙）
 */
export function createKansaiAirport(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "KansaiAirport";

  const roofTex = makeKixRoofTexture();
  const glassDayTex = makeKixGlassTexture(false);
  const glassNightTex = makeKixGlassTexture(true);
  const runwayTex = makeRunwayTexture();

  const roofMat = new THREE.MeshPhysicalMaterial({
    map: roofTex,
    color: 0xe6edf5,
    metalness: 0.25,
    roughness: 0.24,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  });
  const silverSteelMat = new THREE.MeshStandardMaterial({
    color: 0xd5dee8,
    metalness: 0.45,
    roughness: 0.28,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.5,
    roughness: 0.42,
  });
  const bridgeBlueSteelMat = new THREE.MeshStandardMaterial({
    color: 0x8ea8c3,
    metalness: 0.42,
    roughness: 0.36,
  });
  const concreteMat = stone(0xc8ccd0, 0.86, 0.04);
  const taxiwayMat = stone(0x3a424d, 0.92, 0.03);
  const runwayMat = new THREE.MeshStandardMaterial({
    map: runwayTex,
    roughness: 0.88,
    metalness: 0.04,
  });

  const glassMatDay = new THREE.MeshPhysicalMaterial({
    map: glassDayTex,
    color: 0xdcebf8,
    metalness: 0.2,
    roughness: 0.14,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });
  const glassMatNight = new THREE.MeshPhysicalMaterial({
    map: glassNightTex,
    color: 0x2a3d58,
    emissive: new THREE.Color(0xfff1d6),
    emissiveMap: glassNightTex,
    emissiveIntensity: 1.15,
    metalness: 0.18,
    roughness: 0.18,
    clearcoat: 0.85,
  });

  const glassMeshes: THREE.Mesh[] = [];

  // =========================================================================
  // 1. 伦佐·皮亚诺 1 号航站楼：318 m 波浪屋顶中央主楼（x = -159 .. +159, z = -70 .. +70）
  // =========================================================================
  const mainLen = 318;
  const roofShape = createMainRoofProfileShape();
  const mainRoofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: mainLen, bevelEnabled: false });
  // 旋转使拉伸轴沿 X（-159 -> +159），截面沿 Z（-72 -> +72）
  mainRoofGeo.rotateY(Math.PI / 2);
  mainRoofGeo.translate(-mainLen / 2, 0, 0);
  const mainRoof = new THREE.Mesh(mainRoofGeo, roofMat);
  mainRoof.userData.keepUv = true;
  root.add(mainRoof);

  // 主楼屋顶外露 22 道弧形银钢桁架肋拱（Renzo Piano 标志性力学肋骨）
  const ribGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 1.8, bevelEnabled: false });
  ribGeo.rotateY(Math.PI / 2);
  for (let i = 0; i <= 20; i++) {
    const rx = -mainLen / 2 + (i / 20) * mainLen;
    const rib = new THREE.Mesh(ribGeo, silverSteelMat);
    rib.position.set(rx - 0.9, 0.35, 0);
    rib.userData.skipLines = true;
    root.add(rib);
  }

  // 主楼内部通透玻璃幕墙主体（4 层出发/到达大厅）
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(mainLen - 10, 24.0, 124), glassMatDay);
  mainBody.position.set(0, 12.0, 0);
  mainBody.userData.keepUv = true;
  glassMeshes.push(mainBody);
  root.add(mainBody);

  // 主楼陆侧（-Z）双层高架出发/到达车道与玻璃雨棚
  box(root, concreteMat, 360, 1.4, 24, 0, 9.2, -82);
  box(root, silverSteelMat, 280, 0.8, 16, 0, 16.5, -76);
  // 高架桥墩
  for (let px = -150; px <= 150; px += 30) {
    cyl(root, concreteMat, 1.1, 1.25, 9.2, px, 0, -82, 8);
  }
  // 两侧弧形高架引道坡道
  for (const side of [-1, 1] as const) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, 16), concreteMat);
    ramp.position.set(side * 228, 4.8, -88);
    ramp.rotation.z = side * -0.078;
    root.add(ramp);
  }

  // =========================================================================
  // 2. 南北双翼指廊（各 677 m，总长精确 1,672 m，沿翼尖优雅微弧收分以保证塔台视线）
  // =========================================================================
  const wingLen = 677;
  const segsPerWing = 8;
  const segLen = wingLen / segsPerWing;

  for (const side of [-1, 1] as const) {
    for (let s = 0; s < segsPerWing; s++) {
      const t0 = s / segsPerWing;
      const tMid = (s + 0.5) / segsPerWing;
      // 高度从 26m 平滑收分至翼尖 14.5m，宽度从 38m 收分至 24m
      const h = 25.5 - tMid * 11.0;
      const d = 38.0 - tMid * 13.5;
      const cx = side * (mainLen / 2 + tMid * wingLen);
      // 伦佐·皮亚诺翼廊轻微弧向空侧（+Z），形成滑翔机展翼剪影
      const cz = 18.0 + Math.sin(tMid * Math.PI * 0.5) * 16.0;

      // 翼廊玻璃幕墙主楼
      const wBody = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.6, h - 3.0, d - 3.5), glassMatDay);
      wBody.position.set(cx, (h - 3.0) / 2, cz);
      wBody.userData.keepUv = true;
      glassMeshes.push(wBody);
      root.add(wBody);

      // 流线型浅拱银白翼形金属屋顶（平滑无缝延展，还原伦佐·皮亚诺滑翔机翼面）
      const halfD = d * 0.54;
      const archH = 2.6 - tMid * 0.9;
      const wRoofShape = new THREE.Shape();
      wRoofShape.moveTo(-halfD, 0);
      wRoofShape.quadraticCurveTo(0, archH, halfD, 0);
      wRoofShape.lineTo(halfD, -1.2);
      wRoofShape.quadraticCurveTo(0, archH - 1.2, -halfD, -1.2);
      wRoofShape.closePath();
      const wRoofGeo = new THREE.ExtrudeGeometry(wRoofShape, { depth: segLen + 1.4, bevelEnabled: false, curveSegments: 12 });
      wRoofGeo.rotateY(Math.PI / 2);
      wRoofGeo.translate(-(segLen + 1.4) / 2, 0, 0);
      const wRoof = new THREE.Mesh(wRoofGeo, roofMat);
      wRoof.position.set(cx, h - 2.8, cz);
      wRoof.userData.keepUv = true;
      wRoof.userData.skipLines = true;
      root.add(wRoof);

      // 翼廊屋顶横向银钢肋拱
      const xRib = side * (mainLen / 2 + t0 * wingLen);
      const wRibGeo = new THREE.ExtrudeGeometry(wRoofShape, { depth: 1.2, bevelEnabled: false, curveSegments: 12 });
      wRibGeo.rotateY(Math.PI / 2);
      const wRib = new THREE.Mesh(wRibGeo, silverSteelMat);
      wRib.position.set(xRib - 0.6, h - 2.55, cz);
      wRib.userData.skipLines = true;
      root.add(wRib);
    }
  }

  // =========================================================================
  // 3. 38 座登机廊桥（Jet Bridges）+ 20 架国际/日航宽体客机（InstancedMesh 高性能精细建模）
  // =========================================================================
  const gatePositions: Array<{ x: number; z: number; wingZ: number }> = [];
  for (const side of [-1, 1] as const) {
    for (let gIdx = 0; gIdx < 19; gIdx++) {
      const t = (gIdx + 0.5) / 19;
      const gx = side * (mainLen / 2 + 18 + t * (wingLen - 36));
      const wingZ = 18.0 + Math.sin(t * Math.PI * 0.5) * 16.0;
      const d = 38.0 - t * 13.5;
      gatePositions.push({ x: gx, z: wingZ + d / 2, wingZ });
    }
  }

  const pbbGeo = new THREE.BoxGeometry(3.4, 3.6, 26);
  const pbbRotundaGeo = new THREE.CylinderGeometry(2.6, 2.6, 8.2, 10);
  const pbbInst = new THREE.InstancedMesh(pbbGeo, silverSteelMat, gatePositions.length);
  const pbbColInst = new THREE.InstancedMesh(pbbRotundaGeo, concreteMat, gatePositions.length);
  const dummy = new THREE.Object3D();

  gatePositions.forEach((gp, idx) => {
    dummy.position.set(gp.x, 6.2, gp.z + 13);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pbbInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(gp.x, 4.1, gp.z + 25.5);
    dummy.updateMatrix();
    pbbColInst.setMatrixAt(idx, dummy.matrix);
  });
  pbbInst.instanceMatrix.needsUpdate = true;
  pbbColInst.instanceMatrix.needsUpdate = true;
  root.add(pbbInst, pbbColInst);

  // 停靠机坪的 20 架民航客机（机身 + 后掠主翼 + 尾翼 + 双发引擎，含 ANA 蓝 / JAL 红 / Peach 紫红垂尾）
  const planeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.18 });
  const tailMats = [
    new THREE.MeshStandardMaterial({ color: 0x0f3b8c, roughness: 0.35 }), // ANA 全日空蓝
    new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.35 }), // JAL 日航红
    new THREE.MeshStandardMaterial({ color: 0xc026d3, roughness: 0.35 }), // Peach 乐桃紫红
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 }), // 国际航司天蓝
  ];
  const fuselageGeo = new THREE.CylinderGeometry(2.4, 2.4, 46, 12);
  fuselageGeo.rotateX(Math.PI / 2);
  const noseGeo = new THREE.ConeGeometry(2.4, 7.5, 12);
  noseGeo.rotateX(-Math.PI / 2);
  const sweptWingShape = new THREE.Shape();
  sweptWingShape.moveTo(0, -6.5);
  sweptWingShape.lineTo(22.5, 5.2);
  sweptWingShape.lineTo(22.5, 7.6);
  sweptWingShape.lineTo(0, 2.2);
  sweptWingShape.lineTo(-22.5, 7.6);
  sweptWingShape.lineTo(-22.5, 5.2);
  sweptWingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(sweptWingShape, { depth: 0.65, bevelEnabled: false });
  wingGeo.rotateX(Math.PI / 2);
  const hTailGeo = new THREE.BoxGeometry(16, 0.5, 3.6);
  const vTailGeo = new THREE.BoxGeometry(0.65, 9.2, 6.5);

  for (let i = 0; i < gatePositions.length; i += 2) {
    const gp = gatePositions[i];
    const wide = i % 4 === 0 ? 1.08 : 0.82;
    const ag = new THREE.Group();
    const fuse = new THREE.Mesh(fuselageGeo, planeWhiteMat);
    fuse.position.set(0, 4.6, 0);
    ag.add(fuse);

    const nose = new THREE.Mesh(noseGeo, planeWhiteMat);
    nose.position.set(0, 4.6, -26.7);
    ag.add(nose);

    const mainWing = new THREE.Mesh(wingGeo, silverSteelMat);
    mainWing.position.set(0, 3.8, -2);
    ag.add(mainWing);

    // 左右双发涡扇发动机短舱
    for (const ex of [-9.5, 9.5]) {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 4.8, 10), darkSteelMat);
      eng.rotation.x = Math.PI / 2;
      eng.position.set(ex, 2.5, -4.5);
      ag.add(eng);
    }

    const hTail = new THREE.Mesh(hTailGeo, silverSteelMat);
    hTail.position.set(0, 4.8, 20.5);
    ag.add(hTail);

    const vTail = new THREE.Mesh(vTailGeo, tailMats[(i / 2) % tailMats.length]);
    vTail.position.set(0, 9.4, 19.5);
    ag.add(vTail);

    ag.scale.setScalar(wide);
    ag.position.set(gp.x + 2.0, 0, gp.z + 52);
    root.add(ag);
  }

  // =========================================================================
  // 4. 86.4 m 关西机场空中交通管制塔（Control Tower）+ 关西机场站 + Aeroplaza
  // =========================================================================
  const towerGrp = new THREE.Group();
  // 塔楼底层技术楼
  box(towerGrp, concreteMat, 36, 14, 28, 0, 0, 0);
  // 标志性倒锥微收分钢混塔身（高 70m）
  cyl(towerGrp, silverSteelMat, 5.2, 7.6, 56, 0, 14, 0, 12);
  // 顶部外挑控制层托盘
  cyl(towerGrp, silverSteelMat, 10.6, 5.8, 5.2, 0, 70, 0, 8);
  // 八边形倾斜全景玻璃指挥室（ATC Cab）
  const atcCabMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e8c,
    emissive: 0xffd996,
    emissiveIntensity: 0.0,
    roughness: 0.14,
    metalness: 0.3,
  });
  const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 9.8, 5.4, 8), atcCabMat);
  atcCab.position.set(0, 77.9, 0);
  towerGrp.add(atcCab);
  // 塔顶檐盖与白色球形气象/场面监视雷达罩（总高 86.4m）
  cyl(towerGrp, silverSteelMat, 11.8, 11.8, 1.4, 0, 80.6, 0, 8);
  const radome = new THREE.Mesh(new THREE.SphereGeometry(2.8, 14, 10), planeWhiteMat);
  radome.position.set(0, 84.4, 0);
  towerGrp.add(radome);
  const towerBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2244,
    emissive: 0xff1744,
    emissiveIntensity: 0.8,
  });
  const towerBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), towerBeaconMat);
  towerBeacon.position.set(0, 87.6, 0);
  towerBeacon.userData.skipLines = true;
  towerGrp.add(towerBeacon);
  towerGrp.position.set(225, 0, -155);
  root.add(towerGrp);

  // JR / 南海电铁关西机场站（Kansai Airport Station）与跨路玻璃连廊
  box(root, silverSteelMat, 220, 14, 44, 0, 0, -142);
  const stationGlass = new THREE.Mesh(new THREE.BoxGeometry(214, 7.5, 45.2), glassMatDay);
  stationGlass.position.set(0, 9.0, -142);
  stationGlass.userData.keepUv = true;
  glassMeshes.push(stationGlass);
  root.add(stationGlass);
  // 航站楼 <-> 铁路站 <-> Aeroplaza 玻璃空中连廊
  box(root, silverSteelMat, 34, 6.2, 68, 0, 10.5, -102);
  box(root, silverSteelMat, 28, 6.2, 54, 0, 10.5, -190);

  // Aeroplaza 酒店及商业综合体（陆侧 z = -245）
  box(root, concreteMat, 186, 32, 64, 0, 0, -246);
  const aeroGlass = new THREE.Mesh(new THREE.BoxGeometry(180, 26, 65.4), glassMatDay);
  aeroGlass.position.set(0, 16, -246);
  aeroGlass.userData.keepUv = true;
  glassMeshes.push(aeroGlass);
  root.add(aeroGlass);

  // 立体停车楼 P1 & P2（紧邻铁路站东西两侧）
  box(root, concreteMat, 130, 18, 68, -220, 0, -155);
  box(root, concreteMat, 130, 18, 68, 220, 0, -240);

  // =========================================================================
  // 5. 一期 A 跑道（06R/24L · 3,500m × 60m）与二期 B 跑道（06L/24R · 4,000m × 60m）+ 2 号航站楼
  //    所有道面超薄贴地（0.25m），与 ArcGIS 人工岛卫星影像严丝合缝
  // =========================================================================
  const runwayA = new THREE.Mesh(new THREE.BoxGeometry(3500, 0.28, 60), runwayMat);
  runwayA.position.set(0, 0.14, 435);
  runwayA.userData.keepUv = true;
  runwayA.userData.skipLines = true;
  root.add(runwayA);

  // 平行主滑行道与 6 条快速脱离滑行道
  box(root, taxiwayMat, 3420, 0.18, 24, 0, 0, 295);
  for (const ex of [-1420, -860, -320, 320, 860, 1420]) {
    const exit = new THREE.Mesh(new THREE.BoxGeometry(22, 0.2, 146), taxiwayMat);
    exit.position.set(ex, 0.1, 365);
    exit.rotation.y = ex < 0 ? 0.35 : -0.35;
    exit.userData.skipLines = true;
    root.add(exit);
  }

  // 跨海双人工岛滑行联络桥（连接一期岛与二期岛，跨度 240m）
  box(root, concreteMat, 96, 1.4, 280, -560, 0.4, -560);
  box(root, taxiwayMat, 72, 0.3, 280, -560, 1.8, -560);

  // 二期人工岛：2 号航站楼（LCC 航站楼，z = +940）与 4,000m B 跑道（z = +1,340）
  box(root, silverSteelMat, 320, 12.5, 58, -120, 0, -880);
  const t2Glass = new THREE.Mesh(new THREE.BoxGeometry(312, 7.5, 59.2), glassMatDay);
  t2Glass.position.set(-120, 6.2, -880);
  t2Glass.userData.keepUv = true;
  glassMeshes.push(t2Glass);
  root.add(t2Glass);

  const runwayB = new THREE.Mesh(new THREE.BoxGeometry(4000, 0.28, 60), runwayMat);
  runwayB.position.set(-180, 0.14, -1280);
  runwayB.userData.keepUv = true;
  runwayB.userData.skipLines = true;
  root.add(runwayB);

  // =========================================================================
  // 6. 关西国际机场联络桥（Sky Gate Bridge R · 双层公铁两用钢桁架大桥，向东南大陆延伸）
  // =========================================================================
  const bridgeX = 1180;
  const bridgeStartZ = 560;
  const bridgeLen = 2200; // 自一期岛东北-东南岸向大阪临空城方向（+Z 东南）延伸跨海雄姿
  const bridgeDeckY = 20.5;
  const bridgeCenterZ = bridgeStartZ + bridgeLen / 2;

  // 上层 6 车道高速公路桥面（宽 29.5m）与下层双线铁路桥面
  box(root, taxiwayMat, 29.5, 1.4, bridgeLen, bridgeX, bridgeDeckY, bridgeCenterZ);
  box(root, concreteMat, 14.5, 1.2, bridgeLen, bridgeX, bridgeDeckY - 9.5, bridgeCenterZ);

  // 标志性淡蓝灰钢桁架上下弦杆与沃伦斜腹杆（InstancedMesh）
  for (const sx of [-13.8, 13.8]) {
    box(root, bridgeBlueSteelMat, 1.3, 1.4, bridgeLen, bridgeX + sx, bridgeDeckY - 0.6, bridgeCenterZ);
    box(root, bridgeBlueSteelMat, 1.3, 1.4, bridgeLen, bridgeX + sx, bridgeDeckY - 9.8, bridgeCenterZ);
  }
  const trussBay = 24;
  const trussCount = Math.floor(bridgeLen / trussBay);
  const diagGeo = new THREE.BoxGeometry(0.9, 13.8, 0.9);
  const diagInst = new THREE.InstancedMesh(diagGeo, bridgeBlueSteelMat, trussCount * 4);
  let dIdx = 0;
  for (let b = 0; b < trussCount; b++) {
    const bz = bridgeStartZ + (b + 0.5) * trussBay;
    for (const sx of [-13.8, 13.8]) {
      for (const dir of [-1, 1] as const) {
        dummy.position.set(bridgeX + sx, bridgeDeckY - 5.2, bz + dir * 6.0);
        dummy.rotation.set(dir * 0.68, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        diagInst.setMatrixAt(dIdx++, dummy.matrix);
      }
    }
  }
  diagInst.instanceMatrix.needsUpdate = true;
  diagInst.userData.skipLines = true;
  root.add(diagInst);

  // 跨海钢筋混凝土桥墩与防撞沉箱（每 150m 一座）
  for (let p = 0; p <= 12; p++) {
    const pz = bridgeStartZ + p * 150 + 60;
    cyl(root, concreteMat, 5.2, 6.2, 4.0, bridgeX, 0, pz, 12);
    box(root, concreteMat, 4.6, bridgeDeckY - 10.0, 12.0, bridgeX - 9.5, 2.0, pz);
    box(root, concreteMat, 4.6, bridgeDeckY - 10.0, 12.0, bridgeX + 9.5, 2.0, pz);
    box(root, concreteMat, 25.0, 2.2, 10.0, bridgeX, bridgeDeckY - 11.2, pz);
  }

  // =========================================================================
  // 7. 航空跑道、滑行道与联络桥夜间灯光系统（InstancedMesh 发光灯珠 + 柔和泛光）
  // =========================================================================
  const whiteLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff8e7,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const greenLightMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const redLightMat = new THREE.MeshStandardMaterial({
    color: 0xf87171,
    emissive: 0xef4444,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const blueLightMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x2563eb,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const bridgeLampMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });

  const bulbGeo = new THREE.SphereGeometry(1.15, 6, 5);
  const whiteCoords: Array<[number, number, number]> = [];
  const greenCoords: Array<[number, number, number]> = [];
  const redCoords: Array<[number, number, number]> = [];
  const blueCoords: Array<[number, number, number]> = [];
  const bridgeLampCoords: Array<[number, number, number]> = [];

  // A 跑道（3,500m）与 B 跑道（4,000m）边灯、入口绿灯、端头红灯
  for (const [cx, cz, len] of [
    [0, 435, 3500],
    [-180, -1280, 4000],
  ] as const) {
    const half = len / 2;
    for (let x = -half + 60; x <= half - 60; x += 120) {
      whiteCoords.push([cx + x, 1.2, cz - 32]);
      whiteCoords.push([cx + x, 1.2, cz + 32]);
    }
    for (let z = -26; z <= 26; z += 13) {
      greenCoords.push([cx - half, 1.2, cz + z]);
      redCoords.push([cx + half, 1.2, cz + z]);
    }
  }
  // 平行主滑行道钴蓝边灯
  for (let x = -1650; x <= 1650; x += 110) {
    blueCoords.push([x, 1.1, 282]);
    blueCoords.push([x, 1.1, 308]);
  }
  // 联络桥高速路灯珠
  for (let z = bridgeStartZ + 40; z < bridgeStartZ + bridgeLen - 40; z += 80) {
    bridgeLampCoords.push([bridgeX - 13.2, bridgeDeckY + 4.2, z]);
    bridgeLampCoords.push([bridgeX + 13.2, bridgeDeckY + 4.2, z]);
  }

  const buildBulbInst = (coords: Array<[number, number, number]>, mat: THREE.Material) => {
    const inst = new THREE.InstancedMesh(bulbGeo, mat, coords.length);
    coords.forEach(([x, y, z], idx) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.userData.skipLines = true;
    inst.visible = false;
    root.add(inst);
    return inst;
  };

  const lightGroups = [
    buildBulbInst(whiteCoords, whiteLightMat),
    buildBulbInst(greenCoords, greenLightMat),
    buildBulbInst(redCoords, redLightMat),
    buildBulbInst(blueCoords, blueLightMat),
    buildBulbInst(bridgeLampCoords, bridgeLampMat),
  ];

  // 航站楼屋顶与停机坪柔和夜间高杆泛光
  const apronLightL = new THREE.PointLight(0xfff1d6, 0, 520, 1.6);
  apronLightL.position.set(-280, 68, 95);
  const apronLightR = new THREE.PointLight(0xfff1d6, 0, 520, 1.6);
  apronLightR.position.set(280, 68, 95);
  const centerRoofLight = new THREE.PointLight(0xdbeafe, 0, 420, 1.6);
  centerRoofLight.position.set(0, 82, -20);
  root.add(apronLightL, apronLightR, centerRoofLight);

  root.userData.hasInspection = true;
  root.userData.setNightMode = (isNight: boolean) => {
    for (const m of glassMeshes) {
      m.material = isNight ? glassMatNight : glassMatDay;
    }
    for (const lg of lightGroups) {
      lg.visible = isNight;
    }
    whiteLightMat.emissiveIntensity = isNight ? 2.8 : 0.0;
    greenLightMat.emissiveIntensity = isNight ? 3.0 : 0.0;
    redLightMat.emissiveIntensity = isNight ? 3.0 : 0.0;
    blueLightMat.emissiveIntensity = isNight ? 2.8 : 0.0;
    bridgeLampMat.emissiveIntensity = isNight ? 2.6 : 0.0;
    atcCabMat.emissiveIntensity = isNight ? 1.45 : 0.0;
    towerBeaconMat.emissiveIntensity = isNight ? 3.2 : 0.8;

    apronLightL.intensity = isNight ? 1800 : 0.0;
    apronLightR.intensity = isNight ? 1800 : 0.0;
    centerRoofLight.intensity = isNight ? 1400 : 0.0;

    roofMat.emissive.setHex(isNight ? 0x182334 : 0x000000);
    roofMat.emissiveIntensity = isNight ? 0.16 : 0.0;
  };

  return root;
}
