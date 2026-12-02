import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, gableRoofGeo, stone } from "./_shared";

/**
 * 新天鹅堡（Neuschwanstein Castle）
 * 阿尔卑斯山脊上的浪漫主义白石童话城堡：
 * 岩质山脊基座、红砖门楼（Torbau）、白色石灰岩主宫（Palas）、
 * 骑士厅、高耸北圆塔与南尖塔群、蓝灰石板陡坡屋顶与夜间暖黄窗光。
 */
export function createNeuschwansteinCastle(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const whiteStone = stone(0xf1eee6, 0.82, 0.04);
  const creamStone = stone(0xe2dccd, 0.86, 0.04);
  const redBrick = stone(0x9e3b2e, 0.84, 0.05);
  const slateRoof = new THREE.MeshStandardMaterial({
    color: 0x33475c,
    roughness: 0.58,
    metalness: 0.22,
  });
  const rockMat = stone(0x6b6f6a, 0.94, 0.02);
  const forestMat = stone(0x3a523b, 0.95, 0.01);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.28,
    metalness: 0.85,
  });

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x263241,
    emissive: 0xffb347,
    emissiveIntensity: 0.0,
    roughness: 0.25,
    metalness: 0.35,
  });

  // 1. 阿尔卑斯陡峭岩脊基座（使城堡自然耸立于山崖之上）
  const cragGeo = new THREE.CylinderGeometry(36, 62, 22, 11);
  const crag = new THREE.Mesh(cragGeo, rockMat);
  crag.scale.set(1.38, 1, 0.72);
  crag.position.set(0, 9, 0);
  root.add(crag);

  // 山脊松林草坡点缀
  const slopeGeo = new THREE.CylinderGeometry(42, 68, 12, 12);
  const slope = new THREE.Mesh(slopeGeo, forestMat);
  slope.scale.set(1.42, 1, 0.78);
  slope.position.set(0, 3, 0);
  root.add(slope);

  const baseY = 20;

  // 辅助函数：建筑立面窗户条
  const addWindowRow = (
    cx: number,
    y: number,
    z: number,
    count: number,
    spacing: number,
    w = 1.4,
    h = 2.4,
    rotY = 0,
  ) => {
    const g = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const ox = (i - (count - 1) / 2) * spacing;
      const win = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.45), windowMat);
      win.position.set(ox, 0, 0);
      win.userData.skipLines = true;
      g.add(win);
    }
    g.position.set(cx, y, z);
    g.rotation.y = rotY;
    root.add(g);
  };

  // 辅助函数：圆锥蓝顶塔楼
  const addTurret = (x: number, y: number, z: number, r: number, h: number, spireH: number) => {
    cyl(root, whiteStone, r * 0.96, r, h, x, y, z, 18);
    // 顶部挑檐回廊
    cyl(root, creamStone, r * 1.15, r * 1.02, 2.2, x, y + h - 1.5, z, 18);
    // 蓝灰尖顶
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 1.24, spireH, 18), slateRoof);
    cone.position.set(x, y + h + spireH / 2 + 0.5, z);
    root.add(cone);
    // 金色风标尖顶
    cyl(root, goldMat, 0.12, 0.2, 3.2, x, y + h + spireH, z, 6);
  };

  // 2. 中央庭院城墙与台基
  box(root, creamStone, 78, 8, 28, 0, baseY - 2, 0);
  // 南北围墙
  box(root, whiteStone, 38, 12, 2.4, 8, baseY + 6, 12);
  box(root, whiteStone, 38, 10, 2.4, 8, baseY + 6, -12);

  // 3. 东侧红砖门楼（Torbau）
  box(root, redBrick, 16, 16, 22, 33, baseY + 4, 0);
  const gateRoof = new THREE.Mesh(gableRoofGeo(17.5, 23, 9.5), slateRoof);
  gateRoof.rotation.y = Math.PI / 2;
  gateRoof.position.set(33, baseY + 20, 0);
  root.add(gateRoof);
  addWindowRow(41.1, baseY + 14, 0, 4, 3.8, 1.3, 2.4, Math.PI / 2);

  // 东侧方塔（Square Tower）
  box(root, whiteStone, 9.5, 34, 9.5, 23, baseY + 6, 10.5);
  box(root, creamStone, 11.2, 2.6, 11.2, 23, baseY + 38.5, 10.5);
  const sqRoof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 9, 4), slateRoof);
  sqRoof.rotation.y = Math.PI / 4;
  sqRoof.position.set(23, baseY + 45.5, 10.5);
  root.add(sqRoof);

  // 4. 骑士厅（Ritterhaus，北侧）与女眷楼（Kemenate，南侧）
  box(root, whiteStone, 22, 16, 10, 8, baseY + 6, -9);
  const ritterRoof = new THREE.Mesh(gableRoofGeo(11.4, 23, 7.5), slateRoof);
  ritterRoof.rotation.y = Math.PI / 2;
  ritterRoof.position.set(8, baseY + 22, -9);
  root.add(ritterRoof);
  addWindowRow(8, baseY + 15, -14.1, 4, 4.2, 1.4, 2.5, 0);

  box(root, whiteStone, 20, 14, 9.5, 6, baseY + 6, 9.5);
  const kemRoof = new THREE.Mesh(gableRoofGeo(10.8, 21, 7.0), slateRoof);
  kemRoof.rotation.y = Math.PI / 2;
  kemRoof.position.set(6, baseY + 20, 9.5);
  root.add(kemRoof);
  addWindowRow(6, baseY + 14, 14.3, 4, 3.8, 1.3, 2.4, 0);

  // 5. 西侧宏伟主宫（Palas，五层双陡坡蓝顶 + 宝座厅 + 歌手大厅）
  box(root, whiteStone, 30, 28, 22, -20, baseY + 5, 0);
  const palasRoof = new THREE.Mesh(gableRoofGeo(24, 31.5, 14.5), slateRoof);
  palasRoof.rotation.y = Math.PI / 2;
  palasRoof.position.set(-20, baseY + 33, 0);
  root.add(palasRoof);

  // 主宫两层罗马式拱窗阵列（南北立面）
  for (const sz of [-1, 1]) {
    addWindowRow(-20, baseY + 14, sz * 11.1, 6, 4.1, 1.5, 3.2, 0);
    addWindowRow(-20, baseY + 22, sz * 11.1, 6, 4.1, 1.5, 3.6, 0);
    addWindowRow(-20, baseY + 29, sz * 11.1, 5, 4.5, 1.4, 2.6, 0);
  }
  // 西立面双层观景廊窗
  addWindowRow(-35.1, baseY + 18, 0, 4, 4.0, 1.5, 3.2, Math.PI / 2);
  addWindowRow(-35.1, baseY + 26, 0, 4, 4.0, 1.5, 3.4, Math.PI / 2);

  // 6. 标志性高低错落尖塔群（高耸北塔 + 南圆塔 + 西端角塔）
  addTurret(-8, baseY + 6, -11.5, 4.2, 42, 16); // 北主圆塔（最高，约 65m）
  addTurret(-6, baseY + 6, 11.5, 3.6, 33, 13);  // 南圆塔
  addTurret(-35, baseY + 8, -10, 2.8, 30, 11.5); // 西北角塔
  addTurret(-35, baseY + 8, 10, 2.6, 28, 10.5);  // 西南角塔
  addTurret(19, baseY + 6, -11, 2.4, 22, 9.5);   // 东北小塔

  // 夜间主宫暖光打亮
  const nightGlow = new THREE.PointLight(0xffcf87, 0, 140, 1.5);
  nightGlow.position.set(-16, baseY + 24, 22);
  root.add(nightGlow);

  root.userData.setNightMode = (isNight: boolean) => {
    windowMat.emissiveIntensity = isNight ? 1.85 : 0.0;
    windowMat.color.setHex(isNight ? 0xffe4a0 : 0x263241);
    nightGlow.intensity = isNight ? 2.1 : 0.0;
    whiteStone.emissive.setHex(isNight ? 0x3b2c1a : 0x000000);
    whiteStone.emissiveIntensity = isNight ? 0.14 : 0.0;
  };

  return root;
}
