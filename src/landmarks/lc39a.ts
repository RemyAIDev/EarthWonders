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

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(g, mat, strutR * 1.35, strutR * 1.45, height, sx * hw, 0, sz * hd, 6);
    }
  }

  for (let t = 0; t < tiers; t++) {
    const ty = t * tierH;
    box(g, mat, w, strutR * 1.5, strutR * 1.5, 0, ty + tierH - strutR, -hd);
    box(g, mat, w, strutR * 1.5, strutR * 1.5, 0, ty + tierH - strutR, hd);
    box(g, mat, strutR * 1.5, strutR * 1.5, d, -hw, ty + tierH - strutR, 0);
    box(g, mat, strutR * 1.5, strutR * 1.5, d, hw, ty + tierH - strutR, 0);

    const diagW = Math.hypot(w, tierH);
    const angW = Math.atan2(tierH, w);
    for (const sz of [-1, 1]) {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(diagW, strutR * 1.1, strutR * 1.1), mat);
      b1.position.set(0, ty + tierH * 0.5, sz * hd);
      b1.rotation.z = t % 2 === 0 ? angW : -angW;
      g.add(b1);
    }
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
 * - 真实紧凑尺度的高架八边形发射台与中央深导流槽（去除原先 120 m 过大的扁平巨型八角盘）
 * - 灰白色镂空钢桁架固定勤务塔（FSS）+ 浅灰包覆电梯核心 + 白色宇航员登机廊桥与白室（White Room）
 * - 清晰醒目的洁白三芯重型猎鹰火箭（Falcon Heavy：三大并行纯白芯级、黑色折叠着陆腿、栅格翼与整流罩）无遮挡傲立于起竖转运架旁
 * - 4 座百米级灰白镂空避雷铁塔、液氧/液氢球形低温储罐与 30 万加仑降噪喷淋水塔
 */
