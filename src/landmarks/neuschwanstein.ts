import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, gableRoofGeo, stone } from "./_shared";

function makeLimestoneTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#f2efe7";
  g.fillRect(0, 0, w, h);

  // 精细巴伐利亚浅白灰岩条石砌缝
  const rows = 16;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    g.fillStyle = r % 2 === 0 ? "rgba(214, 207, 192, 0.45)" : "rgba(235, 230, 218, 0.35)";
    g.fillRect(0, y, w, rh - 1);
    g.fillStyle = "rgba(148, 140, 128, 0.28)";
    g.fillRect(0, y, w, 1);
    const offset = (r % 2) * 24;
    for (let x = offset; x < w; x += 48) {
      g.fillRect(x, y, 1, rh);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSlateRoofTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#2f4358";
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 8) {
    g.fillStyle = y % 16 === 0 ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.22)";
    g.fillRect(0, y, w, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 新天鹅堡（Neuschwanstein Castle）高精度重塑版：
 * 阿尔卑斯岩脊与松林基座、石构扶壁挡墙、红砖门楼（Torbau）与拱门、
 * 方塔、骑士厅（Ritterhaus）、女眷楼（Kemenate）、五层白石主宫（Palas）阶梯山墙、
 * 西立面双层罗马式观景凉廊、老虎窗陡坡蓝灰石板顶、高低错落尖塔群与夜间暖黄窗光。
 */
export function createNeuschwansteinCastle(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const whiteStone = new THREE.MeshStandardMaterial({
    map: makeLimestoneTexture(),
    color: 0xf6f3eb,
    roughness: 0.78,
    metalness: 0.04,
  });
  const creamTrim = stone(0xdfd8c8, 0.84, 0.04);
  const redBrick = stone(0xa83c2f, 0.82, 0.05);
  const slateRoof = new THREE.MeshStandardMaterial({
    map: makeSlateRoofTexture(),
    color: 0x3b526b,
    roughness: 0.52,
    metalness: 0.18,
  });
  const rockMat = stone(0x747770, 0.94, 0.02);
  const darkRock = stone(0x5a5e58, 0.95, 0.02);
  const pineMat = stone(0x2d4a34, 0.92, 0.02);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe2bc4a,
    roughness: 0.25,
    metalness: 0.82,
  });
  const darkRecess = stone(0x1f2733, 0.85, 0.05);

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x243040,
    emissive: 0xffb84d,
    emissiveIntensity: 0.0,
    roughness: 0.22,
    metalness: 0.25,
  });

  // 1. 阿尔卑斯陡峭分层岩脊 + 山坡针叶松林（InstancedMesh）
  const crag1 = new THREE.Mesh(new THREE.CylinderGeometry(35, 58, 20, 13), rockMat);
  crag1.scale.set(1.42, 1, 0.72);
  crag1.position.set(-2, 9, 0);
  root.add(crag1);

  const crag2 = new THREE.Mesh(new THREE.CylinderGeometry(24, 42, 16, 11), darkRock);
  crag2.scale.set(1.2, 1, 0.76);
  crag2.position.set(-24, 10, 4);
  root.add(crag2);

  // 山坡针叶松林群（36 棵 InstancedMesh 松树，柔和过渡至山脊）
  const pineGeo = new THREE.ConeGeometry(2.8, 9.5, 7);
  const pineInst = new THREE.InstancedMesh(pineGeo, pineMat, 36);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r = 44 + (i % 4) * 5.5;
    const x = Math.cos(a) * r * 1.25;
    const z = Math.sin(a) * r * 0.72;
    const s = 0.75 + (i % 5) * 0.16;
    dummy.position.set(x, 4.2 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = i * 0.9;
    dummy.updateMatrix();
    pineInst.setMatrixAt(i, dummy.matrix);
  }
  pineInst.instanceMatrix.needsUpdate = true;
  root.add(pineInst);

  const baseY = 19;

  // 辅助函数：罗马式拱窗列（带石框窗台 + 半圆顶拱感）
  const addArchedWindowRow = (
    cx: number,
    y: number,
    z: number,
    count: number,
    spacing: number,
    w = 1.5,
    h = 2.8,
    rotY = 0,
  ) => {
    const g = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const ox = (i - (count - 1) / 2) * spacing;
      const win = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.45), windowMat);
      win.position.set(ox, 0, 0);
      win.userData.skipLines = true;
      g.add(win);
      // 窗台石线脚
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.32, 0.65), creamTrim);
      sill.position.set(ox, -h / 2 - 0.16, 0.08);
      sill.userData.skipLines = true;
      g.add(sill);
    }
    g.position.set(cx, y, z);
    g.rotation.y = rotY;
    root.add(g);
  };

  // 辅助函数：精细圆锥蓝顶尖塔（带悬挑石斗拱、瞭望窗廊、尖顶与金色风标）
  const addTurret = (x: number, y: number, z: number, r: number, h: number, spireH: number, withWatchGallery = true) => {
    cyl(root, whiteStone, r * 0.95, r, h, x, y, z, 20);
    // 顶部石质挑檐环带
    cyl(root, creamTrim, r * 1.18, r * 0.98, 2.0, x, y + h - 2.0, z, 20);
    if (withWatchGallery) {
      cyl(root, whiteStone, r * 1.14, r * 1.14, 3.2, x, y + h, z, 16);
      // 瞭望廊环形暖窗
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 0.35), windowMat);
        wMesh.position.set(x + Math.cos(a) * (r * 1.14), y + h + 1.6, z + Math.sin(a) * (r * 1.14));
        wMesh.rotation.y = -a + Math.PI / 2;
        wMesh.userData.skipLines = true;
        root.add(wMesh);
      }
    }
    const roofBaseY = y + h + (withWatchGallery ? 3.2 : 0.2);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 1.28, spireH, 20), slateRoof);
    cone.position.set(x, roofBaseY + spireH / 2, z);
    root.add(cone);
    cyl(root, goldMat, 0.1, 0.18, 3.4, x, roofBaseY + spireH - 0.3, z, 6);
  };

  // 辅助函数：屋顶老虎窗（Dormer）
  const addDormer = (x: number, y: number, z: number, rotY = 0) => {
    const d = new THREE.Group();
    box(d, whiteStone, 2.2, 2.6, 2.4, 0, 0, 0);
    const dw = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.3), windowMat);
    dw.position.set(0, 1.3, 1.25);
    dw.userData.skipLines = true;
    d.add(dw);
    const dr = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.2, 4), slateRoof);
    dr.rotation.y = Math.PI / 4;
    dr.position.set(0, 4.1, 0);
    d.add(dr);
    d.position.set(x, y, z);
    d.rotation.y = rotY;
    root.add(d);
  };

  // 2. 高大石构基础挡土台基 + 外挑石扶壁（Buttresses）
  box(root, creamTrim, 80, 10, 29, 0, baseY - 3, 0);
  for (let bx = -36; bx <= 36; bx += 9) {
    box(root, creamTrim, 2.0, 12, 2.6, bx, baseY - 5, 14.8);
    box(root, creamTrim, 2.0, 12, 2.6, bx, baseY - 5, -14.8);
  }
  // 南北围墙与庭院城垛
  box(root, whiteStone, 38, 11, 2.4, 8, baseY + 7, 12.2);
  box(root, whiteStone, 38, 10, 2.4, 8, baseY + 7, -12.2);

  // 3. 东侧标志性红砖门楼（Torbau）+ 拱形主大门 + 阶梯山墙
  box(root, redBrick, 15, 17, 23, 34, baseY + 5, 0);
  // 东正立面拱形入口大门
  box(root, creamTrim, 1.2, 6.8, 5.4, 41.6, baseY + 6, 0);
  box(root, darkRecess, 0.8, 5.2, 3.6, 41.8, baseY + 6, 0);
  const gateRoof = new THREE.Mesh(gableRoofGeo(16.2, 24.0, 9.8), slateRoof);
  gateRoof.rotation.y = Math.PI / 2;
  gateRoof.position.set(34, baseY + 22, 0);
  root.add(gateRoof);
  addArchedWindowRow(41.6, baseY + 16, 0, 4, 4.2, 1.4, 2.5, Math.PI / 2);

  // 东侧观景方塔（Square Tower，带顶部悬挑木石廊与四角小塔尖）
  box(root, whiteStone, 9.8, 36, 9.8, 24, baseY + 6, 10.6);
  box(root, creamTrim, 11.4, 3.0, 11.4, 24, baseY + 41, 10.6);
  const sqRoof = new THREE.Mesh(new THREE.ConeGeometry(7.9, 10.5, 4), slateRoof);
  sqRoof.rotation.y = Math.PI / 4;
  sqRoof.position.set(24, baseY + 49, 10.6);
  root.add(sqRoof);
  cyl(root, goldMat, 0.1, 0.16, 2.8, 24, baseY + 54, 10.6, 6);

  // 4. 骑士厅（Ritterhaus，北翼）与女眷楼（Kemenate，南翼）
  box(root, whiteStone, 23, 17, 10.5, 8, baseY + 7, -9.2);
  const ritterRoof = new THREE.Mesh(gableRoofGeo(11.8, 24, 8.2), slateRoof);
  ritterRoof.rotation.y = Math.PI / 2;
  ritterRoof.position.set(8, baseY + 24, -9.2);
  root.add(ritterRoof);
  addArchedWindowRow(8, baseY + 15.5, -14.5, 5, 3.8, 1.35, 2.6, 0);
  addDormer(4, baseY + 25.5, -13.5, Math.PI);
  addDormer(12, baseY + 25.5, -13.5, Math.PI);

  box(root, whiteStone, 21, 15, 10.0, 6, baseY + 7, 9.6);
  const kemRoof = new THREE.Mesh(gableRoofGeo(11.2, 22, 7.5), slateRoof);
  kemRoof.rotation.y = Math.PI / 2;
  kemRoof.position.set(6, baseY + 22, 9.6);
  root.add(kemRoof);
  addArchedWindowRow(6, baseY + 14.5, 14.7, 4, 4.0, 1.35, 2.5, 0);

  // 5. 西侧宏伟五层白石主宫（Palas，阶梯山墙 + 双层罗马式西凉廊 + 悬挑凸窗 + 屋顶老虎窗）
  box(root, whiteStone, 32, 30, 23, -20, baseY + 6, 0);
  // 水平石质腰线
  box(root, creamTrim, 32.8, 0.9, 23.8, -20, baseY + 16, 0);
  box(root, creamTrim, 32.8, 0.9, 23.8, -20, baseY + 25.5, 0);

  const palasRoof = new THREE.Mesh(gableRoofGeo(24.6, 33.4, 15.8), slateRoof);
  palasRoof.rotation.y = Math.PI / 2;
  palasRoof.position.set(-20, baseY + 36, 0);
  root.add(palasRoof);

  // 主宫东西两端巴伐利亚阶梯山墙（Stepped Gables）
  for (const gx of [-36.2, -3.8]) {
    for (let s = 0; s < 5; s++) {
      const w = 22 - s * 4.0;
      box(root, whiteStone, 1.2, 3.1, w, gx, baseY + 36 + s * 3.0, 0);
    }
  }
  // 屋脊金色骑士雕饰脊线
  box(root, goldMat, 31.5, 0.65, 0.55, -20, baseY + 51.8, 0);

  // 主宫南北立面三层精细拱窗阵列 + 屋顶老虎窗
  for (const sz of [-1, 1]) {
    addArchedWindowRow(-20, baseY + 12.5, sz * 11.6, 6, 4.4, 1.5, 3.0, 0);
    addArchedWindowRow(-20, baseY + 21.0, sz * 11.6, 6, 4.4, 1.55, 3.8, 0);
    addArchedWindowRow(-20, baseY + 30.2, sz * 11.6, 5, 4.8, 1.5, 3.0, 0);
    addDormer(-28, baseY + 38, sz * 10.6, sz > 0 ? 0 : Math.PI);
    addDormer(-20, baseY + 38, sz * 10.6, sz > 0 ? 0 : Math.PI);
    addDormer(-12, baseY + 38, sz * 10.6, sz > 0 ? 0 : Math.PI);
  }

  // 西立面标志性双层观景凉廊（Loggia Balcony with colonnettes）
  box(root, darkRecess, 1.8, 12.5, 13.5, -35.6, baseY + 17, 0);
  box(root, creamTrim, 2.6, 1.0, 14.4, -36.0, baseY + 16.5, 0);
  box(root, creamTrim, 2.6, 1.0, 14.4, -36.0, baseY + 23.0, 0);
  for (let lz = -5.2; lz <= 5.3; lz += 2.6) {
    cyl(root, whiteStone, 0.28, 0.32, 12.2, -36.7, baseY + 17.2, lz, 8);
  }
  addArchedWindowRow(-35.9, baseY + 20.0, 0, 4, 3.2, 1.4, 3.2, Math.PI / 2);
  addArchedWindowRow(-35.9, baseY + 26.5, 0, 4, 3.2, 1.4, 3.2, Math.PI / 2);

  // 6. 高低错落的童话尖塔群（65m 北主圆塔 + 南圆塔 + 西北/西南角塔 + 东北小塔 + 悬挑角楼）
  addTurret(-8, baseY + 6, -12.0, 4.2, 43, 17.5, true);  // 北主圆塔（最高）
  addTurret(-6, baseY + 6, 12.0, 3.6, 34, 14.5, true);   // 南圆塔
  addTurret(-35.5, baseY + 8, -11.2, 2.9, 32, 12.5, true); // 西北角塔
  addTurret(-35.5, baseY + 8, 11.2, 2.7, 29, 11.5, true);  // 西南角塔
  addTurret(19.5, baseY + 6, -11.6, 2.5, 24, 10.5, false); // 东北圆塔
  addTurret(40.5, baseY + 14, -10.5, 1.7, 13, 6.8, false); // 门楼东北悬挑小角塔

  // 山崖下方双暖白定向仰射，突出童话白石主宫与 65m 北主圆塔，去除石材平光自发光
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
    windowMat.color.setHex(isNight ? 0xffe4a0 : 0x243040);
    // 克制柔和暖白仰射，保留白石建筑明暗肌理，避免墙面过曝惨白
    cliffSpotS.intensity = isNight ? 420 : 0.0;
    cliffSpotN.intensity = isNight ? 300 : 0.0;
    whiteStone.emissive.setHex(0x000000);
    whiteStone.emissiveIntensity = 0.0;
  };

  // 保护自定义 CanvasTexture 网格不被 finishSurfaces() 默认 7m UV 覆盖
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && (mesh.material as THREE.MeshStandardMaterial)?.map instanceof THREE.CanvasTexture) {
      mesh.userData.keepUv = true;
    }
  });

  return root;
}
