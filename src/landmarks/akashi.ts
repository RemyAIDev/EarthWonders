import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 明石海峡大桥（Akashi Kaikyō Bridge）1:1 真实世界尺度版：
 * 全长 3,911 米（主跨 1,991 米 + 两侧边跨各 960 米），双钢桁架抗风主塔高 282.8 米，
 * 桥面通航净空 65 米、宽 35.5 米，精确跨越神户舞子与淡路岛岩屋之间的明石海峡。
 * 采用 3 段独立重力抛物线主缆（主跨与边跨均为向下凹垂 y'' > 0）+ 精确贴合吊索 + 夜间珍珠彩灯链。
 */
export function createAkashiKaikyoBridge(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x9ab0b6, // 标志性浅灰绿涂装
    roughness: 0.4,
    metalness: 0.42,
  });
  const trussDarkMat = new THREE.MeshStandardMaterial({
    color: 0x5c7178,
    roughness: 0.46,
    metalness: 0.48,
  });
  const deckRoadMat = new THREE.MeshStandardMaterial({
    color: 0x333c44,
    roughness: 0.84,
    metalness: 0.12,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0xdce6f0,
    roughness: 0.34,
    metalness: 0.52,
  });
  const concreteMat = stone(0xb8b5ad, 0.88, 0.04);

  // 1:1 真实工程尺度（单位：米）
  const halfMain = 995.5;   // 主跨 1,991m
  const halfTotal = 1955.5; // 全长 3,911m（两侧边跨各 960m）
  const deckY = 65;         // 真实 65m 通航净空
  const towerTopY = 282.8;  // 真实 282.8m 塔顶索鞍高度
  const deckW = 35.5;       // 真实 35.5m 双向六车道加劲桁架宽度
  const cableHalfX = 18.2;

  // 1. 双层钢桁架加劲梁与六车道沥青桥面
  box(root, deckRoadMat, deckW - 2, 3.0, halfTotal * 2, 0, deckY + 2.5, 0);
  box(root, trussDarkMat, deckW + 2, 12.0, halfTotal * 2, 0, deckY - 9.5, 0);
  for (const sx of [-1, 1]) {
    box(root, towerMat, 1.4, 3.2, halfTotal * 2, sx * (deckW / 2 + 0.5), deckY + 3.5, 0);
  }

  // 2. 两端巨型重力式混凝土锚碇（神户舞子侧 & 淡路岛侧）
  for (const sz of [-1, 1]) {
    const az = sz * halfTotal;
    box(root, concreteMat, 64, 68, 78, 0, -4, az);
    box(root, stone(0x9ca3af, 0.86), 52, 10, 62, 0, 64, az);
  }

  // 3. 两座 282.8m 巨型钢桁架抗风桥塔（直径 80m 水下沉箱 + 5 道横梁 + 标志性 X 形斜撑）
  const towerBeaconMats: THREE.MeshStandardMaterial[] = [];
  for (const sz of [-1, 1]) {
    const tz = sz * halfMain;
    // 圆形巨型水下沉箱基础
    cyl(root, concreteMat, 38, 42, 22, 0, -6, tz, 28);
    box(root, concreteMat, 58, 12, 28, 0, 16, tz);

    const towerColBase = 16;
    const towerColH = towerTopY - towerColBase;

    for (const sx of [-1, 1]) {
      const colGeo = new THREE.CylinderGeometry(3.8, 5.8, towerColH, 8);
      const col = new THREE.Mesh(colGeo, towerMat);
      col.position.set(sx * cableHalfX, towerColBase + towerColH / 2, tz);
      root.add(col);

      // 塔顶索鞍（Cable Saddle）
      box(root, trussDarkMat, 6.2, 4.5, 9.0, sx * cableHalfX, towerTopY - 2.0, tz);

      const bMat = new THREE.MeshStandardMaterial({
        color: 0xff3b30,
        emissive: 0xff2211,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      });
      towerBeaconMats.push(bMat);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), bMat);
      beacon.position.set(sx * cableHalfX, towerTopY + 3.6, tz);
      beacon.userData.skipLines = true;
      root.add(beacon);
    }

    // 5 道主横梁与标志性 X 形抗风交叉斜撑
    const beamLevels = [deckY - 8, 114, 166, 218, 270];
    for (let i = 0; i < beamLevels.length; i++) {
      const by = beamLevels[i];
      box(root, towerMat, cableHalfX * 2, 6.2, 6.8, 0, by, tz);
      if (i < beamLevels.length - 1) {
        const y0 = by + 4.0;
        const y1 = beamLevels[i + 1];
        const midY = (y0 + y1) / 2;
        const dy = y1 - y0;
        const dx = cableHalfX * 1.9;
        const diagLen = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        for (const dir of [-1, 1]) {
          const brace = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 2.6, 3.6), trussDarkMat);
          brace.position.set(0, midY, tz);
          brace.rotation.z = dir * angle;
          root.add(brace);
        }
      }
    }
  }

  // 4. 真实受重力抛物线悬索函数（主跨与两侧边跨均向下凹垂 y'' > 0，塔顶索鞍呈清晰折角）
  const midSpanY = deckY + 8.0;
  const anchorY = deckY + 6.0;
  const sideSpanSag = 38.0;

  const cableY = (z: number): number => {
    const absZ = Math.abs(z);
    if (absZ <= halfMain) {
      const u = absZ / halfMain;
      return midSpanY + (towerTopY - midSpanY) * (u * u);
    }
    const t = Math.min(1, (absZ - halfMain) / (halfTotal - halfMain));
    const linear = towerTopY * (1 - t) + anchorY * t;
    return Math.max(anchorY, linear - sideSpanSag * 4 * t * (1 - t));
  };

  const spans: Array<[number, number, number]> = [
    [-halfTotal, -halfMain, 32],
    [-halfMain, halfMain, 56],
    [halfMain, halfTotal, 32],
  ];

  const suspenderPositions: Array<{ x: number; y0: number; y1: number; z: number }> = [];
  const pearlPositions: Array<{ x: number; y: number; z: number; color: number }> = [];
  const pearlPalette = [0x38bdf8, 0x34d399, 0xfbbf24, 0xf472b6, 0xe0f2fe];

  for (const sx of [-1, 1]) {
    const cx = sx * cableHalfX;
    for (const [z0, z1, segs] of spans) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segs; i++) {
        const z = z0 + (i / segs) * (z1 - z0);
        pts.push(new THREE.Vector3(cx, cableY(z), z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const cableGeo = new THREE.TubeGeometry(curve, segs, 1.85, 8, false);
      const cableMesh = new THREE.Mesh(cableGeo, cableMat);
      cableMesh.userData.skipLines = true;
      root.add(cableMesh);
    }

    let pIdx = 0;
    for (let z = -halfTotal + 42; z <= halfTotal - 42; z += 42) {
      if (Math.abs(Math.abs(z) - halfMain) < 32) continue;
      const y = cableY(z);
      suspenderPositions.push({ x: cx, y0: deckY + 3.0, y1: y, z });
      pearlPositions.push({
        x: cx,
        y: y + 2.4,
        z,
        color: pearlPalette[pIdx++ % pearlPalette.length],
      });
    }
  }

  // InstancedMesh 垂直吊索
  const suspGeo = new THREE.CylinderGeometry(0.45, 0.45, 1, 5);
  const suspInst = new THREE.InstancedMesh(suspGeo, cableMat, suspenderPositions.length);
  const dummy = new THREE.Object3D();
  suspenderPositions.forEach((s, idx) => {
    const h = Math.max(1.0, s.y1 - s.y0);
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
    new THREE.SphereGeometry(2.1, 8, 6),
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
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, halfTotal * 1.96), roadGlowMat);
    strip.position.set(sx * 12.5, deckY + 4.8, 0);
    strip.userData.skipLines = true;
    root.add(strip);
  }

  // 双 282.8m 主塔底部暖白仰射光
  const akTowerLights: THREE.PointLight[] = [];
  for (const sz of [-1, 1]) {
    const tl = new THREE.PointLight(0xfff1dc, 0, 320, 1.4);
    tl.position.set(0, 118, sz * halfMain);
    root.add(tl);
    akTowerLights.push(tl);
  }

  // 动态渐变“珍珠”彩灯串（明石海峡大桥标志性季节彩虹珍珠流动灯效）
  const pearlStops = [
    new THREE.Color(0x38bdf8), // 濑户内海蓝
    new THREE.Color(0x34d399), // 翡翠绿
    new THREE.Color(0xfbbf24), // 珍珠暖金
    new THREE.Color(0xf472b6), // 樱粉
    new THREE.Color(0xa78bfa), // 紫罗兰
  ];
  const pearlColorA = new THREE.Color();
  let akAnimTime = 0;

  const updatePearlChain = () => {
    for (let idx = 0; idx < pearlPositions.length; idx++) {
      const p = pearlPositions[idx];
      const u = (p.z + halfTotal) / (halfTotal * 2);
      const t = (u * 3.0 - akAnimTime * 0.16) % pearlStops.length;
      const wrapped = (t + pearlStops.length) % pearlStops.length;
      const i0 = Math.floor(wrapped);
      const i1 = (i0 + 1) % pearlStops.length;
      const f = wrapped - i0;
      const smooth = f * f * (3 - 2 * f);
      pearlColorA.copy(pearlStops[i0]).lerp(pearlStops[i1], smooth);
      pearlInst.setColorAt(idx, pearlColorA);
    }
    if (pearlInst.instanceColor) pearlInst.instanceColor.needsUpdate = true;
  };

  root.userData.setNightMode = (isNight: boolean) => {
    if (isNight) updatePearlChain();
    pearlMat.emissiveIntensity = isNight ? 2.35 : 0.06;
    roadGlowMat.emissiveIntensity = isNight ? 1.55 : 0.0;
    for (const bm of towerBeaconMats) {
      bm.emissiveIntensity = isNight ? 3.2 : 0.35;
    }
    for (const tl of akTowerLights) {
      tl.intensity = isNight ? 2200 : 0.0;
    }
    towerMat.emissive.setHex(isNight ? 0x2a3d4a : 0x000000);
    towerMat.emissiveIntensity = isNight ? 0.18 : 0.0;
  };

  root.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    akAnimTime += dt;
    updatePearlChain();
  };

  return root;
}
