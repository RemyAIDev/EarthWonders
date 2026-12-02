import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, stone } from "./_shared";

/**
 * ALMA 射电望远镜阵（Atacama Large Millimeter/submillimeter Array）
 * 智利海拔 5,000 米查南托高原上的 66 面白色高精度抛物面天线阵（InstancedMesh 极省性能）
 * + AOS 相关器技术中心大楼，与贵州 FAST 南北呼应。
 */
export function createAlmaObservatory(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const desertMat = stone(0xa86f4c, 0.96, 0.02);
  const gravelMat = stone(0x8c5b3e, 0.95, 0.02);
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.36,
    metalness: 0.28,
  });
  const dishInnerMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.24,
    metalness: 0.55,
    side: THREE.DoubleSide,
  });
  const techWallMat = new THREE.MeshStandardMaterial({
    color: 0xdbe3ec,
    roughness: 0.48,
    metalness: 0.35,
  });
  const techRoofMat = stone(0x475569, 0.72, 0.25);

  // 1. 查南托高原红褐荒漠台地
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(135, 148, 3.0, 36), desertMat);
  plateau.position.y = 0.0;
  root.add(plateau);

  // 中心混凝土环形作业区
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(36, 38, 0.6, 32), gravelMat);
  pad.position.y = 1.6;
  root.add(pad);

  // 2. AOS 技术大楼（世界海拔最高的超级相关器机房）
  box(root, techWallMat, 30, 8.5, 18, -58, 1.5, -42);
  box(root, techRoofMat, 31, 1.2, 19, -58, 10.0, -42);
  const techWinMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.05,
    roughness: 0.2,
    metalness: 0.6,
  });
  box(root, techWinMat, 22, 2.2, 0.5, -58, 5.2, -32.8);

  // 3. 66 面高精度射电望远镜天线（ACA 紧凑核心 16 面 + 12m 主阵螺旋臂 50 面）
  const antennaCoords: Array<{ x: number; z: number; scale: number }> = [];
  // 紧凑核心 16 面 (7m / 12m ACA)
  for (let i = 0; i < 16; i++) {
    const ringIdx = i < 6 ? 0 : 1;
    const count = ringIdx === 0 ? 6 : 10;
    const localIdx = ringIdx === 0 ? i : i - 6;
    const r = ringIdx === 0 ? 14 : 26;
    const a = (localIdx / count) * Math.PI * 2 + ringIdx * 0.32;
    antennaCoords.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, scale: ringIdx === 0 ? 0.72 : 0.92 });
  }
  // 50 面 12m 主阵（按真实 5 条干涉螺旋臂展开）
  for (let i = 0; i < 50; i++) {
    const arm = i % 5;
    const step = Math.floor(i / 5);
    const r = 38 + step * 8.6;
    const a = (arm / 5) * Math.PI * 2 + step * 0.24;
    antennaCoords.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, scale: 1.0 });
  }

  const count = antennaCoords.length; // 66
  const baseGeo = new THREE.CylinderGeometry(1.7, 2.2, 5.2, 10);
  const dishPts = [
    new THREE.Vector2(0.1, 0),
    new THREE.Vector2(2.2, 0.35),
    new THREE.Vector2(4.4, 1.35),
    new THREE.Vector2(6.0, 2.75),
  ];
  const dishGeo = new THREE.LatheGeometry(dishPts, 18);
  const feedGeo = new THREE.CylinderGeometry(0.18, 0.45, 3.6, 6);
  const beaconGeo = new THREE.SphereGeometry(0.42, 6, 5);

  const baseInst = new THREE.InstancedMesh(baseGeo, whiteMat, count);
  const dishInst = new THREE.InstancedMesh(dishGeo, dishInnerMat, count);
  const feedInst = new THREE.InstancedMesh(feedGeo, whiteMat, count);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff453a,
    emissive: 0xff3b30,
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  const beaconInst = new THREE.InstancedMesh(beaconGeo, beaconMat, count);

  const dummy = new THREE.Object3D();
  const tiltX = -0.52; // 同步仰角约 60° 指向深空天顶
  const yawY = 0.65;

  antennaCoords.forEach((a, idx) => {
    const s = a.scale;
    // 基座
    dummy.position.set(a.x, 1.5 + 2.6 * s, a.z);
    dummy.rotation.set(0, yawY, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    baseInst.setMatrixAt(idx, dummy.matrix);

    // 抛物面反射锅
    dummy.position.set(a.x, 1.5 + 5.6 * s, a.z);
    dummy.rotation.set(tiltX, yawY, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    dishInst.setMatrixAt(idx, dummy.matrix);

    // 副反射面支撑杆
    dummy.position.set(a.x, 1.5 + 7.2 * s, a.z);
    dummy.rotation.set(tiltX, yawY, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    feedInst.setMatrixAt(idx, dummy.matrix);

    // 天线顶部红色夜间安全灯
    dummy.position.set(a.x, 1.5 + 9.2 * s, a.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    beaconInst.setMatrixAt(idx, dummy.matrix);
  });

  baseInst.instanceMatrix.needsUpdate = true;
  dishInst.instanceMatrix.needsUpdate = true;
  feedInst.instanceMatrix.needsUpdate = true;
  beaconInst.instanceMatrix.needsUpdate = true;
  root.add(baseInst, dishInst, feedInst, beaconInst);

  root.userData.setNightMode = (isNight: boolean) => {
    beaconMat.emissiveIntensity = isNight ? 2.2 : 0.2;
    techWinMat.emissiveIntensity = isNight ? 1.45 : 0.05;
    dishInnerMat.emissive.setHex(isNight ? 0x0f172a : 0x000000);
    dishInnerMat.emissiveIntensity = isNight ? 0.16 : 0.0;
  };

  return root;
}
