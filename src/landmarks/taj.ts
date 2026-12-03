import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import {
  type Mat,
  stone,
  gold,
  box,
  cyl,
  onionLathe,
  archSlab,
  chamferPrism,
} from "./_shared";

function iwan(parent: THREE.Object3D, marble: Mat, dark: Mat, yaw: number) {
  const g = new THREE.Group();
  const frame = archSlab(15.2, 24.5, 5.2, 2.6, true);
  const mesh = new THREE.Mesh(frame, marble);
  mesh.position.set(0, 7.8, -27.5);
  g.add(mesh);
  const inner = new THREE.Mesh(archSlab(11.6, 19.2, 1.4, 0.25, true), dark);
  inner.position.set(0, 8.4, -29.6);
  g.add(inner);
  const upper = new THREE.Mesh(archSlab(6.4, 8.5, 1.6, 0.7, true), marble);
  upper.position.set(0, 27.6, -27.7);
  g.add(upper);
  for (const x of [-11.5, 11.5]) {
    const side = new THREE.Mesh(archSlab(5.2, 8.2, 1.8, 0.7, true), marble);
    side.position.set(x, 8.8, -27.3);
    g.add(side);
    const side2 = side.clone();
    side2.position.y = 19.0;
    g.add(side2);
  }
  g.rotation.y = yaw;
  parent.add(g);
}

function minaret(parent: THREE.Object3D, marble: Mat, inlay: Mat, x: number, z: number, baseTopY: number) {
  const g = new THREE.Group();
  cyl(g, marble, 2.15, 2.65, 16.5, 0, 0, 0, 16);
  box(g, inlay, 6.2, 1.0, 6.2, 0, 16.5, 0);
  cyl(g, marble, 1.75, 2.15, 12.5, 0, 17.5, 0, 16);
  box(g, inlay, 5.4, 0.9, 5.4, 0, 30.0, 0);
  cyl(g, marble, 1.3, 1.75, 10.5, 0, 30.9, 0, 16);
  box(g, inlay, 4.5, 0.8, 4.5, 0, 41.4, 0);
  const cap = new THREE.Mesh(onionLathe(3.2, 5.0, 14), marble);
  cap.position.set(0, 42.3, 0);
  g.add(cap);
  cyl(g, gold(), 0.12, 0.2, 2.5, 0, 47.2, 0, 6);
  const lean = 0.028;
  g.position.set(x, baseTopY, z);
  g.rotation.z = x > 0 ? lean : -lean;
  g.rotation.x = z > 0 ? -lean : lean;
  parent.add(g);
}

/**
 * 泰姬陵建筑群（严格校准 Ebba Koch 实测尺寸与卫星底图比例）：
 * - 300 m × 112 m 红砂岩河畔大露台（Riverfront Terrace）
 * - 中央 95 m × 95 m × 7.0 m 纯白大理石台基（去除旧版台基上的误设草坪）
 * - 56.9 m × 56.9 m 切角主体陵墓（含 73 m 双层洋葱穹顶 + 四角 Chhatri）与 4 座 43 m 外倾宣礼塔
 * - 西侧清真寺与东侧答礼殿（Jawab）：56.6 m × 23.4 m × 20.3 m，对称坐落于露台东西两翼（x = ±118 m）
 * - 南侧 296 m × 296 m 查尔巴赫十字倒影水道与戴安娜水榭（z = 198 m）
 */
