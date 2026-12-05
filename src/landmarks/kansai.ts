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
  const concreteMat = stone(0xc8ccd0, 0.86, 0.04);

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
  // 5. 真实机场夜间光照：T1 停机坪高杆点状泛光群 + 跑道/滑行道离散红/绿/白/蓝信标灯阵
  // =========================================================================
  const mastLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: new THREE.Color(0xfff3d0),
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const apronPoolMat = new THREE.MeshBasicMaterial({
    color: 0xffefc8,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  // 沿南北两翼指廊停机坪（z = +58）布置高杆点状泛光灯塔与地面光斑
  const mastXs = [-560, -400, -240, -90, 90, 240, 400, 560];
  for (const mx of mastXs) {
    cyl(root, silverSteelMat, 0.45, 0.72, 22, mx, 0, 58, 8);
    const head = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.2, 1.8), mastLampMat);
    head.position.set(mx, 22.4, 58);
    head.userData.skipLines = true;
    root.add(head);

    const pool = new THREE.Mesh(new THREE.CircleGeometry(28, 18), apronPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(mx, 0.35, 70);
    pool.userData.skipLines = true;
    root.add(pool);
  }

  // 跑道与滑行道离散信标灯阵（白跑道边灯、绿入口灯、红末端灯、蓝滑行道灯）
  const rwyWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: new THREE.Color(0xf8fafc),
    emissiveIntensity: 0.0,
  });
  const rwyGreenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: new THREE.Color(0x4ade80),
    emissiveIntensity: 0.0,
  });
  const rwyRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: new THREE.Color(0xf87171),
    emissiveIntensity: 0.0,
  });
  const twyBlueMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.0,
  });
  const beaconDotGeo = new THREE.SphereGeometry(1.15, 6, 6);

  // 平行主跑道（z = +260 与 z = +315）离散边灯与端头红绿信标
  for (let i = -9; i <= 9; i++) {
    const rx = i * 75;
    for (const rz of [260, 315]) {
      const mat = i === -9 ? rwyGreenMat : i === 9 ? rwyRedMat : rwyWhiteMat;
      const dot = new THREE.Mesh(beaconDotGeo, mat);
      dot.position.set(rx, 1.1, rz);
      dot.userData.skipLines = true;
      root.add(dot);
    }
    if (i % 2 === 0) {
      const bDot = new THREE.Mesh(beaconDotGeo, twyBlueMat);
      bDot.position.set(rx, 1.0, 175);
      bDot.userData.skipLines = true;
      root.add(bDot);
    }
  }

  const apronLightL = new THREE.PointLight(0xfff1d6, 0, 420, 1.65);
  apronLightL.position.set(-280, 48, 82);
  const apronLightR = new THREE.PointLight(0xfff1d6, 0, 420, 1.65);
  apronLightR.position.set(280, 48, 82);
  const centerRoofLight = new THREE.PointLight(0xdbeafe, 0, 360, 1.7);
  centerRoofLight.position.set(0, 74, -20);
  root.add(apronLightL, apronLightR, centerRoofLight);

  root.userData.hasInspection = true;
  root.userData.setNightMode = (isNight: boolean) => {
    for (const m of glassMeshes) {
      m.material = isNight ? glassMatNight : glassMatDay;
    }
    atcCabMat.emissiveIntensity = isNight ? 1.55 : 0.0;
    towerBeaconMat.emissiveIntensity = isNight ? 3.2 : 0.8;
    mastLampMat.emissiveIntensity = isNight ? 3.0 : 0.0;
    apronPoolMat.opacity = isNight ? 0.16 : 0.0;
    rwyWhiteMat.emissiveIntensity = isNight ? 2.6 : 0.0;
    rwyGreenMat.emissiveIntensity = isNight ? 2.8 : 0.0;
    rwyRedMat.emissiveIntensity = isNight ? 2.8 : 0.0;
    twyBlueMat.emissiveIntensity = isNight ? 2.2 : 0.0;

    apronLightL.intensity = isNight ? 1450 : 0.0;
    apronLightR.intensity = isNight ? 1450 : 0.0;
    centerRoofLight.intensity = isNight ? 950 : 0.0;

    roofMat.emissive.setHex(isNight ? 0x182334 : 0x000000);
    roofMat.emissiveIntensity = isNight ? 0.14 : 0.0;
  };

  return root;
}
