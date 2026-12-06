import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, gableRoofGeo, stone } from "./_shared";

/**
 * 1024×1024 巴伐利亚侏罗浅灰白石灰岩（Bavarian Jura Limestone）同步漫反射 + 凹凸贴图：
 * 柔和克制的米白灰石砌块与阿尔卑斯轻度风雨云斑，无生硬网格感。
 */
function makeBavarianLimestoneMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const btx = b.getContext("2d")!;

  ctx.fillStyle = "#e6e2d8";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#828282";
  btx.fillRect(0, 0, w, h);

  let seed = 1869;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const rows = 14;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 6 + (r % 2);
    const colW = w / cols;
    const off = (r % 2) * (colW * 0.45);
    for (let col = -1; col <= cols; col++) {
      const delta = (rand() - 0.5) * 9;
      const base = 230 + delta;
      ctx.fillStyle = `rgb(${Math.round(base)}, ${Math.round(base - 4)}, ${Math.round(base - 12)})`;
      ctx.fillRect(col * colW + off + 1, y + 1, colW - 2, rowH - 2);

      const bv = Math.round(132 + delta * 1.4);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(col * colW + off + 1, y + 1, colW - 2, rowH - 2);
    }
    ctx.fillStyle = "rgba(130, 125, 115, 0.14)";
    ctx.fillRect(0, y, w, 1.5);
    btx.fillStyle = "#686868";
    btx.fillRect(0, y, w, 1.8);
  }

  for (let i = 0; i < 140; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 32 + rand() * 96;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, rand() > 0.5 ? "rgba(138, 134, 124, 0.08)" : "rgba(248, 245, 238, 0.08)");
    grad.addColorStop(1, "rgba(230, 226, 216, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * 512×512 巴伐利亚深炭蓝板岩瓦屋顶贴图（Slate Shingles）
 */
function makeSlateRoofMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const btx = b.getContext("2d")!;

  ctx.fillStyle = "#2b3644";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#808080";
  btx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? "rgba(180, 198, 220, 0.08)" : "rgba(12, 18, 28, 0.22)";
    ctx.fillRect(0, y, w, 3);
    btx.fillStyle = "#505050";
    btx.fillRect(0, y, w, 3);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * 新天鹅堡（Neuschwanstein Castle · 德国巴伐利亚）
 * 严格对照玛丽安桥经典南侧实景照片重构：
 * - 1024×1024 柔和巴伐利亚侏罗白灰岩 + 深炭蓝板岩瓦同步凹凸贴图
 * - 罗马式双联/三联圆拱窗列（带中柱与浅石窗台）、主宫西立面三角山墙与悬挑双层拱廊阳台
 * - 实景标志性「方转圆」观景方塔（挑檐斗拱方塔身 + 顶部圆柱矮锥顶瞭望塔）与 65m 阶梯式北主圆塔
 * - 东侧红砖门楼（Torbau）、骑士厅、女眷楼与阿尔卑斯多层松林岩脊
 */
export function createNeuschwansteinCastle(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "NeuschwansteinCastle";

  const { map: limeMap, bumpMap: limeBump } = makeBavarianLimestoneMaps();
  const { map: slateMap, bumpMap: slateBump } = makeSlateRoofMaps();

  const whiteStone = new THREE.MeshStandardMaterial({
    map: limeMap,
    bumpMap: limeBump,
    bumpScale: 0.42,
    color: 0xebe7de,
    roughness: 0.78,
    metalness: 0.03,
  });
  whiteStone.userData.metersPerTile = 12.0;

  const creamTrim = new THREE.MeshStandardMaterial({
    map: limeMap,
    bumpMap: limeBump,
    bumpScale: 0.48,
    color: 0xd6d0c2,
    roughness: 0.84,
    metalness: 0.03,
  });
  creamTrim.userData.metersPerTile = 11.0;

  const redBrick = new THREE.MeshStandardMaterial({
    map: limeMap,
    bumpMap: limeBump,
    bumpScale: 0.48,
    color: 0xa6463a,
    roughness: 0.84,
    metalness: 0.04,
  });
  redBrick.userData.metersPerTile = 9.0;

  const slateRoof = new THREE.MeshStandardMaterial({
    map: slateMap,
    bumpMap: slateBump,
    bumpScale: 0.38,
    color: 0x303d4d, // 实景深炭蓝灰石板瓦
    roughness: 0.56,
    metalness: 0.16,
  });
  slateRoof.userData.metersPerTile = 6.0;

  const rockMat = stone(0x6d7068, 0.94, 0.02);
  const darkRock = stone(0x555952, 0.95, 0.02);
  const pineMat = stone(0x28452a, 0.92, 0.02);
  const pineLight = stone(0x365934, 0.92, 0.02);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xdcb848,
    roughness: 0.25,
    metalness: 0.85,
  });
  const darkRecess = stone(0x1c2430, 0.88, 0.04);

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x202b3a,
    emissive: 0xffb84d,
    emissiveIntensity: 0.0,
    roughness: 0.24,
    metalness: 0.22,
  });

  // 1. 阿尔卑斯岩脊与双层针叶松林
  const crag1 = new THREE.Mesh(new THREE.CylinderGeometry(35, 58, 20, 14), rockMat);
  crag1.scale.set(1.42, 1, 0.72);
  crag1.position.set(-2, 9, 0);
  crag1.userData.skipLines = true;
  root.add(crag1);

  const crag2 = new THREE.Mesh(new THREE.CylinderGeometry(24, 42, 16, 12), darkRock);
  crag2.scale.set(1.2, 1, 0.76);
  crag2.position.set(-24, 10, 4);
  crag2.userData.skipLines = true;
  root.add(crag2);

  // 48 棵双层阿尔卑斯冷杉/松树
  const pineLower = new THREE.InstancedMesh(new THREE.ConeGeometry(3.0, 8.2, 7), pineMat, 48);
  const pineUpper = new THREE.InstancedMesh(new THREE.ConeGeometry(2.1, 6.4, 7), pineLight, 48);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r = 42 + (i % 5) * 4.8;
    const x = Math.cos(a) * r * 1.28;
    const z = Math.sin(a) * r * 0.74;
    const s = 0.72 + (i % 5) * 0.16;
    dummy.position.set(x, 3.8 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = i * 0.9;
    dummy.updateMatrix();
    pineLower.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 7.6 * s, z);
    dummy.updateMatrix();
    pineUpper.setMatrixAt(i, dummy.matrix);
  }
  pineLower.instanceMatrix.needsUpdate = true;
  pineUpper.instanceMatrix.needsUpdate = true;
  pineLower.userData.skipLines = true;
  pineUpper.userData.skipLines = true;
  root.add(pineLower, pineUpper);

  const baseY = 19;

  // 罗马式双联圆拱窗（Bifora：带圆拱顶 + 中间白石细窗柱 + 石窗台）
  const addRomanesqueWindowRow = (
    cx: number,
    y: number,
    z: number,
    count: number,
    spacing: number,
    w = 1.9,
    h = 2.8,
    rotY = 0,
  ) => {
    const g = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const ox = (i - (count - 1) / 2) * spacing;
      // 窗框深凹体
      const win = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), windowMat);
      win.position.set(ox, 0, 0);
      win.userData.skipLines = true;
      g.add(win);
      // 罗马式圆拱窗头
      const archTop = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.48, w * 0.48, 0.4, 10), windowMat);
      archTop.rotation.x = Math.PI / 2;
      archTop.position.set(ox, h / 2, 0);
      archTop.userData.skipLines = true;
      g.add(archTop);
      // 双联窗中间白石细柱（Mullion）
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.22, h + 0.35, 0.48), whiteStone);
      mullion.position.set(ox, 0.12, 0.04);
      mullion.userData.skipLines = true;
      g.add(mullion);
      // 窗台石线脚
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.48, 0.28, 0.62), creamTrim);
      sill.position.set(ox, -h / 2 - 0.14, 0.08);
      sill.userData.skipLines = true;
      g.add(sill);
    }
    g.position.set(cx, y, z);
    g.rotation.y = rotY;
    root.add(g);
  };

  // 精细圆锥蓝顶尖塔（带悬挑石斗拱环、瞭望窗廊、高耸尖顶与金色风标）
  const addTurret = (x: number, y: number, z: number, r: number, h: number, spireH: number, withWatchGallery = true) => {
    cyl(root, whiteStone, r * 0.94, r, h, x, y, z, 20);
    cyl(root, creamTrim, r * 1.2, r * 0.96, 1.9, x, y + h - 1.9, z, 20);
    if (withWatchGallery) {
      cyl(root, whiteStone, r * 1.15, r * 1.15, 3.2, x, y + h, z, 18);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.4, 0.32), windowMat);
        wMesh.position.set(x + Math.cos(a) * (r * 1.15), y + h + 1.6, z + Math.sin(a) * (r * 1.15));
        wMesh.rotation.y = -a + Math.PI / 2;
        wMesh.userData.skipLines = true;
        root.add(wMesh);
      }
    }
    const roofBaseY = y + h + (withWatchGallery ? 3.2 : 0.2);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 1.26, spireH, 20), slateRoof);
    cone.position.set(x, roofBaseY + spireH / 2, z);
    root.add(cone);
    cyl(root, goldMat, 0.09, 0.16, 3.6, x, roofBaseY + spireH - 0.3, z, 6);
  };

  const addDormer = (x: number, y: number, z: number, rotY = 0) => {
    const d = new THREE.Group();
    box(d, whiteStone, 2.0, 2.5, 2.2, 0, 0, 0);
    const dw = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.4, 0.3), windowMat);
    dw.position.set(0, 1.25, 1.15);
    dw.userData.skipLines = true;
    d.add(dw);
    const dr = new THREE.Mesh(new THREE.ConeGeometry(1.65, 3.2, 4), slateRoof);
    dr.rotation.y = Math.PI / 4;
    dr.position.set(0, 4.0, 0);
    d.add(dr);
    d.position.set(x, y, z);
    d.rotation.y = rotY;
    root.add(d);
  };

  // 2. 高大粗凿灰石基础挡土台基 + 外挑石扶壁
  box(root, creamTrim, 80, 10, 29, 0, baseY - 3, 0);
  for (let bx = -36; bx <= 36; bx += 9) {
    box(root, creamTrim, 2.0, 12, 2.6, bx, baseY - 5, 14.8);
    box(root, creamTrim, 2.0, 12, 2.6, bx, baseY - 5, -14.8);
  }
  box(root, whiteStone, 38, 11, 2.4, 8, baseY + 7, 12.2);
  box(root, whiteStone, 38, 10, 2.4, 8, baseY + 7, -12.2);

  // 3. 东侧标志性红砖门楼（Torbau）+ 拱形主大门
  box(root, redBrick, 15, 17, 23, 34, baseY + 5, 0);
  box(root, creamTrim, 1.2, 6.8, 5.4, 41.6, baseY + 6, 0);
  box(root, darkRecess, 0.8, 5.2, 3.6, 42.0, baseY + 6, 0);
  const gateRoof = new THREE.Mesh(gableRoofGeo(16.2, 24.0, 9.8), slateRoof);
  gateRoof.rotation.y = Math.PI / 2;
  gateRoof.position.set(34, baseY + 22, 0);
  root.add(gateRoof);
  addRomanesqueWindowRow(41.6, baseY + 16, 0, 4, 4.2, 1.5, 2.4, Math.PI / 2);

  // 东侧标志性「方转圆」观景方塔（Viereckturm，严格对照实景右侧高塔！）
  box(root, whiteStone, 8.8, 30, 8.8, 24, baseY + 6, 10.6);
  // 顶部外挑斗拱方廊（Corbelled Square Crown）
  box(root, creamTrim, 10.6, 3.2, 10.6, 24, baseY + 35.5, 10.6);
  // 上承标志性圆柱形观景圆筒与低矮圆锥顶
  cyl(root, whiteStone, 3.6, 3.7, 7.2, 24, baseY + 38.7, 10.6, 20);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 0.3), windowMat);
    wMesh.position.set(24 + Math.cos(a) * 3.65, baseY + 42.8, 10.6 + Math.sin(a) * 3.65);
    wMesh.rotation.y = -a + Math.PI / 2;
    wMesh.userData.skipLines = true;
    root.add(wMesh);
  }
  const sqTopCone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 4.4, 20), slateRoof);
  sqTopCone.position.set(24, baseY + 48.1, 10.6);
  root.add(sqTopCone);
  cyl(root, goldMat, 0.09, 0.14, 2.4, 24, baseY + 50.1, 10.6, 6);

  // 4. 骑士厅（Ritterhaus，北翼）与女眷楼（Kemenate，南翼）
  box(root, whiteStone, 23, 17, 10.5, 8, baseY + 7, -9.2);
  const ritterRoof = new THREE.Mesh(gableRoofGeo(11.8, 24, 8.2), slateRoof);
  ritterRoof.rotation.y = Math.PI / 2;
  ritterRoof.position.set(8, baseY + 24, -9.2);
  root.add(ritterRoof);
  addRomanesqueWindowRow(8, baseY + 15.5, -14.5, 5, 3.8, 1.5, 2.4, 0);
  addDormer(4, baseY + 25.5, -13.5, Math.PI);
  addDormer(12, baseY + 25.5, -13.5, Math.PI);

  box(root, whiteStone, 21, 15, 10.0, 6, baseY + 7, 9.6);
  const kemRoof = new THREE.Mesh(gableRoofGeo(11.2, 22, 7.5), slateRoof);
  kemRoof.rotation.y = Math.PI / 2;
  kemRoof.position.set(6, baseY + 22, 9.6);
  root.add(kemRoof);
  addRomanesqueWindowRow(6, baseY + 14.5, 14.7, 4, 4.0, 1.5, 2.4, 0);

  // 5. 西侧宏伟五层白石主宫（Palas：平滑三角山墙 + 双角悬挑小塔 + 双层罗马式西凉廊 + 屋顶老虎窗）
  box(root, whiteStone, 32, 30, 23, -20, baseY + 6, 0);
  box(root, creamTrim, 32.8, 0.85, 23.8, -20, baseY + 16, 0);
  box(root, creamTrim, 32.8, 0.85, 23.8, -20, baseY + 25.5, 0);

  const palasRoof = new THREE.Mesh(gableRoofGeo(24.6, 33.4, 15.8), slateRoof);
  palasRoof.rotation.y = Math.PI / 2;
  palasRoof.position.set(-20, baseY + 36, 0);
  root.add(palasRoof);

  // 实景平滑三角形白石山墙（取代此前生硬阶梯方块）
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-11.5, 0);
  gableShape.lineTo(11.5, 0);
  gableShape.lineTo(0, 15.6);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.0, bevelEnabled: false });
  const gUv = gableGeo.getAttribute("uv");
  if (gUv) {
    for (let i = 0; i < gUv.count; i++) gUv.setXY(i, gUv.getX(i) / 12.0, gUv.getY(i) / 12.0);
    gUv.needsUpdate = true;
  }
  gableGeo.rotateY(Math.PI / 2);
  for (const gx of [-36.4, -4.4]) {
    const gMesh = new THREE.Mesh(gableGeo, whiteStone);
    gMesh.position.set(gx, baseY + 36, 0);
    gMesh.userData.keepUv = true;
    root.add(gMesh);
  }
  // 屋脊金色骑士雕饰脊线
  box(root, goldMat, 31.8, 0.6, 0.5, -20, baseY + 51.8, 0);

  // 主宫南北立面三层罗马式双联拱窗阵列 + 屋顶老虎窗
  for (const sz of [-1, 1]) {
    addRomanesqueWindowRow(-20, baseY + 12.5, sz * 11.6, 6, 4.4, 1.75, 2.7, 0);
    addRomanesqueWindowRow(-20, baseY + 21.0, sz * 11.6, 6, 4.4, 1.85, 3.4, 0);
    addRomanesqueWindowRow(-20, baseY + 30.2, sz * 11.6, 5, 4.8, 1.75, 2.7, 0);
    addDormer(-28, baseY + 38, sz * 10.6, sz > 0 ? 0 : Math.PI);
    addDormer(-20, baseY + 38, sz * 10.6, sz > 0 ? 0 : Math.PI);
    addDormer(-12, baseY + 38, sz * 10.6, sz > 0 ? 0 : Math.PI);
  }

  // 西立面标志性双层罗马式观景凉廊（Loggia Balcony with colonnettes & corbels）
  box(root, darkRecess, 1.8, 12.5, 13.5, -35.6, baseY + 17, 0);
  box(root, creamTrim, 2.8, 1.0, 14.6, -36.1, baseY + 16.5, 0);
  box(root, creamTrim, 2.8, 1.0, 14.6, -36.1, baseY + 23.0, 0);
  box(root, creamTrim, 2.6, 0.9, 14.4, -36.0, baseY + 29.5, 0);
  for (let lz = -5.2; lz <= 5.3; lz += 2.6) {
    cyl(root, whiteStone, 0.28, 0.32, 12.4, -36.8, baseY + 17.2, lz, 8);
  }
  addRomanesqueWindowRow(-35.9, baseY + 20.0, 0, 4, 3.2, 1.45, 2.9, Math.PI / 2);
  addRomanesqueWindowRow(-35.9, baseY + 26.5, 0, 4, 3.2, 1.45, 2.9, Math.PI / 2);

  // 6. 高低错落的童话尖塔群（65m 北主圆塔 + 南圆塔 + 西北/西南悬挑角楼 + 东北圆塔）
  addTurret(-8, baseY + 6, -12.0, 4.1, 44, 18.5, true);   // 北主圆塔（最高标志尖塔）
  addTurret(-6, baseY + 6, 12.0, 3.4, 34, 15.0, true);    // 南圆塔
  addTurret(-35.8, baseY + 24, -11.4, 1.85, 14, 9.5, false); // 西北悬挑小角塔（呼应实景西山墙双角塔）
  addTurret(-35.8, baseY + 24, 11.4, 1.85, 14, 9.5, false);  // 西南悬挑小角塔
  addTurret(19.5, baseY + 6, -11.6, 2.5, 24, 10.5, false);   // 东北圆塔
  addTurret(40.5, baseY + 14, -10.5, 1.7, 13, 6.8, false);   // 门楼东北悬挑小角塔

  // 夜间山崖仰射暖光与童话城堡窗光
  const palasTarget = new THREE.Object3D();
  palasTarget.position.set(-16, baseY + 28, -2);
  root.add(palasTarget);

  const cliffSpotS = new THREE.SpotLight(0xffe2b5, 0, 145, 0.58, 0.65, 1.65);
  cliffSpotS.position.set(-22, baseY - 2, 42);
  cliffSpotS.target = palasTarget;

  const cliffSpotN = new THREE.SpotLight(0xffdaa3, 0, 145, 0.55, 0.65, 1.65);
  cliffSpotN.position.set(-6, baseY - 2, -40);
  cliffSpotN.target = palasTarget;
  root.add(cliffSpotS, cliffSpotN);

  root.userData.setNightMode = (isNight: boolean) => {
    windowMat.emissiveIntensity = isNight ? 1.85 : 0.0;
    windowMat.color.setHex(isNight ? 0xffe4a0 : 0x202b3a);
    cliffSpotS.intensity = isNight ? 420 : 0.0;
    cliffSpotN.intensity = isNight ? 300 : 0.0;
    whiteStone.emissive.setHex(0x000000);
    whiteStone.emissiveIntensity = 0.0;
  };

  return root;
}
