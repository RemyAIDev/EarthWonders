import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 程序化生成 ALMA 12m 高精度抛物面铝板分瓣贴图（径向接缝 + 同心环缝）
 */
function makeDishPanelTexture(): THREE.CanvasTexture {
  const sz = 256;
  const c = document.createElement("canvas");
  c.width = sz;
  c.height = sz;
  const g = c.getContext("2d")!;

  g.fillStyle = "#f4f7fb";
  g.fillRect(0, 0, sz, sz);

  g.strokeStyle = "rgba(100, 116, 139, 0.35)";
  g.lineWidth = 1.5;
  // 同心反射板环缝（V 方向）
  for (let y = 32; y < sz; y += 44) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(sz, y);
    g.stroke();
  }
  // 径向分瓣接缝（U 方向）
  for (let x = 0; x < sz; x += 16) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, sz);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * ALMA 射电望远镜阵（Atacama Large Millimeter/submillimeter Array）
 * 智利海拔 5,000 米查南托高原上的 66 面白色高精度抛物面天线阵（InstancedMesh 极省性能）：
 * - 每面天线配备混凝土基座、俯仰叉臂（Yoke Arms）、分瓣抛物面反射锅、副反射面四脚支架（Quadrupod）与顶部副面罩
 * - AOS 相关器技术大楼（带立面窗带、屋顶制冷散热设备与入口雨棚）
 */