export function createLaunchComplex39A(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "lc39a";

  const concreteMat = stone(0xb8bec7, 0.86, 0.04);
  const concreteDark = stone(0x525b68, 0.90, 0.05);
  // 灰白色固定勤务塔（FSS）核心与钢桁架（彻底告别发黑铁笼）
  const fssCoreMat = new THREE.MeshStandardMaterial({
    color: 0xbac3ce,
    roughness: 0.52,
    metalness: 0.22,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.12,
  });
  const trussSteelMat = new THREE.MeshStandardMaterial({
    color: 0xdce3ec,
    roughness: 0.42,
    metalness: 0.36,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.14,
  });
  // 纯白高亮重型猎鹰箭体（日间洁白清晰绝不发黑，三芯层次一眼可辨）
  const rocketWhite = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.26,
    metalness: 0.06,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.28,
  });
  const rocketBlack = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    roughness: 0.52,
    metalness: 0.38,
  });
  const tankWhite = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.36,
    metalness: 0.18,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.14,
  });
  const pipeMat = stone(0xd1d8e0, 0.45, 0.45);

  // 1. 紧凑真实尺度的高架八边形发射台混凝土台座（顶半径 26 m、底半径 34 m、高 10 m）与中央深导流槽
  const padY = 10.0;
  cyl(root, concreteMat, 26, 34, padY, 0, 0, 0, 8);
  // 中央深导流槽与耐火火焰导流楔（Flame Trench）
  box(root, concreteDark, 14, 7.2, 54, 0, 3.2, 0);
  box(root, stone(0x3a4350, 0.9, 0.1), 12, 4.0, 14, 0, 3.2, 0);
  // 两侧发射台混凝土护墙
  box(root, concreteMat, 3.2, 2.0, 36, -9.2, padY, 0);
  box(root, concreteMat, 3.2, 2.0, 36, 9.2, padY, 0);

  // 履带运输车斜坡道（紧凑自然衔接地面）
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(28, 3.2, 16), concreteMat);
  ramp.position.set(-40, 4.2, 0);
  ramp.rotation.z = 0.24;
  root.add(ramp);

  // 2. 灰白色固定勤务塔（FSS，约 84 m 高，立于火箭西侧 x = -21, z = -10，绝不遮挡正面三芯火箭）
  const fssX = -21;
  const fssZ = -10;
  box(root, fssCoreMat, 9.2, 82, 9.2, fssX, padY, fssZ);
  addLatticeTower(root, trussSteelMat, 13.5, 13.5, 82, 10, fssX, padY, fssZ, 0.30);
  for (let lv = 0; lv < 10; lv++) {
    box(root, concreteMat, 14.4, 0.55, 14.4, fssX, padY + 6 + lv * 7.8, fssZ);
  }
  // 塔顶避雷针与吊臂
  cyl(root, trussSteelMat, 0.16, 0.58, 20, fssX, padY + 82, fssZ, 8);
  box(root, trussSteelMat, 11, 1.1, 1.1, fssX + 5.5, padY + 80, fssZ);

  // 白色宇航员登机廊桥（Crew Access Arm）+ 末端洁净白室（White Room）
  const armMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.30,
    metalness: 0.18,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.20,
  });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(22, 2.8, 3.2), armMat);
  arm.position.set(-10.5, padY + 56, -5.0);
  arm.rotation.y = -Math.atan2(10, 21);
  root.add(arm);
  box(root, armMat, 4.0, 3.8, 4.0, -1.0, padY + 54.6, -1.0);

  // 3. 灰白镂空起竖转运架（TE / Strongback，位于火箭正后方 z = -8.8）+ 72 m 纯白三芯重型猎鹰火箭（Falcon Heavy）
  addLatticeTower(root, trussSteelMat, 4.6, 4.2, 65, 9, 0, padY, -8.8, 0.20);
  box(root, trussSteelMat, 9.0, 1.3, 5.2, 0, padY + 56, -4.8);

  // 三大并行纯白芯级（间距 5.1 m、单芯直径 4.2 m，正面视角三芯并行轮廓清晰震撼）
  const coreXs = [-5.1, 0, 5.1];
  for (const cx of coreXs) {
    // 梅林发动机喷口群
    for (const [ex, ez] of [[0, 0], [-1.1, 0], [1.1, 0], [0, -1.1], [0, 1.1]]) {
      cyl(root, rocketBlack, 0.34, 0.54, 1.8, cx + ex, padY - 0.2, ez, 8);
    }
    // 黑色底段与 4 片折叠碳纤维着陆腿
    cyl(root, rocketBlack, 2.15, 2.28, 7.2, cx, padY + 1.4, 0, 16);
    for (let lg = 0; lg < 4; lg++) {
      const a = (lg / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.8, 1.35), rocketBlack);
      leg.position.set(cx + Math.cos(a) * 2.22, padY + 5.2, Math.sin(a) * 2.22);
      leg.rotation.y = -a;
      root.add(leg);
    }
    // 纯白一子级推进剂贮箱（高达 40.5 m）
    cyl(root, rocketWhite, 2.12, 2.12, 40.5, cx, padY + 8.6, 0, 20);
    // 顶部 4 片钛合金栅格翼
    for (let gf = 0; gf < 4; gf++) {
      const a = (gf / 4) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.65, 0.28), rocketBlack);
      fin.position.set(cx + Math.cos(a) * 2.55, padY + 47.5, Math.sin(a) * 2.55);
      fin.rotation.y = -a + Math.PI / 2;
      root.add(fin);
    }
    if (cx !== 0) {
      // 助推器纯白流线鼻锥与芯级连接支杆
      const nose = new THREE.Mesh(new THREE.ConeGeometry(2.16, 7.2, 18), rocketWhite);
      nose.position.set(cx, padY + 52.7, 0);
      root.add(nose);
      box(root, rocketBlack, 2.6, 0.65, 0.65, cx * 0.5, padY + 45, 0);
      box(root, rocketBlack, 2.6, 0.65, 0.65, cx * 0.5, padY + 13, 0);
    }
  }
  // 中央芯级黑色级间段 + 二子级 + 纯白整流罩（总高至 padY + 75 m）
  cyl(root, rocketBlack, 2.16, 2.16, 4.6, 0, padY + 49.1, 0, 20);
  cyl(root, rocketWhite, 2.16, 2.16, 12.6, 0, padY + 53.7, 0, 20);
  cyl(root, rocketWhite, 2.75, 2.18, 3.4, 0, padY + 66.3, 0, 20);
  const capsule = new THREE.Mesh(new THREE.ConeGeometry(2.75, 8.2, 20), rocketWhite);
  capsule.position.set(0, padY + 73.8, 0);
  root.add(capsule);

  // 4. 4 座百米级灰白镂空避雷铁塔 + 顶部航空红灯
  const lightningCoords: Array<[number, number]> = [
    [-42, -42], [42, -42], [-42, 42], [42, 42],
  ];
  const beaconMats: THREE.MeshStandardMaterial[] = [];
  for (const [lx, lz] of lightningCoords) {
    addLatticeTower(root, trussSteelMat, 4.4, 4.4, 88, 10, lx, 0, lz, 0.16);
    cyl(root, trussSteelMat, 0.14, 0.42, 22, lx, 88, lz, 6);
    const bm = new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2d20,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    beaconMats.push(bm);
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), bm);
    b.position.set(lx, 110.5, lz);
    root.add(b);
  }

  // 5. 液氧（LOX）/液氢（LH2）球形低温推进剂储罐 + 输送管廊 + 标志性白色降噪水塔
  const tanks: Array<[number, number, number]> = [
    [48, -24, 8.2],
    [48, 24, 8.2],
  ];
  for (const [tx, tz, r] of tanks) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), tankWhite);
    sp.position.set(tx, r + 3.2, tz);
    root.add(sp);
    for (let leg = 0; leg < 6; leg++) {
      const a = (leg / 6) * Math.PI * 2;
      cyl(root, trussSteelMat, 0.32, 0.38, r + 3.2, tx + Math.cos(a) * (r * 0.78), 0, tz + Math.sin(a) * (r * 0.78), 6);
    }
  }
  box(root, pipeMat, 22, 1.2, 1.8, 34, 2.0, -20);
  box(root, pipeMat, 22, 1.2, 1.8, 34, 2.0, 20);

  // 30 万加仑标志性白色降噪喷淋水塔（位于发射台东侧）
  cyl(root, tankWhite, 1.8, 2.3, 52, 28, padY, -24, 12);
  const waterBulb = new THREE.Mesh(new THREE.SphereGeometry(7.0, 18, 14), tankWhite);
  waterBulb.scale.set(1.0, 0.85, 1.0);
  waterBulb.position.set(28, padY + 56, -24);
  root.add(waterBulb);

  // 6. 夜间发射场交叉强白光探照灯（聚焦打亮纯白三芯重型猎鹰箭体，箭体自身零自发光）
  const rocketTarget = new THREE.Object3D();
  rocketTarget.position.set(0, padY + 40, 0);
  root.add(rocketTarget);

  const searchSpotL = new THREE.SpotLight(0xf8fafc, 0, 220, 0.42, 0.45, 1.25);
  searchSpotL.position.set(-34, padY + 8, 34);
  searchSpotL.target = rocketTarget;

  const searchSpotR = new THREE.SpotLight(0xeef6ff, 0, 220, 0.42, 0.45, 1.25);
  searchSpotR.position.set(34, padY + 8, 34);
  searchSpotR.target = rocketTarget;

  // FSS 塔低位暖白工作灯与顶部白/红双航标
  const workLight = new THREE.PointLight(0xffe4b5, 0, 75, 1.7);
  workLight.position.set(-18, padY + 18, 8);
  root.add(searchSpotL, searchSpotR, workLight);

  const fssWhiteBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xf8fafc),
    emissiveIntensity: 0.3,
    roughness: 0.2,
  });
  for (const [fx, fy, fz, isRed] of [
    [-20, padY + 82, 0, true],
    [-20, padY + 62, 6, false],
    [-20, padY + 38, 6, false],
  ] as Array<[number, number, number, boolean]>) {
    const fb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), isRed ? beaconMats[0] : fssWhiteBeaconMat);
    fb.position.set(fx, fy, fz);
    fb.userData.skipLines = true;
    root.add(fb);
  }

  // 交叉探照灯微弱光束视觉引导
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beamsGroup = new THREE.Group();
  beamsGroup.visible = false;
  for (const sx of [-34, 34]) {
    const start = new THREE.Vector3(sx, padY + 8, 34);
    const end = new THREE.Vector3(0, padY + 46, 0);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const bGeo = new THREE.ConeGeometry(8.5, len, 12, 1, true);
    const bMesh = new THREE.Mesh(bGeo, beamMat);
    bMesh.position.copy(start).addScaledVector(dir, 0.5);
    bMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
    bMesh.userData.skipLines = true;
    beamsGroup.add(bMesh);
  }
  root.add(beamsGroup);

  root.userData.setNightMode = (isNight: boolean) => {
    searchSpotL.intensity = isNight ? 2400 : 0.0;
    searchSpotR.intensity = isNight ? 2400 : 0.0;
    workLight.intensity = isNight ? 320 : 0.0;
    beamsGroup.visible = isNight;
    fssCoreMat.emissiveIntensity = isNight ? 0.0 : 0.12;
    trussSteelMat.emissiveIntensity = isNight ? 0.0 : 0.14;
    tankWhite.emissiveIntensity = isNight ? 0.0 : 0.14;
    armMat.emissive.setHex(isNight ? 0x38bdf8 : 0xffffff);
    armMat.emissiveIntensity = isNight ? 0.95 : 0.20;
    // 箭体保持纯白物理材质，由交叉强白探照灯打亮，夜间零自发光
    rocketWhite.emissive.setHex(isNight ? 0x000000 : 0xffffff);
    rocketWhite.emissiveIntensity = isNight ? 0.0 : 0.28;
    fssWhiteBeaconMat.emissiveIntensity = isNight ? 2.6 : 0.3;
    for (const bm of beaconMats) {
      bm.emissiveIntensity = isNight ? 3.2 : 0.4;
    }
  };

  return root;
}