export function createTajMahal(kit: SurfaceKit) {
  const root = new THREE.Group();
  const marble = mapped(kit.marble, {
    roughness: 0.4,
    metalness: 0.025,
    metersPerTile: 3.8,
    bumpScale: 0.16,
    clearcoat: 0.18,
  });
  const inlay = mapped(kit.marble, {
    color: 0xe7d7bf,
    roughness: 0.48,
    metalness: 0.015,
    metersPerTile: 3.2,
    bumpScale: 0.1,
    clearcoat: 0.12,
  });
  const dark = mapped(kit.marble, { color: 0x6a5a50, roughness: 0.88, metersPerTile: 4 });
  const red = mapped(kit.redSandstone, { roughness: 0.86, metersPerTile: 5, bumpScale: 0.28 });
  const redTrim = mapped(kit.redSandstone, { color: 0xc97b5d, roughness: 0.8, metersPerTile: 4 });
  const poolWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d465c,
    roughness: 0.04,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  // 1. 河畔红砂岩大露台（Chameli Farsh：真实尺度 300 m × 112 m，高 2.0 m 贴合卫星底图）
  const terraceH = 2.0;
  box(root, red, 300, terraceH, 112, 0, 0, 0);
  // 露台边缘浅色石栏压顶线脚
  box(root, redTrim, 300.6, 0.35, 1.2, 0, terraceH, 55.6);
  box(root, redTrim, 300.6, 0.35, 1.2, 0, terraceH, -55.6);

  // 2. 纯白马克拉纳大理石方台基（真实尺度 95 m × 95 m，高 5.0 m -> 顶面 y = 7.0 m）
  const plinthSize = 95;
  const plinthH = 5.0;
  const plinthTopY = terraceH + plinthH; // 7.0 m
  box(root, marble, plinthSize, plinthH, plinthSize, 0, terraceH, 0);
  // 台基腰线装饰边沿
  box(root, inlay, plinthSize + 1.2, 0.45, plinthSize + 1.2, 0, plinthTopY - 0.45, 0);

  // 3. 主体切角陵墓（56.9 m × 56.9 m）
  const tomb = new THREE.Mesh(chamferPrism(56.9, 33, 11), marble);
  tomb.position.y = plinthTopY;
  root.add(tomb);
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    iwan(root, marble, dark, yaw);
  }
  for (const [x, z] of [
    [-22, -22],
    [22, -22],
    [-22, 22],
    [22, 22],
  ] as const) {
    box(root, marble, 9.2, 7.4, 9.2, x, plinthTopY + 33, z);
    const chhatri = new THREE.Mesh(onionLathe(4.8, 6.8, 16), marble);
    chhatri.position.set(x, plinthTopY + 40.4, z);
    root.add(chhatri);
    cyl(root, gold(), 0.12, 0.18, 2.6, x, plinthTopY + 47.0, z, 6);
  }

  // 鼓座、莲花瓣冠座、双层洋葱大穹顶与镀金新月宝顶（总高 ~73 m）
  cyl(root, inlay, 15.2, 16.2, 11.5, 0, plinthTopY + 33, 0, 28);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), marble);
    petal.scale.set(0.38, 0.22, 0.72);
    petal.position.set(Math.cos(a) * 15.4, plinthTopY + 44.0, Math.sin(a) * 15.4);
    petal.lookAt(0, plinthTopY + 46.6, 0);
    root.add(petal);
  }
  const dome = new THREE.Mesh(onionLathe(18.2, 26, 28), marble);
  dome.position.set(0, plinthTopY + 44.2, 0);
  root.add(dome);
  cyl(root, marble, 0.5, 0.75, 7.5, 0, plinthTopY + 69.8, 0, 8);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), gold());
  ball.position.set(0, plinthTopY + 78.0, 0);
  root.add(ball);
  box(root, gold(), 0.12, 2.4, 0.12, 0, plinthTopY + 78.6, 0);

  // 4. 四座外倾宣礼塔（坐落于 95 m 大理石台基四角 ±43.5 m）
  minaret(root, marble, inlay, -43.5, -43.5, plinthTopY);
  minaret(root, marble, inlay, 43.5, -43.5, plinthTopY);
  minaret(root, marble, inlay, -43.5, 43.5, plinthTopY);
  minaret(root, marble, inlay, 43.5, 43.5, plinthTopY);

  // 5. 西侧清真寺与东侧答礼殿（Jawab）：真实尺度 56.6 m × 23.4 m × 20.3 m，位于露台东西两翼 x = ±118 m
  const flankPavilion = (x: number) => {
    const g = new THREE.Group();
    // 红色砂岩台座与主殿体量（长 56.6 m × 深 23.4 m）
    box(g, red, 25.0, 1.4, 58.0, 0, terraceH, 0);
    box(g, red, 23.4, 13.6, 56.6, 0, terraceH + 1.4, 0);
    // 白色大理石镶边檐口线脚
    box(g, marble, 24.0, 0.65, 57.2, 0, terraceH + 15.0, 0);

    // 标志性三圆顶（中央主穹顶略大，南北两侧略小）
    const domeSpecs: Array<[number, number, number]> = [
      [-15.5, 4.4, 6.2],
      [0, 5.8, 8.2],
      [15.5, 4.4, 6.2],
    ];
    for (const [dz, r, h] of domeSpecs) {
      cyl(g, red, r * 0.96, r * 1.02, 2.4, 0, terraceH + 15.6, dz, 16);
      const cap = new THREE.Mesh(onionLathe(r * 1.04, h, 16), marble);
      cap.position.set(0, terraceH + 18.0, dz);
      g.add(cap);
    }

    // 面向中央陵墓一侧的中央大拱门与两侧小拱门
    const faceX = x > 0 ? -11.8 : 11.8;
    const mainArch = new THREE.Mesh(archSlab(10.5, 11.8, 2.2, 1.2, true), dark);
    mainArch.rotation.y = Math.PI / 2;
    mainArch.position.set(faceX, terraceH + 7.2, 0);
    g.add(mainArch);

    for (const sz of [-16.0, 16.0]) {
      const sideArch = new THREE.Mesh(archSlab(6.4, 8.6, 1.8, 0.9, true), dark);
      sideArch.rotation.y = Math.PI / 2;
      sideArch.position.set(faceX, terraceH + 5.6, sz);
      g.add(sideArch);
    }

    g.position.x = x;
    root.add(g);
  };
  flankPavilion(-118);
  flankPavilion(118);

  // 6. 查尔巴赫四分园十字倒影水道（296 m × 296 m 园林尺度，中心水榭位于 z = 198 m）
  const gardenCenterZ = 198;
  const canalLenNS = 282; // 自露台南缘 z = 56 延伸至南大门前 z = 338
  const canalLenEW = 290;

  // 南北主水渠
  box(root, marble, 13.0, 0.45, canalLenNS, 0, 0, gardenCenterZ);
  box(root, poolWaterMat, 9.8, 0.65, canalLenNS - 2, 0, 0.05, gardenCenterZ);
  box(root, marble, 0.75, 0.9, canalLenNS, -5.6, 0, gardenCenterZ);
  box(root, marble, 0.75, 0.9, canalLenNS, 5.6, 0, gardenCenterZ);

  // 东西横向交叉水渠
  box(root, marble, canalLenEW, 0.45, 13.0, 0, 0, gardenCenterZ);
  box(root, poolWaterMat, canalLenEW - 2, 0.65, 9.8, 0, 0.05, gardenCenterZ);
  box(root, marble, canalLenEW, 0.9, 0.75, 0, 0, gardenCenterZ - 5.6);
  box(root, marble, canalLenEW, 0.9, 0.75, 0, 0, gardenCenterZ + 5.6);

  // 中央八角形霍德·考瑟尔水上大理石水榭（垂直阶梯分离，消除重叠闪烁）
  const centerPlinth = new THREE.Mesh(chamferPrism(25, 1.1, 4.5), marble);
  centerPlinth.position.set(0, 0.55, gardenCenterZ);
  root.add(centerPlinth);
  const centerTank = new THREE.Mesh(chamferPrism(17.5, 0.35, 3.5), poolWaterMat);
  centerTank.position.set(0, 1.32, gardenCenterZ);
  root.add(centerTank);
  box(root, marble, 2.6, 0.65, 0.85, 0, 1.65, gardenCenterZ);

  // 喷泉水柱
  for (const z of [88, 120, 152, 244, 276, 308]) {
    cyl(root, gold(), 0.3, 0.45, 0.7, 0, 0.55, z, 8);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 2.2, 6), poolWaterMat);
    jet.position.set(0, 2.1, z);
    root.add(jet);
  }

  // 倒影水渠两侧常青丝柏树林（Cypress Tree Avenue）
  const cypressMat = mapped(kit.grass, { color: 0x1b3b24, roughness: 0.92 });
  const trunkMat = stone(0x3a2818, 0.95);
  for (const z of [78, 102, 126, 150, 246, 270, 294, 318]) {
    for (const x of [-10.2, 10.2]) {
      cyl(root, trunkMat, 0.35, 0.45, 2.5, x, 0, z, 6);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.65, 11.5, 8), cypressMat);
      canopy.position.set(x, 7.5, z);
      root.add(canopy);
      cyl(root, marble, 2.2, 2.4, 0.3, x, 0, z, 10);
    }
  }

  // 7. 泰姬陵月夜：柔和银白月华照亮白大理石穹顶，拱龛深处仅透出微弱暖烛光 + 水渠低矮庭院灯
  const archGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3a2b1c,
    emissive: 0xe6a15c,
    emissiveIntensity: 0.0,
    roughness: 0.6,
  });
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const g = new THREE.Group();
    const innerLamp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.6, 0.3), archGlowMat);
    innerLamp.position.set(0, 11.2, -28.6);
    innerLamp.userData.skipLines = true;
    g.add(innerLamp);
    g.rotation.y = yaw;
    root.add(g);
  }
  const poolLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff3e0,
    emissive: 0xffc670,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  for (const lz of [84, 118, 152, 244, 278, 312]) {
    for (const lx of [-6.8, 6.8]) {
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), poolLanternMat);
      lantern.position.set(lx, 1.35, lz);
      lantern.userData.skipLines = true;
      root.add(lantern);
    }
  }

  const moonGlow = new THREE.PointLight(0xdbe8ff, 0, 360, 1.65);
  moonGlow.position.set(-60, 115, 85);
  const archWarmGlow = new THREE.PointLight(0xffc878, 0, 120, 1.65);
  archWarmGlow.position.set(0, 19, 44);
  const poolGlow = new THREE.PointLight(0xffd494, 0, 160, 1.7);
  poolGlow.position.set(0, 18, gardenCenterZ);
  root.add(moonGlow, archWarmGlow, poolGlow);

  root.userData.setNightMode = (isNight: boolean) => {
    moonGlow.intensity = isNight ? 1250 : 0.0;
    archWarmGlow.intensity = isNight ? 380 : 0.0;
    poolGlow.intensity = isNight ? 320 : 0.0;
    archGlowMat.emissiveIntensity = isNight ? 0.55 : 0.0;
    poolLanternMat.emissiveIntensity = isNight ? 1.25 : 0.0;

    marble.emissive.setHex(isNight ? 0x1e2a3b : 0x000000);
    marble.emissiveIntensity = isNight ? 0.14 : 0.0;
    inlay.emissive.setHex(isNight ? 0x26211a : 0x000000);
    inlay.emissiveIntensity = isNight ? 0.14 : 0.0;
    red.emissive.setHex(isNight ? 0x2d160c : 0x000000);
    red.emissiveIntensity = isNight ? 0.16 : 0.0;
    poolWaterMat.emissive.setHex(isNight ? 0x0e2236 : 0x000000);
    poolWaterMat.emissiveIntensity = isNight ? 0.22 : 0.0;
  };

  return root;
}