export function createAlmaObservatory(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const desertMat = stone(0xb67b54, 0.95, 0.02);
  const gravelMat = stone(0x8d674d, 0.96, 0.02);
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.36,
    metalness: 0.24,
  });
  const dishInnerMat = new THREE.MeshStandardMaterial({
    map: makeDishPanelTexture(),
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.38,
    side: THREE.DoubleSide,
  });
  const techWallMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.62,
    metalness: 0.16,
  });
  const steelDark = stone(0x475569, 0.5, 0.55);

  // 1. 查南托高原红褐荒漠台地与中心作业环道
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(135, 148, 3.0, 36), desertMat);
  plateau.position.set(0, 1.0, 0);
  plateau.userData.skipLines = true;
  root.add(plateau);

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(36, 38, 0.6, 32), gravelMat);
  pad.position.set(0, 2.4, 0);
  pad.userData.skipLines = true;
  root.add(pad);

  // 2. AOS 技术大楼（世界海拔最高的超级相关器机房，带窗带、设备间与屋顶制冷散热机组）
  const techWinMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0xffd27d,
    emissiveIntensity: 0.0,
    roughness: 0.22,
    metalness: 0.45,
  });
  box(root, techWallMat, 30, 11.5, 19, -78, 2.5, -52);
  box(root, steelDark, 31.2, 0.9, 20.2, -78, 13.8, -52);
  box(root, techWinMat, 25, 2.4, 0.35, -78, 9.2, -42.4);
  box(root, techWinMat, 25, 2.4, 0.35, -78, 5.2, -42.4);
  // 屋顶 HVAC 制冷散热机组与通讯锅
  for (let h = 0; h < 3; h++) {
    box(root, steelDark, 4.2, 2.2, 3.2, -86 + h * 7.5, 14.7, -54);
  }
  cyl(root, whiteMat, 1.2, 1.2, 3.6, -66, 14.7, -48, 10);

  // 3. 66 面高精度射电望远镜天线：真实射电干涉阵采用非规则伪随机基线分布（避免规则排列产生旁瓣伪影）
  // - 中央偏密集的 ACA 紧凑阵（12 面 7m + 4 面 12m，自然错落而非同心圆）
  // - 外围 50 面 12m 主阵按最小安全间距（泊松盘式非规则散点）散布于查南托高原，并自动避开 AOS 技术大楼
  const antennas: Array<{ x: number; z: number; scale: number; yaw: number }> = [];
  let seed = 314159;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const canPlace = (x: number, z: number, minGap: number) => {
    // 避开西北侧 AOS 相关器技术大楼（x: -78, z: -52）
    if (x > -104 && x < -52 && z > -72 && z < -30) return false;
    for (const a of antennas) {
      if (Math.hypot(a.x - x, a.z - z) < minGap) return false;
    }
    return true;
  };

  // (a) ACA 紧凑核心区（16 面：12 面 7m + 4 面 12m，非规则散落于半径 32m 内）
  for (let attempt = 0; attempt < 2000 && antennas.length < 16; attempt++) {
    const r = Math.sqrt(rand()) * 32;
    const ang = rand() * Math.PI * 2;
    const x = Math.cos(ang) * r + 4;
    const z = Math.sin(ang) * r + 2;
    const isSmall = antennas.length < 12;
    if (canPlace(x, z, isSmall ? 11.5 : 14.5)) {
      antennas.push({ x, z, scale: isSmall ? 0.72 : 1.0, yaw: 0.42 });
    }
  }

  // (b) 12m 主阵（50 面：按非规则高原基线散布于半径 28m ~ 124m，彻底告别人工螺旋/风车感）
  for (let attempt = 0; attempt < 6000 && antennas.length < 66; attempt++) {
    // 偏向中近区略密、外缘渐疏的自然干涉阵密度分布
    const r = 28 + Math.pow(rand(), 0.78) * 96;
    const ang = rand() * Math.PI * 2;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (canPlace(x, z, 16.5)) {
      antennas.push({ x, z, scale: 1.0, yaw: 0.42 });
    }
  }

  const count = antennas.length;
  // (a) 混凝土圆柱基座
  const baseGeo = new THREE.CylinderGeometry(1.75, 2.35, 5.0, 12);
  // (b) 标志性左右双叉臂俯仰支架（Yoke Arms）
  const yokeGeo = new THREE.BoxGeometry(5.2, 3.4, 1.3);
  // (c) 12m 高精度分瓣抛物面反射锅
  const dishPts = [
    new THREE.Vector2(0.15, 0),
    new THREE.Vector2(2.1, 0.32),
    new THREE.Vector2(4.2, 1.25),
    new THREE.Vector2(6.0, 2.75),
  ];
  const dishGeo = new THREE.LatheGeometry(dishPts, 20);
  // (d) 副反射面四脚支架（Quadrupod：4 根斜向细支杆合入顶部副面罩）
  const strutGeo = new THREE.CylinderGeometry(0.12, 0.16, 4.6, 5);
  const subRefGeo = new THREE.CylinderGeometry(0.68, 0.42, 0.55, 10);
  const beaconGeo = new THREE.SphereGeometry(0.42, 6, 5);

  const baseInst = new THREE.InstancedMesh(baseGeo, whiteMat, count);
  const yokeInst = new THREE.InstancedMesh(yokeGeo, whiteMat, count);
  const dishInst = new THREE.InstancedMesh(dishGeo, dishInnerMat, count);
  dishInst.userData.keepUv = true;
  const strutInst = new THREE.InstancedMesh(strutGeo, steelDark, count * 4);
  const subRefInst = new THREE.InstancedMesh(subRefGeo, whiteMat, count);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2d20,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  const beaconInst = new THREE.InstancedMesh(beaconGeo, beaconMat, count);

  const dummy = new THREE.Object3D();
  const dishParent = new THREE.Object3D();
  const childDummy = new THREE.Object3D();
  const tilt = 0.56;

  antennas.forEach((ant, i) => {
    const s = ant.scale;
    // 基座
    dummy.position.set(ant.x, 2.5 + 2.5 * s, ant.z);
    dummy.rotation.set(0, ant.yaw, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    baseInst.setMatrixAt(i, dummy.matrix);

    // 俯仰叉臂（Yoke）
    dummy.position.set(ant.x, 2.5 + 5.8 * s, ant.z);
    dummy.rotation.set(0, ant.yaw, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    yokeInst.setMatrixAt(i, dummy.matrix);

    // 抛物面反射锅共同局部坐标系
    dishParent.position.set(ant.x, 2.5 + 6.9 * s, ant.z);
    dishParent.rotation.set(tilt, ant.yaw, 0);
    dishParent.scale.set(s, s, s);
    dishParent.updateMatrix();
    dishInst.setMatrixAt(i, dishParent.matrix);

    // 4 根四脚支架（Quadrupod Struts）
    for (let k = 0; k < 4; k++) {
      const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
      childDummy.position.set(Math.cos(ka) * 2.15, 2.85, Math.sin(ka) * 2.15);
      childDummy.rotation.set(Math.sin(ka) * 0.44, 0, -Math.cos(ka) * 0.44);
      childDummy.scale.set(1, 1, 1);
      childDummy.updateMatrix();
      dummy.matrix.multiplyMatrices(dishParent.matrix, childDummy.matrix);
      strutInst.setMatrixAt(i * 4 + k, dummy.matrix);
    }

    // 副反射面罩
    childDummy.position.set(0, 4.9, 0);
    childDummy.rotation.set(0, 0, 0);
    childDummy.scale.set(1, 1, 1);
    childDummy.updateMatrix();
    dummy.matrix.multiplyMatrices(dishParent.matrix, childDummy.matrix);
    subRefInst.setMatrixAt(i, dummy.matrix);

    // 顶部夜间安全灯
    childDummy.position.set(0, 5.4, 0);
    childDummy.updateMatrix();
    dummy.matrix.multiplyMatrices(dishParent.matrix, childDummy.matrix);
    beaconInst.setMatrixAt(i, dummy.matrix);
  });

  baseInst.instanceMatrix.needsUpdate = true;
  yokeInst.instanceMatrix.needsUpdate = true;
  dishInst.instanceMatrix.needsUpdate = true;
  strutInst.instanceMatrix.needsUpdate = true;
  subRefInst.instanceMatrix.needsUpdate = true;
  beaconInst.instanceMatrix.needsUpdate = true;

  root.add(baseInst, yokeInst, dishInst, strutInst, subRefInst, beaconInst);

  root.userData.setNightMode = (isNight: boolean) => {
    techWinMat.emissiveIntensity = isNight ? 2.4 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 3.0 : 0.25;
  };

  return root;
}
