import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 明石海峡大桥（Akashi Kaikyō Bridge）
 * 真实比例缩略（全长 ~1180m 展示尺度，主跨 600m，双钢桁架抗风桥塔 142m，
 * 标志性灰绿“珍珠桥”涂装 + 符合真实受重力抛物线悬索的 3 段独立主缆 + 精确贴合吊索 + 夜间珍珠彩灯链）。
 */
export function createAkashiKaikyoBridge(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x99aeb3, // 标志性浅灰绿涂装
    roughness: 0.42,
    metalness: 0.45,
  });
  const trussDarkMat = new THREE.MeshStandardMaterial({
    color: 0x5c7178,
    roughness: 0.48,
    metalness: 0.52,
  });
  const deckRoadMat = new THREE.MeshStandardMaterial({
    color: 0x333c44,
    roughness: 0.82,
    metalness: 0.12,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0xd8e2ec,
    roughness: 0.34,
    metalness: 0.55,
  });
  const concreteMat = stone(0xb8b5ad, 0.88, 0.04);

  const halfMain = 300; // 主跨 600m
  const halfTotal = 590; // 全长 1180m
  const deckY = 30;
  const towerH = 142;
  const towerTopY = 10 + towerH - 2; // 150m（塔顶鞍座高度）
  const deckW = 16;

  // 1. 双层钢桁架桥面与沥青行车道
  box(root, deckRoadMat, deckW, 2.2, halfTotal * 2, 0, deckY, 0);
  box(root, trussDarkMat, deckW + 1.4, 5.2, halfTotal * 2, 0, deckY - 5.2, 0);
  for (const sx of [-1, 1]) {
    box(root, towerMat, 0.7, 1.8, halfTotal * 2, sx * (deckW / 2 + 0.3), deckY + 2.0, 0);
  }

  // 2. 两端混凝土锚碇（神户侧 & 淡路岛侧）
  for (const sz of [-1, 1]) {
    const az = sz * halfTotal;
    box(root, concreteMat, 30, 32, 34, 0, -2, az);
    box(root, stone(0x9ca3af, 0.85), 24, 6, 26, 0, 30, az);
  }

  // 3. 两座巨型钢桁架桥塔（水下沉箱基础 + 5 道横梁 + X 形抗风斜撑）
  const towerBeaconMats: THREE.MeshStandardMaterial[] = [];
  for (const sz of [-1, 1]) {
    const tz = sz * halfMain;
    cyl(root, concreteMat, 22, 25, 14, 0, -4, tz, 24);
    box(root, concreteMat, 34, 6, 16, 0, 10, tz);

    for (const sx of [-1, 1]) {
      const colGeo = new THREE.CylinderGeometry(2.1, 3.2, towerH, 8);
      const col = new THREE.Mesh(colGeo, towerMat);
      col.position.set(sx * 11.2, 10 + towerH / 2, tz);
      root.add(col);

      // 塔顶索鞍（Cable Saddle）
      box(root, trussDarkMat, 3.6, 2.8, 5.2, sx * 11.2, towerTopY - 1.2, tz);

      const bMat = new THREE.MeshStandardMaterial({
        color: 0xff3b30,
        emissive: 0xff2211,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      });
      towerBeaconMats.push(bMat);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), bMat);
      beacon.position.set(sx * 11.2, 10 + towerH + 1.8, tz);
      beacon.userData.skipLines = true;
      root.add(beacon);
    }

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

  // 4. 真实重力抛物线悬索函数（主跨与两侧边跨均为向下凹的抛物线 y'' > 0，塔顶索鞍处呈真实折角）
  const midSpanY = deckY + 4.8;
  const anchorY = deckY + 3.2;
  const sideSpanSag = 22.0; // 边跨受均布桥面荷载向下的重力垂度（y'' > 0）

  const cableY = (z: number): number => {
    const absZ = Math.abs(z);
    if (absZ <= halfMain) {
      const u = absZ / halfMain; // 0 在跨中，1 在塔顶
      return midSpanY + (towerTopY - midSpanY) * (u * u);
    }
    const t = Math.min(1, (absZ - halfMain) / (halfTotal - halfMain)); // 0 在塔顶，1 在锚碇
    const linear = towerTopY * (1 - t) + anchorY * t;
    return Math.max(anchorY, linear - sideSpanSag * 4 * t * (1 - t));
  };

  // 分 3 段独立构建主缆（南边跨 / 主跨 / 北边跨），彻底消除塔顶样条圆弧过冲与上凸伪影
  const spans: Array<[number, number, number]> = [
    [-halfTotal, -halfMain, 28],
    [-halfMain, halfMain, 48],
    [halfMain, halfTotal, 28],
  ];

  const suspenderPositions: Array<{ x: number; y0: number; y1: number; z: number }> = [];
  const pearlPositions: Array<{ x: number; y: number; z: number; color: number }> = [];
  const pearlPalette = [0x38bdf8, 0x34d399, 0xfbbf24, 0xf472b6, 0xe0f2fe];

  for (const sx of [-1, 1]) {
    const cx = sx * 11.2;
    for (const [z0, z1, segs] of spans) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segs; i++) {
        const z = z0 + (i / segs) * (z1 - z0);
        pts.push(new THREE.Vector3(cx, cableY(z), z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const cableGeo = new THREE.TubeGeometry(curve, segs, 1.05, 8, false);
      const cableMesh = new THREE.Mesh(cableGeo, cableMat);
      cableMesh.userData.skipLines = true;
      root.add(cableMesh);
    }

    // 沿全桥均匀采样吊索与珍珠灯，坐标严格来自同一 cableY(z)
    let pIdx = 0;
    for (let z = -halfTotal + 18; z <= halfTotal - 18; z += 18) {
      if (Math.abs(Math.abs(z) - halfMain) < 14) continue;
      const y = cableY(z);
      suspenderPositions.push({ x: cx, y0: deckY + 1.5, y1: y, z });
      pearlPositions.push({
        x: cx,
        y: y + 1.45,
        z,
        color: pearlPalette[pIdx++ % pearlPalette.length],
      });
    }
  }

  // InstancedMesh 垂直吊索
  const suspGeo = new THREE.CylinderGeometry(0.22, 0.22, 1, 5);
  const suspInst = new THREE.InstancedMesh(suspGeo, cableMat, suspenderPositions.length);
  const dummy = new THREE.Object3D();
  suspenderPositions.forEach((s, idx) => {
    const h = Math.max(0.8, s.y1 - s.y0);
    dummy.position.set(s.x, s.y0 + h / 2, s.z);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    suspInst.setMatrixAt(idx, dummy.matrix);
  });
  suspInst.instanceMatrix.needsUpdate = true;
  root.add(suspInst);

  // InstancedMesh 夜间珍珠彩灯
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
