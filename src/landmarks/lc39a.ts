import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 肯尼迪航天中心 39A 发射台（Kennedy Space Center LC-39A）
 * 阿波罗 11 号登月、航天飞机与现代重型猎鹰/载人龙飞船的传奇发射阵地：
 * 八边形高架混凝土发射台基座、中央深导流槽、黑色包覆固定勤务塔（FSS）与白色宇航员登机臂、
 * 矗立待发的 70 米级三芯重型运载火箭、4 座百米避雷铁塔以及液氧/液氢球形低温储罐。
 */
export function createLaunchComplex39A(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const concreteMat = stone(0xb4b2aa, 0.9, 0.04);
  const trenchMat = stone(0x47494d, 0.92, 0.06);
  const fssDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    roughness: 0.45,
    metalness: 0.65,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.38,
    metalness: 0.72,
  });
  const rocketWhite = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.22,
  });
  const rocketBlack = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.42,
    metalness: 0.45,
  });
  const tankWhite = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.36,
    metalness: 0.3,
  });

  // 1. 高架八边形发射台混凝土台座与履带运输车斜坡道
  cyl(root, concreteMat, 66, 86, 12, 0, 0, 0, 8);
  // 中央导流槽（Flame Trench）
  box(root, trenchMat, 18, 12.6, 86, 0, 0.2, 0);
  // 西侧履带车斜坡道
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(44, 4, 24), concreteMat);
  ramp.position.set(-80, 5.2, 0);
  ramp.rotation.z = 0.22;
  root.add(ramp);

  // 2. 固定勤务塔（FSS，约 88m 高，现代黑色抗烧蚀包覆 + 顶层避雷针）
  const padY = 12;
  box(root, fssDarkMat, 13.5, 86, 13.5, -22, padY, 0);
  // 塔身水平工作平台肋条
  for (let y = 12; y <= 84; y += 12) {
    box(root, steelMat, 14.8, 0.9, 14.8, -22, padY + y, 0);
  }
  cyl(root, steelMat, 0.25, 0.6, 18, -22, padY + 86, 0, 8);

  // 白色宇航员登机廊桥（Crew Access Arm，离发射台约 58m 高）
  const armMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.35,
    metalness: 0.25,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.0,
  });
  box(root, armMat, 21, 3.6, 3.4, -10.5, padY + 56, 0);

  // 3. 矗立待发的 70 米级三芯重型运载火箭（Falcon Heavy 构型 + 发射起竖架 TE）
  // 起竖转运架（Strongback / TE）
  box(root, steelMat, 4.2, 64, 5.2, 7.5, padY, 0);

  // 火箭芯级 + 左右助推器（3 × 3.7m 级芯体，总高 70m）
  const addBooster = (zOffset: number, isCore: boolean) => {
    const h = isCore ? 48 : 44;
    // 黑色着陆腿底座
    cyl(root, rocketBlack, 2.2, 2.5, 7, 0, padY + 1, zOffset, 16);
    // 白色一子级推进剂贮箱
    cyl(root, rocketWhite, 2.15, 2.2, h - 7, 0, padY + 8, zOffset, 16);
    if (!isCore) {
      // 助推器空气动力鼻锥
      const nose = new THREE.Mesh(new THREE.ConeGeometry(2.15, 6.2, 16), rocketWhite);
      nose.position.set(0, padY + h + 4.1, zOffset);
      root.add(nose);
    }
  };
  addBooster(0, true);
  addBooster(-4.6, false);
  addBooster(4.6, false);

  // 二子级与级间段 + 载人龙飞船/整流罩（总高至 padY + 72m）
  cyl(root, rocketBlack, 2.15, 2.15, 5.5, 0, padY + 49, 0, 16);
  cyl(root, rocketWhite, 2.15, 2.15, 11.0, 0, padY + 54.5, 0, 16);
  const capsule = new THREE.Mesh(new THREE.ConeGeometry(2.2, 7.5, 16), rocketWhite);
  capsule.position.set(0, padY + 69.2, 0);
  root.add(capsule);

  // 4. 4 座百米级外围避雷铁塔（四角分布）+ 顶部航空警示灯
  const beaconMats: THREE.MeshStandardMaterial[] = [];
  const towerCorners: Array<[number, number]> = [
    [-58, -58],
    [58, -58],
    [58, 58],
    [-58, 58],
  ];
  for (const [tx, tz] of towerCorners) {
    cyl(root, steelMat, 0.75, 2.8, 102, tx, 0, tz, 6);
    const bm = new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2211,
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });
    beaconMats.push(bm);
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), bm);
    b.position.set(tx, 103.2, tz);
    b.userData.skipLines = true;
    root.add(b);
  }

  // 5. 液氧（LOX）与液氢（LH2）球形低温推进剂储罐 + 降噪水塔
  const addCryoSphere = (x: number, z: number, r: number) => {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), tankWhite);
    sp.position.set(x, r + 4.5, z);
    root.add(sp);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      cyl(root, steelMat, 0.45, 0.55, r + 4.5, x + Math.cos(a) * r * 0.78, 0, z + Math.sin(a) * r * 0.78, 6);
    }
  };
  addCryoSphere(52, -32, 9.5);
  addCryoSphere(-52, 34, 9.5);
  // 发射台降噪喷淋水塔（30 万加仑）
  cyl(root, steelMat, 2.2, 2.6, 56, 36, padY, 26, 12);
  const waterBulb = new THREE.Mesh(new THREE.SphereGeometry(7.2, 16, 12), tankWhite);
  waterBulb.position.set(36, padY + 60, 26);
  root.add(waterBulb);

  // 夜间发射场探照灯打亮洁白箭体
  const padSpot = new THREE.PointLight(0xfff1d6, 0, 210, 1.4);
  padSpot.position.set(22, padY + 42, 26);
  root.add(padSpot);

  root.userData.setNightMode = (isNight: boolean) => {
    padSpot.intensity = isNight ? 2.8 : 0.0;
    rocketWhite.emissive.setHex(isNight ? 0x3b4859 : 0x000000);
    rocketWhite.emissiveIntensity = isNight ? 0.35 : 0.0;
    armMat.emissiveIntensity = isNight ? 1.25 : 0.0;
    for (const bm of beaconMats) {
      bm.emissiveIntensity = isNight ? 2.4 : 0.35;
    }
  };

  return root;
}
