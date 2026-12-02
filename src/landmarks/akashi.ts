import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 明石海峡大桥（Akashi Kaikyō Bridge）
 * 真实比例缩略（全长 ~1180m 展示尺度，主跨 600m，双 283m 级钢桁架桥塔等比 142m，
 * 标志性灰绿“珍珠桥”涂装 + 双主悬索 + 密排吊索 + 夜间珍珠彩灯链）。
 */
export function createAkashiKaikyoBridge(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x99aeb3, // 标志性浅灰绿涂装
    roughness: 0.42,
    metalness: 0.62,
  });
  const trussDarkMat = new THREE.MeshStandardMaterial({
    color: 0x5c7178,
    roughness: 0.48,
    metalness: 0.68,
  });
  const deckRoadMat = new THREE.MeshStandardMaterial({
    color: 0x333c44,
    roughness: 0.82,
    metalness: 0.12,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.35,
    metalness: 0.78,
  });
  const concreteMat = stone(0xb8b5ad, 0.88, 0.04);

  const halfMain = 300; // 主跨 600m（对应真实 1991m 按 ~0.3x 展示）
  const halfTotal = 590; // 全长 1180m
  const deckY = 30;
  const towerH = 142;
  const deckW = 16;

  // 1. 双层钢桁架桥面与沥青行车道
  box(root, deckRoadMat, deckW, 2.2, halfTotal * 2, 0, deckY, 0);
  box(root, trussDarkMat, deckW + 1.4, 5.2, halfTotal * 2, 0, deckY - 5.2, 0);
  // 侧面护栏
  for (const sx of [-1, 1]) {
    box(root, towerMat, 0.7, 1.8, halfTotal * 2, sx * (deckW / 2 + 0.3), deckY + 2.0, 0);
  }

  // 2. 两端混凝土锚碇（神户侧 & 淡路岛侧）
  for (const sz of [-1, 1]) {
    const az = sz * halfTotal;
    box(root, concreteMat, 30, 32, 34, 0, -2, az);
    box(root, stone(0x9ca3af, 0.85), 24, 6, 26, 0, 30, az);
  }

  // 3. 两座巨型钢桁架桥塔（含水下沉箱基础 + 5 道横梁 + X 形斜撑）
  const towerBeaconMats: THREE.MeshStandardMaterial[] = [];
  for (const sz of [-1, 1]) {
    const tz = sz * halfMain;
    // 圆形巨型水下沉箱基础
    cyl(root, concreteMat, 22, 25, 14, 0, -4, tz, 24);
    box(root, concreteMat, 34, 6, 16, 0, 10, tz);

    // 桥塔双主柱（略微向上收分）
    for (const sx of [-1, 1]) {
      const colGeo = new THREE.CylinderGeometry(2.1, 3.2, towerH, 8);
      const col = new THREE.Mesh(colGeo, towerMat);
      col.position.set(sx * 11.2, 10 + towerH / 2, tz);
      root.add(col);

      // 塔顶航空警示灯
      const bMat = new THREE.MeshStandardMaterial({
        color: 0xff3b30,
        emissive: 0xff2211,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      });
      towerBeaconMats.push(bMat);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), bMat);
      beacon.position.set(sx * 11.2, 10 + towerH + 1.2, tz);
      beacon.userData.skipLines = true;
      root.add(beacon);
    }

    // 横梁与标志性 X 形抗风斜撑
    const beamLevels = [deckY - 4, 58, 86, 114, 140];
    for (let i = 0; i < beamLevels.length; i++) {
      const by = beamLevels[i];
      box(root, towerMat, 22.4, 3.4, 3.8, 0, by, tz);
      if (i < beamLevels.length - 1) {
        const y0 = by + 2.5;
        const y1 = beamLevels[i + 1];
        const midY = (y0 + y1) / 2;
        const dy = y1 - y0;
        const dx = 20.5;
        const diagLen = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        for (const dir of [-1, 1]) {
          const brace = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 1.4, 2.0), trussDarkMat);
          brace.position.set(0, midY, tz);
          brace.rotation.z = dir * angle;
          root.add(brace);
        }
      }
    }
  }

  // 4. 悬链线主缆与 InstancedMesh 垂直吊索 + 夜间“珍珠桥”彩灯
  const cableY = (z: number): number => {
    const absZ = Math.abs(z);
    const towerTopY = 10 + towerH - 2;
    if (absZ <= halfMain) {
      const t = absZ / halfMain;
      return deckY + 10 + (towerTopY - (deckY + 10)) * (t * t);
    }
    const t = (absZ - halfMain) / (halfTotal - halfMain);
    return towerTopY - (towerTopY - (deckY + 4)) * Math.pow(t, 1.35);
  };

  const suspenderPositions: Array<{ x: number; y0: number; y1: number; z: number }> = [];
  const pearlPositions: Array<{ x: number; y: number; z: number; color: number }> = [];
  const pearlPalette = [0x38bdf8, 0x34d399, 0xfbbf24, 0xf472b6, 0xe0f2fe];

  for (const sx of [-1, 1]) {
    const cx = sx * 11.2;
    const pts: THREE.Vector3[] = [];
    const steps = 68;
    for (let i = 0; i <= steps; i++) {
      const z = -halfTotal + (i / steps) * (halfTotal * 2);
      const y = cableY(z);
      pts.push(new THREE.Vector3(cx, y, z));

      // 每隔一段布置吊索与珍珠灯
      if (i > 1 && i < steps - 1 && Math.abs(Math.abs(z) - halfMain) > 14) {
        if (i % 2 === 0) {
          suspenderPositions.push({ x: cx, y0: deckY + 1.5, y1: y, z });
        }
        pearlPositions.push({
          x: cx,
          y: y + 1.6,
          z,
          color: pearlPalette[i % pearlPalette.length],
        });
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const cableGeo = new THREE.TubeGeometry(curve, 72, 1.05, 8, false);
    const cableMesh = new THREE.Mesh(cableGeo, cableMat);
    cableMesh.userData.skipLines = true;
    root.add(cableMesh);
  }

  // InstancedMesh 垂直吊索
  const suspGeo = new THREE.CylinderGeometry(0.22, 0.22, 1, 5);
  const suspInst = new THREE.InstancedMesh(suspGeo, cableMat, suspenderPositions.length);
  const dummy = new THREE.Object3D();
  suspenderPositions.forEach((s, idx) => {
    const h = Math.max(1, s.y1 - s.y0);
    dummy.position.set(s.x, s.y0 + h / 2, s.z);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    suspInst.setMatrixAt(idx, dummy.matrix);
  });
  suspInst.instanceMatrix.needsUpdate = true;
  root.add(suspInst);

  // InstancedMesh 夜间珍珠彩灯（白昼隐藏/微弱，夜间璀璨点亮）
  const pearlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.08,
    roughness: 0.2,
  });
  const pearlInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1.15, 8, 6),
    pearlMat,
    pearlPositions.length,
  );
  const tmpColor = new THREE.Color();
  pearlPositions.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pearlInst.setMatrixAt(idx, dummy.matrix);
    tmpColor.setHex(p.color);
    pearlInst.setColorAt(idx, tmpColor);
  });
  pearlInst.instanceMatrix.needsUpdate = true;
  if (pearlInst.instanceColor) pearlInst.instanceColor.needsUpdate = true;
  root.add(pearlInst);

  // 桥面夜间行车暖光带
  const roadGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.35,
  });
  for (const sx of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, halfTotal * 1.96), roadGlowMat);
    strip.position.set(sx * 5.8, deckY + 2.5, 0);
    strip.userData.skipLines = true;
    root.add(strip);
  }

  root.userData.setNightMode = (isNight: boolean) => {
    pearlMat.emissiveIntensity = isNight ? 1.85 : 0.06;
    roadGlowMat.emissiveIntensity = isNight ? 1.15 : 0.0;
    for (const bm of towerBeaconMats) {
      bm.emissiveIntensity = isNight ? 2.4 : 0.35;
    }
    towerMat.emissive.setHex(isNight ? 0x1e3a4c : 0x000000);
    towerMat.emissiveIntensity = isNight ? 0.22 : 0.0;
  };

  return root;
}
