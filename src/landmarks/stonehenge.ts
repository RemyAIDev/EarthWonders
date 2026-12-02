import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, stone } from "./_shared";

/**
 * 巨石阵（Stonehenge）
 * 英国威尔特郡索尔兹伯里平原新石器时代巨石天文环阵：
 * 外围环形土堤与壕沟（Henge）、30 柱萨森巨石外环与弧形过梁、
 * 威尔士蓝砂岩内环、中央 5 座巨型三石塔马蹄阵（Trilithons）、
 * 祭坛石以及精准指向夏至日出方位（东北 ~50°）的踵石（Heel Stone）。
 */
export function createStonehenge(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const turfMat = stone(0x526b42, 0.96, 0.01);
  const ditchMat = stone(0x6e7358, 0.96, 0.01);
  const sarsenMat = stone(0x9a988e, 0.93, 0.03);
  const sarsenDark = stone(0x7c7a70, 0.94, 0.03);
  const bluestoneMat = stone(0x5c6870, 0.9, 0.05);

  // 1. 索尔兹伯里平原微隆草丘 + 环形土堤与壕沟
  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(52, 56, 1.2, 48), turfMat);
  baseDisc.position.y = 0.2;
  root.add(baseDisc);

  const bankRing = new THREE.Mesh(new THREE.TorusGeometry(46, 2.2, 8, 56), ditchMat);
  bankRing.rotation.x = Math.PI / 2;
  bankRing.scale.set(1, 1, 0.35);
  bankRing.position.y = 0.85;
  root.add(bankRing);

  // 2. 外圈萨森巨石环（半径 16.5m，共 30 个柱位，保留真实风化缺口与连续过梁段）
  const outerR = 16.5;
  const totalSlots = 30;
  // 真实巨石阵东北侧保存最完整，西南侧部分缺失/倒塌
  const standingSlots = new Set<number>([
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 16, 18, 21, 22, 24, 26, 27, 28, 29,
  ]);
  const lintelSpans = new Set<number>([0, 1, 2, 3, 4, 5, 26, 27, 28, 29]);

  const slotAngle = (idx: number) => (idx / totalSlots) * Math.PI * 2;

  for (let i = 0; i < totalSlots; i++) {
    const a = slotAngle(i);
    const x = Math.sin(a) * outerR;
    const z = -Math.cos(a) * outerR;
    if (standingSlots.has(i)) {
      const h = 4.1 + ((i * 7) % 5) * 0.08;
      const upright = new THREE.Mesh(new THREE.BoxGeometry(2.1, h, 1.15), i % 3 === 0 ? sarsenDark : sarsenMat);
      upright.position.set(x, 0.8 + h / 2, z);
      upright.rotation.y = -a;
      upright.rotation.z = ((i % 3) - 1) * 0.025;
      root.add(upright);
    } else if (i === 12 || i === 19 || i === 23) {
      // 倒塌半埋的风化巨石
      const fallen = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.95, 3.8), sarsenDark);
      fallen.position.set(x * 1.05, 1.1, z * 1.05);
      fallen.rotation.y = -a + 0.35;
      root.add(fallen);
    }

    if (lintelSpans.has(i)) {
      const aMid = (slotAngle(i) + slotAngle((i + 1) % totalSlots)) / 2;
      const lx = Math.sin(aMid) * outerR;
      const lz = -Math.cos(aMid) * outerR;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.85, 1.25), sarsenMat);
      lintel.position.set(lx, 5.45, lz);
      lintel.rotation.y = -aMid;
      root.add(lintel);
    }
  }

  // 3. 内圈威尔士蓝砂岩环（半径 12.2m）
  for (let i = 0; i < 24; i++) {
    if (i % 5 === 2) continue;
    const a = (i / 24) * Math.PI * 2 + 0.08;
    const h = 1.9 + (i % 3) * 0.28;
    const bs = new THREE.Mesh(new THREE.BoxGeometry(0.95, h, 0.72), bluestoneMat);
    bs.position.set(Math.sin(a) * 12.2, 0.8 + h / 2, -Math.cos(a) * 12.2);
    bs.rotation.y = -a;
    root.add(bs);
  }

  // 4. 中央 5 座巨型三石塔马蹄阵（开口朝东北夏至日出方位 ~50°）
  const solsticeAz = (50 * Math.PI) / 180;
  const trilithonAngles = [-2.25, -1.5, 0, 1.5, 2.25]; // 相对西南顶点
  const trilithonHeights = [6.0, 6.5, 7.3, 6.5, 6.0];
  const trilithonIntact = [true, true, false, true, false];

  trilithonAngles.forEach((relA, idx) => {
    const a = solsticeAz + Math.PI + relA * 0.52;
    const r = 7.4;
    const h = trilithonHeights[idx];
    const cx = Math.sin(a) * r;
    const cz = -Math.cos(a) * r;
    const g = new THREE.Group();

    const leftU = new THREE.Mesh(new THREE.BoxGeometry(2.15, h, 1.35), sarsenMat);
    leftU.position.set(-1.35, h / 2, 0);
    g.add(leftU);

    if (trilithonIntact[idx] || idx === 2) {
      const rightU = new THREE.Mesh(new THREE.BoxGeometry(2.15, idx === 2 ? h * 0.72 : h, 1.35), sarsenDark);
      rightU.position.set(1.35, (idx === 2 ? h * 0.72 : h) / 2, 0);
      if (idx === 2) rightU.rotation.z = -0.18;
      g.add(rightU);
    }

    if (trilithonIntact[idx]) {
      const topL = new THREE.Mesh(new THREE.BoxGeometry(4.9, 1.15, 1.45), sarsenMat);
      topL.position.set(0, h + 0.55, 0);
      g.add(topL);
    } else {
      const fallenL = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.0, 1.35), sarsenDark);
      fallenL.position.set(0.4, 0.5, 2.4);
      fallenL.rotation.y = 0.25;
      g.add(fallenL);
    }

    g.position.set(cx, 0.8, cz);
    g.rotation.y = -a;
    root.add(g);
  });

  // 中央祭坛石（Altar Stone）
  const altar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.65, 1.15), bluestoneMat);
  altar.position.set(-1.2, 1.0, 1.0);
  altar.rotation.y = -solsticeAz;
  root.add(altar);

  // 5. 东北大道与夏至日出踵石（Heel Stone，距圆心 38m，精确对齐夏至轴线）
  const heelR = 38;
  const hx = Math.sin(solsticeAz) * heelR;
  const hz = -Math.cos(solsticeAz) * heelR;
  const heel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.9, 2.2), sarsenMat);
  heel.position.set(hx, 3.0, hz);
  heel.rotation.y = -solsticeAz;
  heel.rotation.x = 0.22; // 真实向内微倾约 24°
  root.add(heel);

  // 夜间柔和考古暖地灯（勾勒三石塔剪影而不破坏夜空）
  const nightLamp = new THREE.PointLight(0xffd28a, 0, 65, 1.7);
  nightLamp.position.set(0, 4.5, 0);
  root.add(nightLamp);

  const axisMarkerMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.4,
  });
  box(root, axisMarkerMat, 0.55, 0.2, 14, Math.sin(solsticeAz) * 26, 0.85, -Math.cos(solsticeAz) * 26).rotation.y = -solsticeAz;

  root.userData.setNightMode = (isNight: boolean) => {
    nightLamp.intensity = isNight ? 1.8 : 0.0;
    axisMarkerMat.emissiveIntensity = isNight ? 0.9 : 0.0;
    sarsenMat.emissive.setHex(isNight ? 0x1e293b : 0x000000);
    sarsenMat.emissiveIntensity = isNight ? 0.14 : 0.0;
  };

  return root;
}
