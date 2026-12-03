import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 辅助函数：构建真正的镂空钢桁架塔节（4 根角柱 + 每层水平圈梁 + 交叉斜腹杆）
 */
function addLatticeTower(
  parent: THREE.Object3D,
  mat: THREE.Material,
  w: number,
  d: number,
  height: number,
  tiers: number,
  x: number,
  y: number,
  z: number,
  strutR = 0.24,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const hw = w / 2;
  const hd = d / 2;
  const tierH = height / tiers;

  // 4 根贯通主立柱
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(g, mat, strutR * 1.35, strutR * 1.45, height, sx * hw, 0, sz * hd, 6);
    }
  }

  // 每层水平圈梁与 X 形交叉斜腹杆
  for (let t = 0; t < tiers; t++) {
    const ty = t * tierH;
    // 水平横梁
    box(g, mat, w, strutR * 1.5, strutR * 1.5, 0, ty + tierH - strutR, -hd);
    box(g, mat, w, strutR * 1.5, strutR * 1.5, 0, ty + tierH - strutR, hd);
    box(g, mat, strutR * 1.5, strutR * 1.5, d, -hw, ty + tierH - strutR, 0);
    box(g, mat, strutR * 1.5, strutR * 1.5, d, hw, ty + tierH - strutR, 0);

    // 前后两面斜腹杆
    const diagW = Math.hypot(w, tierH);
    const angW = Math.atan2(tierH, w);
    for (const sz of [-1, 1]) {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(diagW, strutR * 1.1, strutR * 1.1), mat);
      b1.position.set(0, ty + tierH * 0.5, sz * hd);
      b1.rotation.z = t % 2 === 0 ? angW : -angW;
      g.add(b1);
    }
    // 左右两面斜腹杆
    const diagD = Math.hypot(d, tierH);
    const angD = Math.atan2(tierH, d);
    for (const sx of [-1, 1]) {
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(strutR * 1.1, strutR * 1.1, diagD), mat);
      b2.position.set(sx * hw, ty + tierH * 0.5, 0);
      b2.rotation.x = t % 2 === 0 ? angD : -angD;
      g.add(b2);
    }
  }

  parent.add(g);
  return g;
}

/**
 * 肯尼迪航天中心 39A 发射台（Kennedy Space Center LC-39A）
 * - 八边形高架混凝土发射台、中央深导流槽与耐火火焰导流楔
 * - 真正镂空钢桁架结构的固定勤务塔（FSS）+ 现代黑色抗烧蚀包覆核心 + 白色宇航员登机廊桥与白室（White Room）
 * - 镂空钢桁架起竖转运架（TE / Strongback）+ 70 米三芯重型猎鹰火箭（含折叠着陆腿、顶段栅格翼、梅林发动机喷口群与整流罩/龙飞船）
 * - 4 座百米级镂空避雷铁塔、液氧/液氢球形低温储罐、输送管廊与降噪喷淋水塔
 * - 夜间发射场高功率探照灯与火箭箭体高亮打光
 */
export function createLaunchComplex39A(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const concreteMat = stone(0x9ca3af, 0.9, 0.05);
  const concreteDark = stone(0x4b5563, 0.92, 0.05);
  const fssDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e242e,
    roughness: 0.52,
    metalness: 0.45,
  });
  const trussSteelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.48,
    metalness: 0.65,
  });
  const rocketWhite = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.34,
    metalness: 0.14,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const rocketBlack = new THREE.MeshStandardMaterial({
    color: 0x181c22,
    roughness: 0.55,
    metalness: 0.45,
  });
  const tankWhite = new THREE.MeshStandardMaterial({
    color: 0xe8edf3,
    roughness: 0.42,
    metalness: 0.28,
  });
  const pipeMat = stone(0xcbd5e1, 0.45, 0.55);

  // 1. 高架八边形发射台混凝土台座、中央深导流槽、火焰导流楔与履带车斜坡道
  cyl(root, concreteMat, 48, 60, 12, 0, 0, 0, 8);
  const padY = 12;
  // 中央深导流槽与耐火火焰导流楔（Flame Deflector）
  box(root, concreteDark, 18, 8.5, 90, 0, 4.2, 0);
  box(root, stone(0x334155, 0.9, 0.1), 16, 4.5, 16, 0, 4.2, 0);
  // 两侧发射台混凝土护墙
  box(root, concreteMat, 4.0, 2.2, 54, -12, padY, 0);
  box(root, concreteMat, 4.0, 2.2, 54, 12, padY, 0);

  // 西侧履带运输车斜坡道（Crawlerway Ramp）
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(46, 4.2, 24), concreteMat);
  ramp.position.set(-64, 5.2, 0);
  ramp.rotation.z = 0.22;
  root.add(ramp);

  // 2. 固定勤务塔（FSS，约 88m 高：外露钢桁架骨架 + 现代深黑抗烧蚀包覆核心 + 11 层作业平台）
  const fssX = -22;
  const fssZ = -18;
  // 内核抗烧蚀深黑竖井
  box(root, fssDarkMat, 10.5, 84, 10.5, fssX, padY, fssZ);
  // 外围全高度镂空钢桁架塔架
  addLatticeTower(root, trussSteelMat, 14.5, 14.5, 84, 10, fssX, padY, fssZ, 0.34);
  for (let lv = 0; lv < 11; lv++) {
    box(root, concreteDark, 15.6, 0.65, 15.6, fssX, padY + 6 + lv * 7.6, fssZ);
  }
  // 塔顶避雷针与吊臂
  cyl(root, trussSteelMat, 0.16, 0.65, 22, fssX, padY + 84, fssZ, 8);
  box(root, trussSteelMat, 12, 1.2, 1.2, fssX + 6, padY + 82, fssZ);

  // 白色宇航员登机廊桥（Crew Access Arm）+ 末端洁净白室（White Room）
  const armMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.36,
    metalness: 0.25,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.0,
  });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(27, 3.0, 3.6), armMat);
  arm.position.set(-11, padY + 56, -9);
  arm.rotation.y = -Math.atan2(18, 22);
  root.add(arm);
  box(root, armMat, 4.2, 4.0, 4.2, -1.2, padY + 54.5, -1.2);

  // 3. 镂空起竖转运架（TE / Strongback）+ 70m 三芯重型猎鹰火箭（Falcon Heavy）
  addLatticeTower(root, trussSteelMat, 5.2, 4.6, 66, 9, 0, padY, -9.8, 0.22);
  // 顶部回缩抓臂（Cradle Arms）
  box(root, trussSteelMat, 8.2, 1.4, 6.2, 0, padY + 58, -5.5);

  const coreXs = [-4.5, 0, 4.5];
  for (const cx of coreXs) {
    // 9 台梅林发动机喷口群
    for (const [ex, ez] of [[0, 0], [-1.1, 0], [1.1, 0], [0, -1.1], [0, 1.1]]) {
      cyl(root, rocketBlack, 0.32, 0.52, 1.8, cx + ex, padY - 0.2, ez, 8);
    }
    // 黑色八角底段与 4 片折叠碳纤维着陆腿
    cyl(root, rocketBlack, 2.0, 2.15, 7.2, cx, padY + 1.4, 0, 16);
    for (let lg = 0; lg < 4; lg++) {
      const a = (lg / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 1.35), rocketBlack);
      leg.position.set(cx + Math.cos(a) * 2.1, padY + 5.2, Math.sin(a) * 2.1);
      leg.rotation.y = -a;
      root.add(leg);
    }
    // 白色一子级推进剂贮箱
    cyl(root, rocketWhite, 1.98, 1.98, 39.5, cx, padY + 8.6, 0, 18);
    // 顶部 4 片钛合金栅格翼（Grid Fins）
    for (let gf = 0; gf < 4; gf++) {
      const a = (gf / 4) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 0.25), rocketBlack);
      fin.position.set(cx + Math.cos(a) * 2.4, padY + 46.5, Math.sin(a) * 2.4);
      fin.rotation.y = -a + Math.PI / 2;
      root.add(fin);
    }
    if (cx !== 0) {
      // 助推器空气动力鼻锥与芯级连接支杆
      const nose = new THREE.Mesh(new THREE.ConeGeometry(2.05, 6.6, 16), rocketWhite);
      nose.position.set(cx, padY + 51.4, 0);
      root.add(nose);
      box(root, rocketBlack, 2.4, 0.65, 0.65, cx * 0.5, padY + 44, 0);
      box(root, rocketBlack, 2.4, 0.65, 0.65, cx * 0.5, padY + 12, 0);
    }
  }
  // 芯级黑色级间段 + 二子级 + 载人龙飞船整流罩（总高至 padY + 72m）
  cyl(root, rocketBlack, 2.02, 2.02, 4.6, 0, padY + 48.1, 0, 18);
  cyl(root, rocketWhite, 2.02, 2.02, 12.2, 0, padY + 52.7, 0, 18);
  cyl(root, rocketWhite, 2.55, 2.05, 3.2, 0, padY + 64.9, 0, 18);
  const capsule = new THREE.Mesh(new THREE.ConeGeometry(2.55, 7.6, 18), rocketWhite);
  capsule.position.set(0, padY + 71.9, 0);
  root.add(capsule);

  // 4. 4 座百米级镂空避雷铁塔（四角分布）+ 顶部红灯
  const lightningCoords: Array<[number, number]> = [
    [-58, -58], [58, -58], [-58, 58], [58, 58],
  ];
  const beaconMats: THREE.MeshStandardMaterial[] = [];
  for (const [lx, lz] of lightningCoords) {
    addLatticeTower(root, trussSteelMat, 5.2, 5.2, 92, 10, lx, 0, lz, 0.18);
    cyl(root, trussSteelMat, 0.14, 0.45, 24, lx, 92, lz, 6);
    const bm = new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2d20,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    beaconMats.push(bm);
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), bm);
    b.position.set(lx, 116.5, lz);
    root.add(b);
  }

  // 5. 液氧（LOX）与液氢（LH2）球形低温推进剂储罐 + 输送管廊 + 降噪水塔
  const tanks: Array<[number, number, number]> = [
    [68, -32, 9.6],
    [68, 32, 9.6],
    [-64, 40, 7.2],
  ];
  for (const [tx, tz, r] of tanks) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), tankWhite);
    sp.position.set(tx, r + 3.5, tz);
    root.add(sp);
    for (let leg = 0; leg < 6; leg++) {
      const a = (leg / 6) * Math.PI * 2;
      cyl(root, trussSteelMat, 0.35, 0.42, r + 3.5, tx + Math.cos(a) * (r * 0.78), 0, tz + Math.sin(a) * (r * 0.78), 6);
    }
  }
  // 地面低温推进剂输送管廊
  box(root, pipeMat, 28, 1.4, 2.2, 48, 2.2, -26);
  box(root, pipeMat, 28, 1.4, 2.2, 48, 2.2, 26);

  // 30 万加仑降噪喷淋水塔
  cyl(root, trussSteelMat, 2.1, 2.7, 56, 36, padY, -34, 12);
  const waterBulb = new THREE.Mesh(new THREE.SphereGeometry(7.6, 18, 14), tankWhite);
  waterBulb.scale.set(1.0, 0.85, 1.0);
  waterBulb.position.set(36, padY + 60, -34);
  root.add(waterBulb);

  // 6. 夜间发射场高功率探照灯
  const padSpot = new THREE.PointLight(0xfff1d6, 0, 230, 1.35);
  padSpot.position.set(18, padY + 46, 26);
  const padSpot2 = new THREE.PointLight(0x93c5fd, 0, 180, 1.45);
  padSpot2.position.set(-28, padY + 34, 24);
  root.add(padSpot, padSpot2);

  root.userData.setNightMode = (isNight: boolean) => {
    padSpot.intensity = isNight ? 1456 : 0.0;
    padSpot2.intensity = isNight ? 624 : 0.0;
    armMat.emissiveIntensity = isNight ? 1.5 : 0.0;
    rocketWhite.emissive.setHex(isNight ? 0x383226 : 0x000000);
    rocketWhite.emissiveIntensity = isNight ? 0.35 : 0.0;
    for (const bm of beaconMats) {
      bm.emissiveIntensity = isNight ? 3.2 : 0.4;
    }
  };

  return root;
}
